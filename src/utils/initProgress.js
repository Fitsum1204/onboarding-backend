// utils/initProgress.js
import { prisma } from "../config/db.js";

export const initializeProgress = async (internId, trackId, prismaClient = prisma) => {
  const modules = await prismaClient.module.findMany({
    where: { trackId },
    orderBy: { order: "asc" },
    include: {
      tasks: {
        orderBy: { order: "asc" },
      },
    },
  });

  let isFirstTask = true;

  const progressData = [];

  for (const module of modules) {
    for (const task of module.tasks) {
      progressData.push({
        taskId: task.id,
        internId,
        isUnlocked: isFirstTask,
      });

      isFirstTask = false;
    }
  }

  if (progressData.length === 0) {
    return;
  }

  await prismaClient.taskProgress.createMany({
    data: progressData,
    skipDuplicates: true,
  });
};