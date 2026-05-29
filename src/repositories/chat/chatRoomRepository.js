import { prisma } from "../../config/db.js";

const roomParticipantInclude = {
  user: {
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
    },
  },
};

export const createRoom = async ({ data, tx = prisma }) => {
  return tx.chatRoom.create({
    data,
    include: {
      participants: {
        include: roomParticipantInclude,
      },
    },
  });
};

export const findRoomById = async ({ roomId, tx = prisma }) => {
  return tx.chatRoom.findUnique({
    where: { id: roomId },
    include: {
      participants: {
        include: roomParticipantInclude,
      },
      lastMessage: true,
    },
  });
};

export const findSubmissionRoom = async ({ submissionId, tx = prisma }) => {
  return tx.chatRoom.findFirst({
    where: {
      type: "SUBMISSION_THREAD",
      submissionId,
    },
    include: {
      participants: {
        include: roomParticipantInclude,
      },
      lastMessage: true,
    },
  });
};

export const findTaskRoom = async ({ taskId, tx = prisma }) => {
  return tx.chatRoom.findFirst({
    where: {
      type: "TASK_THREAD",
      taskId,
    },
    include: {
      participants: {
        include: roomParticipantInclude,
      },
      lastMessage: true,
    },
  });
};

export const listUserRooms = async ({
  userId,
  status = "ACTIVE",
  limit = 20,
  cursor,
  tx = prisma,
}) => {
  return tx.chatRoom.findMany({
    where: {
      status,
      participants: {
        some: {
          userId,
          status: "ACTIVE",
        },
      },
      ...(cursor ? { updatedAt: { lt: new Date(cursor) } } : {}),
    },
    orderBy: [{ lastMessageAt: "desc" }, { updatedAt: "desc" }],
    take: limit,
    include: {
      participants: {
        include: roomParticipantInclude,
      },
      lastMessage: true,
    },
  });
};

export const listUserRoomsWithUnread = async ({
  userId,
  status = "ACTIVE",
  limit = 20,
  cursor,
  tx = prisma,
}) => {
  const rooms = await tx.chatRoom.findMany({
    where: {
      status,
      participants: {
        some: {
          userId,
          status: "ACTIVE",
        },
      },
      ...(cursor ? { updatedAt: { lt: new Date(cursor) } } : {}),
    },
    orderBy: [{ lastMessageAt: "desc" }, { updatedAt: "desc" }],
    take: limit,
    include: {
      participants: {
        include: roomParticipantInclude,
      },
      lastMessage: true,
    },
  });

  return rooms.map((room) => {
    const selfParticipant = room.participants.find((participant) => participant.userId === userId);
    return {
      ...room,
      unreadCount: selfParticipant?.unreadCountCache ?? 0,
    };
  });
};

export const addParticipants = async ({ roomId, participants, tx = prisma }) => {
  if (!participants?.length) {
    return [];
  }

  const payload = participants.map((participant) => ({
    roomId,
    userId: participant.userId,
    roleInRoom: participant.roleInRoom,
    status: "ACTIVE",
  }));

  return tx.roomParticipant.createMany({
    data: payload,
    skipDuplicates: true,
  });
};

export const findParticipant = async ({ roomId, userId, tx = prisma }) => {
  return tx.roomParticipant.findUnique({
    where: {
      roomId_userId: {
        roomId,
        userId,
      },
    },
  });
};

export const listParticipantRoomIds = async ({ userId, tx = prisma }) => {
  const rows = await tx.roomParticipant.findMany({
    where: {
      userId,
      status: "ACTIVE",
    },
    select: {
      roomId: true,
    },
  });

  return rows.map((row) => row.roomId);
};

export const reactivateParticipant = async ({ roomId, userId, tx = prisma }) => {
  return tx.roomParticipant.update({
    where: {
      roomId_userId: {
        roomId,
        userId,
      },
    },
    data: {
      status: "ACTIVE",
      leftAt: null,
    },
  });
};

export const updateParticipantReadMarker = async ({
  roomId,
  userId,
  messageId,
  readAt = new Date(),
  tx = prisma,
}) => {
  return tx.roomParticipant.update({
    where: {
      roomId_userId: {
        roomId,
        userId,
      },
    },
    data: {
      lastReadMessageId: messageId,
      lastReadAt: readAt,
      unreadCountCache: 0,
    },
  });
};

export const touchRoomLastMessage = async ({ roomId, lastMessageId, lastMessageAt, tx = prisma }) => {
  return tx.chatRoom.update({
    where: { id: roomId },
    data: {
      lastMessageId,
      lastMessageAt,
      updatedAt: new Date(),
    },
  });
};

export const incrementUnreadForRoomParticipants = async ({ roomId, excludeUserId, tx = prisma }) => {
  return tx.roomParticipant.updateMany({
    where: {
      roomId,
      status: "ACTIVE",
      userId: {
        not: excludeUserId,
      },
    },
    data: {
      unreadCountCache: {
        increment: 1,
      },
    },
  });
};
