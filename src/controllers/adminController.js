// src/modules/admin/admin.controller.js
import { prisma } from "../config/db.js";
import { sendSuccess, sendNotFound, sendError } from "../utils/response.js";


// ✅ 1. Get All Interns + Progress
export const getAllInterns = async (req, res) => {
  try {
    const interns = await prisma.internProfile.findMany({
      include: {
        user: true,
        track: true,
      },
    });

    const result = [];

    for (const intern of interns) {
      const progressRecords = await prisma.taskProgress.findMany({
        where: { internId: intern.userId },
      });

      const total = progressRecords.length;
      const completed = progressRecords.filter(p => p.isCompleted).length;

      const progress =
        total === 0 ? 0 : Math.round((completed / total) * 100);

      result.push({
        id: intern.id,
        email: intern.user.email,
        department: intern.department,
        status: intern.status,
        track: intern.track?.title || null,
        progress,
      });
    }

    return sendSuccess(res, result, "Interns retrieved successfully");
  } catch (err) {
    console.error("Error fetching interns:", err);
    return sendError(res, "Failed to retrieve interns");
  }
};


// ✅ 2. Get All Submissions (Review Panel)
export const getAllSubmissions = async (req, res) => {
  try {
    const { status } = req.query;

    const submissions = await prisma.submission.findMany({
      where: status ? { status } : {},
      include: {
        intern: true,
        task: {
          include: {
            module: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return sendSuccess(res, submissions, "Submissions retrieved successfully");
  } catch (err) {
    console.error("Error fetching submissions:", err);
    return sendError(res, "Failed to retrieve submissions");
  }
};


// ✅ 3. Get Single Intern Full Details
export const getInternDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const intern = await prisma.internProfile.findUnique({
      where: { id },
      include: {
        user: true,
        track: {
          include: {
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
      return sendNotFound(res, "Intern not found");
    }

    // progress + submission
    const progressRecords = await prisma.taskProgress.findMany({
      where: { internId: intern.userId },
    });

    const submissions = await prisma.submission.findMany({
      where: { internId: intern.userId },
    });

    const progressMap = {};
    progressRecords.forEach(p => {
      progressMap[p.taskId] = p;
    });

    const submissionMap = {};
    submissions.forEach(s => {
      submissionMap[s.taskId] = s;
    });

    let total = 0;
    let completed = 0;

    const modules = intern.track.modules.map(module => {
      const tasks = module.tasks.map(task => {
        total++;

        const progress = progressMap[task.id];
        const submission = submissionMap[task.id];

        if (progress?.isCompleted) completed++;

        return {
          id: task.id,
          title: task.title,
          isUnlocked: progress?.isUnlocked || false,
          isCompleted: progress?.isCompleted || false,
          status: submission?.status || "PENDING",
        };
      });

      return {
        id: module.id,
        title: module.title,
        tasks,
      };
    });

    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

    return sendSuccess(
      res,
      {
        intern: {
          email: intern.user.email,
          department: intern.department,
          status: intern.status,
        },
        progress: percent,
        modules,
      },
      "Intern details retrieved successfully"
    );
  } catch (err) {
    console.error("Error fetching intern details:", err);
    return sendError(res, "Failed to retrieve intern details");
  }
};

// ✅ 4. Get users eligible to become interns (no internProfile yet)
export const getEligibleInternUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: {
        role: "INTERN",
        internProfile: null,
      },
      select: {
        id: true,
        email: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return sendSuccess(res, users, "Eligible users retrieved successfully");
  } catch (err) {
    console.error("Error fetching eligible users:", err);
    return sendError(res, "Failed to retrieve eligible users");
  }
};