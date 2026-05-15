import { prisma } from "../config/db.js";
import { createNotification } from "../utils/notify.js";
import { sendSuccess, sendBadRequest, sendNotFound, sendError } from "../utils/response.js";

const normalizeGithubUrl = (url) => {
  if (!url || typeof url !== "string") {
    return null;
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return null;
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    const hostname = parsed.hostname.toLowerCase();
    if (hostname !== "github.com" && hostname !== "www.github.com") {
      return null;
    }

    return parsed.toString();
  } catch {
    return null;
  }
};


// ✅ 1. Submit Task
export const submitTask = async (req, res) => {
  try {
    const userId = req.user.id;
    const { taskId, githubUrl, note } = req.body;
    const normalizedGithubUrl = normalizeGithubUrl(githubUrl);

    if (!normalizedGithubUrl) {
      return res.status(400).json({ message: "Please provide a valid GitHub repository URL" });
    }

    // check if task exists
    const task = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    // prevent duplicate submission
    const existing = await prisma.submission.findUnique({
      where: {
        taskId_internId: {
          taskId,
          internId: userId,
        },
      },
    });

    if (existing) {
      return res.status(400).json({
        message: "Already submitted. Use update instead.",
      });
    }

    const submission = await prisma.submission.create({
      data: {
        taskId,
        internId: userId,
        githubUrl: normalizedGithubUrl,
        note,
      },
    });

    res.status(201).json({ success: true, data: submission });
  } catch (err) {
    console.error("Error submitting task:", err);
    res.status(500).json({ success: false, message: "Failed to submit task" });
  }
};


// ✅ 2. Update / Resubmit
export const updateSubmission = async (req, res) => {
  try {
    const userId = req.user.id;
    const { taskId } = req.params;
    const { githubUrl, note } = req.body;
    const normalizedGithubUrl = normalizeGithubUrl(githubUrl);

    if (!normalizedGithubUrl) {
      return res.status(400).json({ message: "Please provide a valid GitHub repository URL" });
    }

    const submission = await prisma.submission.findUnique({
      where: {
        taskId_internId: {
          taskId,
          internId: userId,
        },
      },
    });

    if (!submission) {
      return res.status(404).json({
        message: "Submission not found",
      });
    }

    const updated = await prisma.submission.update({
      where: { id: submission.id },
      data: {
        githubUrl: normalizedGithubUrl,
        note,
        status: "PENDING", // reset after resubmit
      },
    });

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    console.error("Error updating submission:", err);
    res.status(500).json({ success: false, message: "Failed to update submission" });
  }
};


// ✅ 3. Get My Submissions
export const getMySubmissions = async (req, res) => {
  try {
    const userId = req.user.id;

    const submissions = await prisma.submission.findMany({
      where: { internId: userId },
      include: {
        task: true,
      },
    });

    res.status(200).json({ success: true, data: submissions });
  } catch (err) {
    console.error("Error loading submissions:", err);
    res.status(500).json({ success: false, message: "Failed to load submissions" });
  }
};


// ✅ 4. Admin Review

export const reviewSubmission = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, feedback } = req.body;

    const submission = await prisma.submission.update({
      where: { id },
      data: { status, feedback },
    });
    await createNotification({
  userId: submission.internId,
  title: "Submission Reviewed",
  message:
    status === "APPROVED"
      ? "Your task has been approved 🎉"
      : "Your task was rejected. Check feedback.",
});
    // ✅ Handle rejected tasks - ensure they don't unlock next tasks
    if (status === "REJECTED") {
      const { taskId, internId } = submission;
      
      // Ensure rejected task is not marked as completed
      await prisma.taskProgress.upsert({
        where: {
          taskId_internId: {
            taskId,
            internId,
          },
        },
        update: {
          isCompleted: false, // Ensure not completed
        },
        create: {
          taskId,
          internId,
          isUnlocked: true, // Keep it unlocked for resubmission
          isCompleted: false, // Ensure not completed
        },
      });
    }

    // ✅ ONLY proceed if approved
    if (status === "APPROVED") {
      const { taskId, internId } = submission;

      // mark current task completed
      await prisma.taskProgress.upsert({
        where: {
          taskId_internId: {
            taskId,
            internId,
          },
        },
        update: {
          isCompleted: true,
        },
        create: {
          taskId,
          internId,
          isUnlocked: true,
          isCompleted: true,
        },
      });

      // find next task
      const currentTask = await prisma.task.findUnique({
        where: { id: taskId },
        include: { module: true },
      });

      // next task in same module
      const nextTask = await prisma.task.findFirst({
        where: {
          moduleId: currentTask.moduleId,
          order: {
            gt: currentTask.order,
          },
        },
        orderBy: { order: "asc" },
      });

      if (nextTask) {
        await prisma.taskProgress.upsert({
          where: {
            taskId_internId: {
              taskId: nextTask.id,
              internId,
            },
          },
          update: { isUnlocked: true },
          create: {
            taskId: nextTask.id,
            internId,
            isUnlocked: true,
          },
        });
        
         await createNotification({
    userId: internId,
    title: "New Task Unlocked 🚀",
    message: `New task available: ${nextTask.title}`,
            });

      } else {
        // move to next module
        const nextModule = await prisma.module.findFirst({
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

          await prisma.taskProgress.upsert({
            where: {
              taskId_internId: {
                taskId: firstTask.id,
                internId,
              },
            },
            update: { isUnlocked: true },
            create: {
              taskId: firstTask.id,
              internId,
              isUnlocked: true,
            },
          });
          await createNotification({
    userId: internId,
    title: "New Module Unlocked 🎯",
    message: `You can now start: ${firstTask.title}`,
  });
        }
      }
    }

    res.json({ success: true, data: submission });
  } catch (err) {
    console.error("Error reviewing submission:", err);
    res.status(500).json({ success: false, message: "Failed to review submission" });
  }
};