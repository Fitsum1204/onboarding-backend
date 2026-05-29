import { prisma } from "../../config/db.js";

const messageInclude = {
  sender: {
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
    },
  },
  attachments: true,
  reads: true,
};

export const createMessage = async ({ data, tx = prisma }) => {
  return tx.message.create({
    data,
    include: messageInclude,
  });
};

export const listRoomMessages = async ({ roomId, limit = 30, cursor, tx = prisma }) => {
  return tx.message.findMany({
    where: {
      roomId,
      ...(cursor ? { createdAt: { lt: new Date(cursor) } } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    take: limit,
    include: messageInclude,
  });
};

export const findMessageById = async ({ messageId, tx = prisma }) => {
  return tx.message.findUnique({
    where: { id: messageId },
    include: messageInclude,
  });
};

export const findMessageByRoomAndClientMessageId = async ({
  roomId,
  clientMessageId,
  tx = prisma,
}) => {
  if (!clientMessageId) {
    return null;
  }

  return tx.message.findUnique({
    where: {
      roomId_clientMessageId: {
        roomId,
        clientMessageId,
      },
    },
    include: messageInclude,
  });
};

export const createReadReceipt = async ({ messageId, userId, readAt = new Date(), tx = prisma }) => {
  return tx.messageRead.upsert({
    where: {
      messageId_userId: {
        messageId,
        userId,
      },
    },
    update: {
      readAt,
    },
    create: {
      messageId,
      userId,
      readAt,
    },
  });
};

export const createAttachments = async ({ messageId, attachments, tx = prisma }) => {
  if (!attachments?.length) {
    return [];
  }

  const payload = attachments.map((attachment) => ({
    messageId,
    storageKey: attachment.storageKey,
    fileName: attachment.fileName,
    mimeType: attachment.mimeType,
    sizeBytes: attachment.sizeBytes,
    checksum: attachment.checksum,
    uploadedByUserId: attachment.uploadedByUserId,
  }));

  return tx.messageAttachment.createMany({
    data: payload,
  });
};
