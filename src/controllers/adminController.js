// src/modules/admin/admin.controller.js
import { prisma } from "../config/db.js";
import { sendSuccess, sendNotFound, sendError } from "../utils/response.js";
import {
  captureReadinessSnapshots,
  getReadinessSummary as getReadinessSummaryData,
  getReadinessTrends as getReadinessTrendsData,
} from "../services/readinessService.js";

const parsePositiveInt = (value, fallback) => {
  const num = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(num) && num > 0 ? num : fallback;
};

const parseDateOrNull = (value) => {
  if (!value) {
    return null;
  }

  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
};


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

// ✅ 5. Get Audit Logs (filters + pagination)
export const getAuditLogs = async (req, res) => {
  try {
    const page = parsePositiveInt(req.query.page, 1);
    const pageSize = Math.min(parsePositiveInt(req.query.pageSize, 20), 100);
    const skip = (page - 1) * pageSize;

    const entityType = String(req.query.entityType || "").trim();
    const action = String(req.query.action || "").trim();
    const actorUserId = String(req.query.actorUserId || "").trim();
    const fromDate = parseDateOrNull(req.query.from);
    const toDate = parseDateOrNull(req.query.to);

    const createdAt = {};

    if (fromDate) {
      createdAt.gte = fromDate;
    }

    if (toDate) {
      createdAt.lte = toDate;
    }

    const where = {
      ...(entityType ? { entityType } : {}),
      ...(action ? { action } : {}),
      ...(actorUserId ? { actorUserId } : {}),
      ...(fromDate || toDate ? { createdAt } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: pageSize,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return sendSuccess(
      res,
      {
        items,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.max(1, Math.ceil(total / pageSize)),
        },
      },
      "Audit logs retrieved successfully"
    );
  } catch (err) {
    console.error("Error fetching audit logs:", err);
    return sendError(res, "Failed to retrieve audit logs");
  }
};

// ✅ 6. Get readiness summary (operations analytics)
export const getReadinessSummary = async (req, res) => {
  try {
    const data = await getReadinessSummaryData();
    return sendSuccess(res, data, "Readiness summary retrieved successfully");
  } catch (err) {
    console.error("Error fetching readiness summary:", err);
    return sendError(res, "Failed to retrieve readiness summary");
  }
};

// ✅ 7. Get readiness trends
export const getReadinessTrends = async (req, res) => {
  try {
    const days = parsePositiveInt(req.query.days, 7);
    const data = await getReadinessTrendsData(days);
    return sendSuccess(res, data, "Readiness trends retrieved successfully");
  } catch (err) {
    console.error("Error fetching readiness trends:", err);
    return sendError(res, "Failed to retrieve readiness trends");
  }
};

// ✅ 8. Capture readiness snapshots now (manual trigger)
export const captureReadinessSnapshotsNow = async (req, res) => {
  try {
    const result = await captureReadinessSnapshots();
    return sendSuccess(res, result, "Readiness snapshot capture triggered");
  } catch (err) {
    console.error("Error capturing readiness snapshots:", err);
    return sendError(res, "Failed to capture readiness snapshots");
  }
};

// ✅ 9. Get risk alerts
export const getRiskAlerts = async (req, res) => {
  try {
    const page = parsePositiveInt(req.query.page, 1);
    const pageSize = Math.min(parsePositiveInt(req.query.pageSize, 20), 100);
    const skip = (page - 1) * pageSize;

    const severity = String(req.query.severity || "").trim();
    const category = String(req.query.category || "").trim();
    const status = String(req.query.status || "open").trim().toLowerCase();

    const where = {
      ...(severity ? { severity } : {}),
      ...(category ? { category } : {}),
      ...(status === "resolved" ? { isResolved: true } : { isResolved: false }),
    };

    const [items, total] = await Promise.all([
      prisma.riskAlert.findMany({
        where,
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: pageSize,
      }),
      prisma.riskAlert.count({ where }),
    ]);

    return sendSuccess(
      res,
      {
        items,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.max(1, Math.ceil(total / pageSize)),
        },
      },
      "Risk alerts retrieved successfully"
    );
  } catch (err) {
    console.error("Error fetching risk alerts:", err);
    return sendError(res, "Failed to retrieve risk alerts");
  }
};

// ✅ 10. Resolve risk alert
export const resolveRiskAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const resolvedBy = req.user?.id || null;

    const updated = await prisma.riskAlert.update({
      where: { id },
      data: {
        isResolved: true,
        resolvedAt: new Date(),
        resolvedBy,
      },
    });

    return sendSuccess(res, updated, "Risk alert resolved");
  } catch (err) {
    console.error("Error resolving risk alert:", err);
    if (err?.code === "P2025") {
      return sendNotFound(res, "Risk alert not found");
    }

    return sendError(res, "Failed to resolve risk alert");
  }
};

// ✅ 11. Get interventions for one intern profile
export const getInternInterventions = async (req, res) => {
  try {
    const { id } = req.params;

    const items = await prisma.internIntervention.findMany({
      where: {
        internProfileId: id,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return sendSuccess(res, items, "Interventions retrieved successfully");
  } catch (err) {
    console.error("Error fetching interventions:", err);
    return sendError(res, "Failed to retrieve interventions");
  }
};

// ✅ 12. Create intervention for one intern profile
export const createInternIntervention = async (req, res) => {
  try {
    const { id } = req.params;
    const createdBy = req.user?.id || "system";
    const { note, actionType, dueDate } = req.body;

    const profile = await prisma.internProfile.findUnique({
      where: { id },
      select: {
        userId: true,
      },
    });

    if (!profile) {
      return sendNotFound(res, "Intern profile not found");
    }

    const created = await prisma.internIntervention.create({
      data: {
        internProfileId: id,
        userId: profile.userId,
        createdBy,
        note: String(note || "").trim(),
        actionType: String(actionType || "FOLLOW_UP").trim(),
        ...(dueDate ? { dueDate: new Date(dueDate) } : {}),
      },
    });

    return sendSuccess(res, created, "Intervention created", 201);
  } catch (err) {
    console.error("Error creating intervention:", err);
    return sendError(res, "Failed to create intervention");
  }
};