import { prisma } from "../config/db.js";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const round2 = (value) => Math.round(value * 100) / 100;

const determineRiskLevel = (score) => {
  if (score < 40) {
    return "CRITICAL";
  }

  if (score < 65) {
    return "AT_RISK";
  }

  return "ON_TRACK";
};

const buildRiskReasons = ({ completionRate, approvalRate, activityRate, pendingReviews, hasSubmissions }) => {
  const reasons = [];

  if (completionRate < 0.4) {
    reasons.push("low_completion_rate");
  }

  if (hasSubmissions && approvalRate < 0.5) {
    reasons.push("low_approval_rate");
  }

  if (activityRate < 0.3) {
    reasons.push("low_activity");
  }

  if (pendingReviews >= 3) {
    reasons.push("high_pending_reviews");
  }

  if (!hasSubmissions) {
    reasons.push("no_submission_activity");
  }

  return reasons;
};

const calculateReadinessScore = ({ completionRate, approvalRate, activityRate }) => {
  const raw = completionRate * 50 + approvalRate * 30 + activityRate * 20;
  return Math.round(clamp(raw, 0, 100));
};

const DEFAULT_TREND_DAYS = 7;
const MAX_TREND_DAYS = 30;
const DEFAULT_SNAPSHOT_INTERVAL_HOURS = 24;

let snapshotSchedulerTimer = null;
let snapshotCaptureRunning = false;

const ensureReadinessModelsAvailable = () => {
  const missing = [];

  if (!prisma.internReadinessSnapshot) {
    missing.push("internReadinessSnapshot");
  }

  if (!prisma.riskAlert) {
    missing.push("riskAlert");
  }

  if (missing.length === 0) {
    return;
  }

  throw new Error(
    `Prisma client is missing model(s): ${missing.join(", ")}. Run 'npx prisma generate' and restart the backend server.`
  );
};

const ALERT_SEVERITY = {
  HIGH: "HIGH",
  MEDIUM: "MEDIUM",
};

const ALERT_CATEGORY = {
  READINESS_CRITICAL: "READINESS_CRITICAL",
  READINESS_AT_RISK: "READINESS_AT_RISK",
  READINESS_DECLINING: "READINESS_DECLINING",
};

