// src/utils/notify.js
import { prisma } from "../config/db.js";

export const createNotification = async ({
  userId,
  title,
  message,
}) => {
  return await prisma.notification.create({
    data: {
      userId,
      title,
      message,
    },
  });
};