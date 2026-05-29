import { prisma } from "../config/db.js";
import { initializeProgress } from "../utils/initProgress.js";
import { sendEmail } from "../utils/sendEmail.js";
import { createNotification } from "../utils/notify.js";
import { sendSuccess, sendBadRequest, sendNotFound, sendError } from "../utils/response.js";


const createIntern = async (req, res) => {
  try {
    const { userId, department, mentorId } = req.body;

    // 1. Validate input
    if (!userId || !department) {
      return res.status(400).json({
        success: false,
        message: "userId and department are required",
      });
    }

    const departmentMap = {
      frontend: "FRONTEND",
      backend: "BACKEND",
      ai: "AI",
      devops: "DEVOPS",
    };

    const normalizedDepartment = departmentMap[String(department).trim().toLowerCase()];

    if (!normalizedDepartment) {
      return res.status(400).json({
        success: false,
        message: "Invalid department. Allowed values: frontend, backend, ai, devops",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // 2. Find matching track
    const track = await prisma.track.findFirst({
      where: {
        title: {
          equals: normalizedDepartment, 
          mode: 'insensitive' 
        },
      },
    });

    if (!track) {
      return res.status(400).json({
        success: false,
        message: "No track found for department",
      });
    }

    // 2.5. Check if intern profile already exists
    const existingProfile = await prisma.internProfile.findUnique({
      where: { userId },
    });

    if (existingProfile) {
      return res.status(400).json({
        success: false,
        message: "Intern profile already exists for this user",
      });
    }

    const profile = await prisma.$transaction(async (tx) => {
      const createdProfile = await tx.internProfile.create({
        data: {
          userId,
          department: normalizedDepartment,
          startDate: new Date(),
          mentorId,
          trackId: track.id,
          status: "ACTIVE",
        },
        include: {
          track: true,
          mentor: true,
        },
      });

      await initializeProgress(userId, track.id, tx);

      // Auto-assign learning path based on department
      const learningPath = await tx.learningPath.findFirst({
        where: {
          department: normalizedDepartment,
          isPublished: true,
        },
      });

      if (learningPath) {
        await tx.pathProgress.create({
          data: {
            userId,
            pathId: learningPath.id,
            currentStep: 0,
            completedSteps: [],
            isCompleted: false,
          },
        });
      }

      return createdProfile;
    });

    await sendEmail({
      to: user.email,
      subject: "Welcome to the Internship 🎉",
      text: `Welcome! You have been assigned to ${track.title}.
Login and start your journey 🚀`,
    });

    await createNotification({
      userId,
      title: "Onboarding Complete 🎓",
      message: `Welcome to the ${normalizedDepartment} track! Your progress has been initialized.`,
    });

    // 4. Response
    res.status(201).json({
      success: true,
      data: profile,
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};



 const getInternDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Get intern profile + track
    const intern = await prisma.internProfile.findUnique({
      where: { userId },
      include: {
        track: {
          include: {
            techStackTemplate: true,
            modules: {
              orderBy: { order: "asc" },
              include: {
                tasks: {
                  orderBy: { order: "asc" },
                },
              },
            },
          },
        },
      },
    });

    if (!intern) {
      return res.status(404).json({
        success: false,
        message: "Intern profile not found",
      });
    }

    // 2. Get submissions
    const submissions = await prisma.submission.findMany({
      where: { internId: userId },
    });
// 3. Get task progress (NEW 🔥)
const progressRecords = await prisma.taskProgress.findMany({
  where: { internId: userId },
});

const progressMap = {};
progressRecords.forEach((p) => {
  progressMap[p.taskId] = p;
});
    // 3. Map submissions to tasks
    const submissionMap = {};
    submissions.forEach((sub) => {
      submissionMap[sub.taskId] = sub;
    });

    let totalTasks = 0;
    let completedTasks = 0;
    let canUnlockCurrentTask = true;

    // 4. Build response
    const modules = intern.track.modules.map((module) => {
      const tasks = module.tasks.map((task) => {
        totalTasks++;

        const submission = submissionMap[task.id];

        let status = "PENDING";

        if (submission) {
          status = submission.status;
        }

        const progress = progressMap[task.id];

        const isCompleted = Boolean(progress?.isCompleted) || status === "APPROVED";
        const isUnlocked = Boolean(progress?.isUnlocked) || canUnlockCurrentTask || isCompleted;

        if (isCompleted) {
          completedTasks++;
        }

        // Unlock strictly follows sequential completion: current approved/completed unlocks the next task.
        canUnlockCurrentTask = isCompleted;

        return {
          id: task.id,
          title: task.title,
          description: task.description,

          isUnlocked,
          isCompleted,

          status,
          submission: submission || null,
        };
      });

      return {
        id: module.id,
        title: module.title,
        order: module.order,
        tasks,
      };
    });

    const progress =
      totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

    res.status(200).json({
      success: true,
      data: {
        intern: {
          id: intern.id,
          department: intern.department,
          status: intern.status,
        },
        track: {
          id: intern.track.id,
          title: intern.track.title,
          trackType: intern.track.trackType || "AUTOMATIC",
          techStackTemplate: intern.track.techStackTemplate,
        },
        modules,
        progress,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
export { getInternDashboard , createIntern };