const createRiskAlertIfMissing = async ({
  internProfileId,
  userId,
  severity,
  category,
  title,
  description,
  metadata,
}) => {
  const existing = await prisma.riskAlert.findFirst({
    where: {
      internProfileId,
      category,
      isResolved: false,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  if (existing) {
    return existing;
  }

  return prisma.riskAlert.create({
    data: {
      internProfileId,
      userId,
      severity,
      category,
      title,
      description,
      metadata,
    },
  });
};

const maybeCreateReadinessAlerts = async (item) => {
  if (item.riskLevel === "CRITICAL") {
    await createRiskAlertIfMissing({
      internProfileId: item.internProfileId,
      userId: item.userId,
      severity: ALERT_SEVERITY.HIGH,
      category: ALERT_CATEGORY.READINESS_CRITICAL,
      title: "Critical readiness risk",
      description: `${item.email} is in CRITICAL readiness status with score ${item.readinessScore}.`,
      metadata: {
        readinessScore: item.readinessScore,
        riskReasons: item.riskReasons,
      },
    });
  }

  if (item.riskLevel === "AT_RISK") {
    await createRiskAlertIfMissing({
      internProfileId: item.internProfileId,
      userId: item.userId,
      severity: ALERT_SEVERITY.MEDIUM,
      category: ALERT_CATEGORY.READINESS_AT_RISK,
      title: "At-risk readiness",
      description: `${item.email} is AT_RISK with score ${item.readinessScore}.`,
      metadata: {
        readinessScore: item.readinessScore,
        riskReasons: item.riskReasons,
      },
    });
  }

  const recentSnapshots = await prisma.internReadinessSnapshot.findMany({
    where: {
      internProfileId: item.internProfileId,
    },
    orderBy: {
      capturedAt: "desc",
    },
    take: 3,
  });

  if (recentSnapshots.length >= 2) {
    const previousScore = recentSnapshots[0].readinessScore;
    const delta = item.readinessScore - previousScore;

    if (delta <= -10) {
      await createRiskAlertIfMissing({
        internProfileId: item.internProfileId,
        userId: item.userId,
        severity: ALERT_SEVERITY.HIGH,
        category: ALERT_CATEGORY.READINESS_DECLINING,
        title: "Readiness score declining",
        description: `${item.email} readiness dropped by ${Math.abs(delta)} points since the last snapshot.`,
        metadata: {
          previousScore,
          currentScore: item.readinessScore,
          delta,
        },
      });
    }
  }
};

const buildInternReadiness = async (internProfile) => {
  const progressRecords = await prisma.taskProgress.findMany({
    where: { internId: internProfile.userId },
    select: {
      isCompleted: true,
      createdAt: true,
    },
  });

  const submissions = await prisma.submission.findMany({
    where: { internId: internProfile.userId },
    select: {
      status: true,
      createdAt: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const totalTasks = progressRecords.length;
  const completedTasks = progressRecords.filter((item) => item.isCompleted).length;
  const completionRate = totalTasks > 0 ? completedTasks / totalTasks : 0;

  const reviewedSubmissions = submissions.filter(
    (item) => item.status === "APPROVED" || item.status === "REJECTED"
  );
  const approvedSubmissions = reviewedSubmissions.filter((item) => item.status === "APPROVED").length;
  const approvalRate = reviewedSubmissions.length > 0 ? approvedSubmissions / reviewedSubmissions.length : 0;

  const activityWindowStart = new Date();
  activityWindowStart.setDate(activityWindowStart.getDate() - 14);

  const recentSubmissions = submissions.filter((item) => item.createdAt >= activityWindowStart).length;
  const activityRate = clamp(recentSubmissions / 4, 0, 1);

  const pendingReviews = submissions.filter((item) => item.status === "PENDING").length;
  const readinessScore = calculateReadinessScore({ completionRate, approvalRate, activityRate });
  const riskLevel = determineRiskLevel(readinessScore);
  const riskReasons = buildRiskReasons({
    completionRate,
    approvalRate,
    activityRate,
    pendingReviews,
    hasSubmissions: submissions.length > 0,
  });

  const lastActivityAt = submissions[0]?.createdAt || null;

  return {
    internProfileId: internProfile.id,
    userId: internProfile.userId,
    email: internProfile.user.email,
    department: internProfile.department,
    status: internProfile.status,
    track: internProfile.track?.title || null,
    readinessScore,
    riskLevel,
    riskReasons,
    completionRate: round2(completionRate),
    approvalRate: round2(approvalRate),
    activityRate: round2(activityRate),
    pendingReviews,
    lastActivityAt,
  };
};

export const getReadinessSummary = async () => {
  const internProfiles = await prisma.internProfile.findMany({
    include: {
      user: {
        select: {
          email: true,
        },
      },
      track: {
        select: {
          title: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const items = await Promise.all(internProfiles.map((intern) => buildInternReadiness(intern)));

  const averageReadinessScore =
    items.length > 0
      ? Math.round(items.reduce((acc, item) => acc + item.readinessScore, 0) / items.length)
      : 0;

  const atRiskCount = items.filter((item) => item.riskLevel === "AT_RISK").length;
  const criticalCount = items.filter((item) => item.riskLevel === "CRITICAL").length;

  return {
    summary: {
      totalInterns: items.length,
      averageReadinessScore,
      atRiskCount,
      criticalCount,
    },
    items: items.sort((a, b) => a.readinessScore - b.readinessScore),
  };
};

export const captureReadinessSnapshots = async () => {
  ensureReadinessModelsAvailable();

  if (snapshotCaptureRunning) {
    return { captured: 0, skipped: true };
  }

  snapshotCaptureRunning = true;

  try {
    const readiness = await getReadinessSummary();
    const items = readiness.items || [];

    if (items.length > 0) {
      await prisma.internReadinessSnapshot.createMany({
        data: items.map((item) => ({
          internProfileId: item.internProfileId,
          userId: item.userId,
          readinessScore: item.readinessScore,
          riskLevel: item.riskLevel,
          riskReasons: item.riskReasons,
          completionRate: item.completionRate,
          approvalRate: item.approvalRate,
          activityRate: item.activityRate,
          pendingReviews: item.pendingReviews,
        })),
        skipDuplicates: false,
      });

      for (const item of items) {
        await maybeCreateReadinessAlerts(item);
      }
    }

    return { captured: items.length, skipped: false };
  } finally {
    snapshotCaptureRunning = false;
  }
};

export const startReadinessSnapshotScheduler = () => {
  if (snapshotSchedulerTimer) {
    return;
  }

  const intervalHours = Number(process.env.READINESS_SNAPSHOT_INTERVAL_HOURS || DEFAULT_SNAPSHOT_INTERVAL_HOURS);
  const safeIntervalHours = Number.isFinite(intervalHours) && intervalHours > 0
    ? intervalHours
    : DEFAULT_SNAPSHOT_INTERVAL_HOURS;
  const intervalMs = safeIntervalHours * 60 * 60 * 1000;

  const runCapture = async () => {
    try {
      const result = await captureReadinessSnapshots();
      if (!result.skipped) {
        console.log(`Readiness snapshot capture completed: ${result.captured} intern snapshots.`);
      }
    } catch (error) {
      console.error("Readiness snapshot capture failed:", error);
    }
  };

  runCapture();
  snapshotSchedulerTimer = setInterval(runCapture, intervalMs);
};

export const stopReadinessSnapshotScheduler = () => {
  if (!snapshotSchedulerTimer) {
    return;
  }

  clearInterval(snapshotSchedulerTimer);
  snapshotSchedulerTimer = null;
};

const calculateTrendDelta = (fromScore, toScore) => toScore - fromScore;

export const getReadinessTrends = async (daysInput) => {
  ensureReadinessModelsAvailable();

  const requestedDays = Number.parseInt(String(daysInput ?? DEFAULT_TREND_DAYS), 10);
  const days = Number.isFinite(requestedDays)
    ? Math.min(Math.max(requestedDays, 1), MAX_TREND_DAYS)
    : DEFAULT_TREND_DAYS;

  const rangeStart = new Date();
  rangeStart.setDate(rangeStart.getDate() - days);

  const snapshots = await prisma.internReadinessSnapshot.findMany({
    where: {
      capturedAt: {
        gte: rangeStart,
      },
    },
    orderBy: [
      { internProfileId: "asc" },
      { capturedAt: "asc" },
    ],
  });

  const grouped = new Map();

  for (const snapshot of snapshots) {
    const existing = grouped.get(snapshot.internProfileId);

    if (!existing) {
      grouped.set(snapshot.internProfileId, {
        first: snapshot,
        last: snapshot,
      });
      continue;
    }

    existing.last = snapshot;
  }

  const internProfiles = await prisma.internProfile.findMany({
    where: {
      id: {
        in: Array.from(grouped.keys()),
      },
    },
    include: {
      user: {
        select: {
          email: true,
        },
      },
    },
  });

  const profileMap = new Map(internProfiles.map((profile) => [profile.id, profile]));

  const trends = Array.from(grouped.entries()).map(([internProfileId, value]) => {
    const profile = profileMap.get(internProfileId);
    const fromScore = value.first.readinessScore;
    const toScore = value.last.readinessScore;

    return {
      internProfileId,
      email: profile?.user?.email || "Unknown",
      fromScore,
      toScore,
      delta: calculateTrendDelta(fromScore, toScore),
      fromCapturedAt: value.first.capturedAt,
      toCapturedAt: value.last.capturedAt,
      latestRiskLevel: value.last.riskLevel,
    };
  });

  const improving = [...trends]
    .filter((item) => item.delta > 0)
    .sort((a, b) => b.delta - a.delta)
    .slice(0, 5);

  const declining = [...trends]
    .filter((item) => item.delta < 0)
    .sort((a, b) => a.delta - b.delta)
    .slice(0, 5);

  return {
    days,
    totalInternsTracked: trends.length,
    improving,
    declining,
  };
};
