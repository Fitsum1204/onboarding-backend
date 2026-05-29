import { prisma } from "../config/db.js";
import { createOperationalRoom } from "./chat/chatService.js";

const ENTITY_TYPES = {
  SUBMISSION: "SUBMISSION",
  TASK_PROGRESS: "TASK_PROGRESS",
};

const ACTIONS = {
  REVIEW_DECISION: "REVIEW_DECISION",
  TASK_COMPLETION_UPDATED: "TASK_COMPLETION_UPDATED",
  TASK_UNLOCKED: "TASK_UNLOCKED",
};

async function createAuditLog(tx, payload) {
  await tx.auditLog.create({
    data: payload,
  });
}

async function unlockTaskForIntern(tx, taskId, internId) {
  await tx.taskProgress.upsert({
    where: {
      taskId_internId: {
        taskId,
        internId,
      },
    },
    update: { isUnlocked: true },
    create: {
      taskId,
      internId,
      isUnlocked: true,
    },
  });
}

async function markTaskCompletion(tx, taskId, internId, isCompleted) {
  await tx.taskProgress.upsert({
    where: {
      taskId_internId: {
        taskId,
        internId,
      },
    },
    update: {
      isCompleted,
    },
    create: {
      taskId,
      internId,
      isUnlocked: true,
      isCompleted,
    },
  });
}

async function appendSystemReviewMessage({ tx, submission, actorUserId, status, feedback }) {
  const room = await createOperationalRoom({
    actor: { id: actorUserId, role: "ADMIN" },
    type: "SUBMISSION_THREAD",
    participantUserIds: [submission.internId],
    context: { submissionId: submission.id },
    tx,
  });

  const statusText = status === "APPROVED" ? "approved" : "rejected";
  const body = feedback
    ? `Submission ${statusText}. Feedback: ${feedback}`
    : `Submission ${statusText}.`;

  const systemMessage = await tx.message.create({
    data: {
      roomId: room.id,
      senderUserId: actorUserId,
      type: "SYSTEM",
      body,
      metadata: {
        submissionId: submission.id,
        status,
        feedbackProvided: Boolean(feedback),
      },
    },
  });

  await tx.chatRoom.update({
    where: { id: room.id },
    data: {
      lastMessageId: systemMessage.id,
      lastMessageAt: systemMessage.createdAt,
    },
  });
}

export async function reviewSubmissionWorkflow({ submissionId, status, feedback, actorUserId }) {
  return prisma.$transaction(async (tx) => {
    const existingSubmission = await tx.submission.findUnique({
      where: { id: submissionId },
      select: {
        id: true,
        status: true,
        taskId: true,
        internId: true,
      },
    });

    if (!existingSubmission) {
      const notFoundError = new Error("Submission not found");
      notFoundError.code = "P2025";
      throw notFoundError;
    }

    const submission = await tx.submission.update({
      where: { id: submissionId },
      data: { status, feedback },
    });

    await createAuditLog(tx, {
      entityType: ENTITY_TYPES.SUBMISSION,
      entityId: submission.id,
      action: ACTIONS.REVIEW_DECISION,
      actorUserId,
      targetUserId: submission.internId,
      metadata: {
        previousStatus: existingSubmission.status,
        nextStatus: status,
        feedbackProvided: Boolean(feedback),
      },
    });

    await appendSystemReviewMessage({
      tx,
      submission,
      actorUserId,
      status,
      feedback,
    });

    await tx.notification.create({
      data: {
        userId: submission.internId,
        title: "Submission Reviewed",
        message:
          status === "APPROVED"
            ? "Your task has been approved"
            : "Your task was rejected. Check feedback.",
      },
    });

    if (status === "REJECTED") {
      await markTaskCompletion(tx, submission.taskId, submission.internId, false);
      await createAuditLog(tx, {
        entityType: ENTITY_TYPES.TASK_PROGRESS,
        entityId: submission.taskId,
        action: ACTIONS.TASK_COMPLETION_UPDATED,
        actorUserId,
        targetUserId: submission.internId,
        metadata: {
          taskId: submission.taskId,
          isCompleted: false,
          reason: "submission_rejected",
        },
      });
      return submission;
    }

    if (status !== "APPROVED") {
      return submission;
    }

    await markTaskCompletion(tx, submission.taskId, submission.internId, true);
    await createAuditLog(tx, {
      entityType: ENTITY_TYPES.TASK_PROGRESS,
      entityId: submission.taskId,
      action: ACTIONS.TASK_COMPLETION_UPDATED,
      actorUserId,
      targetUserId: submission.internId,
      metadata: {
        taskId: submission.taskId,
        isCompleted: true,
        reason: "submission_approved",
      },
    });

    const currentTask = await tx.task.findUnique({
      where: { id: submission.taskId },
      include: { module: true },
    });

    if (!currentTask) {
      return submission;
    }

    const nextTask = await tx.task.findFirst({
      where: {
        moduleId: currentTask.moduleId,
        order: {
          gt: currentTask.order,
        },
      },
      orderBy: { order: "asc" },
    });

    if (nextTask) {
      await unlockTaskForIntern(tx, nextTask.id, submission.internId);
      await createAuditLog(tx, {
        entityType: ENTITY_TYPES.TASK_PROGRESS,
        entityId: nextTask.id,
        action: ACTIONS.TASK_UNLOCKED,
        actorUserId,
        targetUserId: submission.internId,
        metadata: {
          taskId: nextTask.id,
          sourceTaskId: submission.taskId,
          sourceType: "next_task_in_module",
        },
      });
      await tx.notification.create({
        data: {
          userId: submission.internId,
          title: "New Task Unlocked",
          message: `New task available: ${nextTask.title}`,
        },
      });

      return submission;
    }

    const nextModule = await tx.module.findFirst({
      where: {
        trackId: currentTask.module.trackId,
        order: {
          gt: currentTask.module.order,
        },
      },
      orderBy: { order: "asc" },
      include: {
        tasks: {
          orderBy: { order: "asc" },
        },
      },
    });

    if (nextModule && nextModule.tasks.length > 0) {
      const firstTask = nextModule.tasks[0];
      await unlockTaskForIntern(tx, firstTask.id, submission.internId);
      await createAuditLog(tx, {
        entityType: ENTITY_TYPES.TASK_PROGRESS,
        entityId: firstTask.id,
        action: ACTIONS.TASK_UNLOCKED,
        actorUserId,
        targetUserId: submission.internId,
        metadata: {
          taskId: firstTask.id,
          sourceTaskId: submission.taskId,
          sourceType: "next_module_first_task",
          moduleId: nextModule.id,
        },
      });
      await tx.notification.create({
        data: {
          userId: submission.internId,
          title: "New Module Unlocked",
          message: `You can now start: ${firstTask.title}`,
        },
      });
    }

    return submission;
  });
}