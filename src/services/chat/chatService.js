import { prisma } from "../../config/db.js";
import {
  addParticipants,
  createRoom,
  findParticipant,
  findRoomById,
  findSubmissionRoom,
  findTaskRoom,
  listUserRooms,
  listUserRoomsWithUnread,
  listParticipantRoomIds,
  reactivateParticipant,
  incrementUnreadForRoomParticipants,
  touchRoomLastMessage,
  updateParticipantReadMarker,
} from "../../repositories/chat/chatRoomRepository.js";
import {
  createMessage,
  createReadReceipt,
  findMessageById,
  findMessageByRoomAndClientMessageId,
  listRoomMessages,
} from "../../repositories/chat/messageRepository.js";

const CHAT_TX_OPTIONS = { timeout: 45000, maxWait: 30000 };

const normalizeRoomParticipants = ({ creator, participantUserIds = [], participantRoleByUserId = {} }) => {
  const uniqueUserIds = new Set([creator.id, ...participantUserIds]);

  return Array.from(uniqueUserIds).map((userId) => ({
    userId,
    roleInRoom: participantRoleByUserId[userId] || (userId === creator.id ? creator.role : "INTERN"),
  }));
};

const assertRoomAccess = async ({ roomId, userId, requireActive = true, tx = prisma }) => {
  const participant = await findParticipant({ roomId, userId, tx });

  if (!participant || (requireActive && participant.status !== "ACTIVE")) {
    const error = new Error("You are not authorized for this chat room");
    error.statusCode = 403;
    throw error;
  }

  return participant;
};

const getParticipantRoleForUser = (userRole) => (userRole === "ADMIN" ? "ADMIN" : "INTERN");

const ensureRoomParticipants = async ({ roomId, participants, tx = prisma }) => {
  await addParticipants({ roomId, participants, tx });

  await Promise.all(
    participants.map(async ({ userId }) => {
      const participant = await findParticipant({ roomId, userId, tx });
      if (participant?.status && participant.status !== "ACTIVE") {
        await reactivateParticipant({ roomId, userId, tx });
      }
    })
  );
};

export const createOperationalRoom = async ({
  actor,
  type,
  title,
  participantUserIds,
  context,
  participantRoleByUserId = {},
  tx,
}) => {
  const execute = async (transaction) => {
    if (type === "SUBMISSION_THREAD" && context?.submissionId) {
      const existing = await findSubmissionRoom({ submissionId: context.submissionId, tx: transaction });
      if (existing) {
        const participants = normalizeRoomParticipants({
          creator: actor,
          participantUserIds,
          participantRoleByUserId,
        });
        await ensureRoomParticipants({ roomId: existing.id, participants, tx: transaction });
        return existing;
      }
    }

    if (type === "TASK_THREAD" && context?.taskId) {
      const existing = await findTaskRoom({ taskId: context.taskId, tx: transaction });
      if (existing) {
        const participants = normalizeRoomParticipants({
          creator: actor,
          participantUserIds,
          participantRoleByUserId,
        });
        await ensureRoomParticipants({ roomId: existing.id, participants, tx: transaction });
        return existing;
      }
    }

    const room = await createRoom({
      tx: transaction,
      data: {
        type,
        title,
        submissionId: context?.submissionId,
        taskId: context?.taskId,
        createdByUserId: actor.id,
      },
    });

    const participants = normalizeRoomParticipants({
      creator: actor,
      participantUserIds,
      participantRoleByUserId,
    });

    await ensureRoomParticipants({ roomId: room.id, participants, tx: transaction });

    return findRoomById({ roomId: room.id, tx: transaction });
  };

  if (tx) {
    return execute(tx);
  }

  return prisma.$transaction(execute, CHAT_TX_OPTIONS);
};

export const getUserOperationalRooms = async ({ userId, status = "ACTIVE", limit = 20, cursor }) => {
  return listUserRooms({ userId, status, limit, cursor });
};

export const getUserOperationalRoomsWithUnread = async ({
  userId,
  status = "ACTIVE",
  limit = 20,
  cursor,
}) => {
  return listUserRoomsWithUnread({ userId, status, limit, cursor });
};

export const getRoomMessageHistory = async ({ roomId, actorUserId, limit = 30, cursor }) => {
  await assertRoomAccess({ roomId, userId: actorUserId });
  return listRoomMessages({ roomId, limit, cursor });
};

export const postOperationalMessage = async ({
  actor,
  roomId,
  body,
  type = "TEXT",
  clientMessageId,
  replyToMessageId,
  metadata,
}) => {
  return prisma.$transaction(async (tx) => {
    await assertRoomAccess({ roomId, userId: actor.id, tx });

    const existingByClientMessageId = await findMessageByRoomAndClientMessageId({
      roomId,
      clientMessageId,
      tx,
    });
    if (existingByClientMessageId) {
      return existingByClientMessageId;
    }

    const message = await createMessage({
      tx,
      data: {
        roomId,
        senderUserId: actor.id,
        body,
        type,
        clientMessageId,
        replyToMessageId,
        metadata,
      },
    });

    await touchRoomLastMessage({
      roomId,
      lastMessageId: message.id,
      lastMessageAt: message.createdAt,
      tx,
    });

    await incrementUnreadForRoomParticipants({
      roomId,
      excludeUserId: actor.id,
      tx,
    });

    return message;
  }, CHAT_TX_OPTIONS);
};

export const markRoomReadUpTo = async ({ roomId, actorUserId, messageId }) => {
  return prisma.$transaction(async (tx) => {
    await assertRoomAccess({ roomId, userId: actorUserId, tx });

    const message = await findMessageById({ messageId, tx });
    if (!message || message.roomId !== roomId) {
      const error = new Error("Message not found in this room");
      error.statusCode = 404;
      throw error;
    }

    await createReadReceipt({
      messageId,
      userId: actorUserId,
      readAt: new Date(),
      tx,
    });

    await updateParticipantReadMarker({
      roomId,
      userId: actorUserId,
      messageId,
      readAt: new Date(),
      tx,
    });

    return { roomId, messageId };
  }, CHAT_TX_OPTIONS);
};

export const ensureSubmissionThreadRoom = async ({ submissionId, actor }) => {
  return prisma.$transaction(async (tx) => {
    const submission = await tx.submission.findUnique({
      where: { id: submissionId },
      include: {
        intern: {
          select: {
            id: true,
            role: true,
          },
        },
      },
    });

    if (!submission) {
      const error = new Error("Submission not found");
      error.statusCode = 404;
      throw error;
    }

    const isAllowedActor = actor.role === "ADMIN" || actor.id === submission.internId;
    if (!isAllowedActor) {
      const error = new Error("Forbidden to access submission discussion");
      error.statusCode = 403;
      throw error;
    }

    const admins = await tx.user.findMany({
      where: { role: "ADMIN" },
      select: {
        id: true,
        role: true,
      },
    });

    const participantRoleByUserId = {};
    admins.forEach((admin) => {
      participantRoleByUserId[admin.id] = getParticipantRoleForUser(admin.role);
    });
    participantRoleByUserId[submission.intern.id] = getParticipantRoleForUser(submission.intern.role);

    const participantUserIds = [
      submission.intern.id,
      ...admins.map((admin) => admin.id),
    ];

    const room = await createOperationalRoom({
      actor,
      type: "SUBMISSION_THREAD",
      title: `Submission ${submission.id} discussion`,
      participantUserIds,
      participantRoleByUserId,
      context: { submissionId },
      tx,
    });

    // Seed the thread with a single system message so operational rooms are never empty.
    const initialClientMessageId = `system-submission-init-${submission.id}`;
    const existingInitialMessage = await tx.message.findUnique({
      where: {
        roomId_clientMessageId: {
          roomId: room.id,
          clientMessageId: initialClientMessageId,
        },
      },
      select: { id: true },
    });

    if (!existingInitialMessage) {
      const initialMessage = await tx.message.create({
        data: {
          roomId: room.id,
          senderUserId: actor.id,
          type: "SYSTEM",
          clientMessageId: initialClientMessageId,
          body: "Discussion thread opened. Use this space for review clarifications and operational updates.",
          metadata: {
            submissionId,
            event: "submission_thread_initialized",
          },
        },
      });

      await tx.chatRoom.update({
        where: { id: room.id },
        data: {
          lastMessageId: initialMessage.id,
          lastMessageAt: initialMessage.createdAt,
        },
      });
    }

    return room;
  }, CHAT_TX_OPTIONS);
};

export const verifyRoomAccess = async ({ roomId, userId }) => {
  return assertRoomAccess({ roomId, userId, requireActive: true });
};

export const getUserRoomIds = async ({ userId }) => {
  return listParticipantRoomIds({ userId });
};
