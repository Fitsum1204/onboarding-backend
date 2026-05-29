import { prisma } from "../config/db.js";
import { sendSuccess, sendBadRequest, sendNotFound, sendError } from "../utils/response.js";
import { reviewSubmissionWorkflow } from "../services/submissionWorkflowService.js";
import { ensureSubmissionThreadRoom } from "../services/chat/chatService.js";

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
      return sendBadRequest(res, "Please provide a valid GitHub repository URL");
    }

    // check if task exists
    const task = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      return sendNotFound(res, "Task not found");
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
      return sendBadRequest(res, "Already submitted. Use update instead.");
    }

    const submission = await prisma.submission.create({
      data: {
        taskId,
        internId: userId,
        githubUrl: normalizedGithubUrl,
        note,
      },
    });

    await ensureSubmissionThreadRoom({
      submissionId: submission.id,
      actor: req.user,
    });

    return sendSuccess(res, submission, "Task submitted", 201);
  } catch (err) {
    console.error("Error submitting task:", err);
    return sendError(res, "Failed to submit task");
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
      return sendBadRequest(res, "Please provide a valid GitHub repository URL");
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
      return sendNotFound(res, "Submission not found");
    }

    const updated = await prisma.submission.update({
      where: { id: submission.id },
      data: {
        githubUrl: normalizedGithubUrl,
        note,
        status: "PENDING", // reset after resubmit
      },
    });

    return sendSuccess(res, updated, "Submission updated");
  } catch (err) {
    console.error("Error updating submission:", err);
    return sendError(res, "Failed to update submission");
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

    return sendSuccess(res, submissions, "Submissions loaded");
  } catch (err) {
    console.error("Error loading submissions:", err);
    return sendError(res, "Failed to load submissions");
  }
};


// ✅ 4. Admin Review

export const reviewSubmission = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, feedback } = req.body;
    const actorUserId = req.user?.id;

    const submission = await reviewSubmissionWorkflow({
      submissionId: id,
      status,
      feedback,
      actorUserId,
    });

    return sendSuccess(res, submission, "Submission reviewed");
  } catch (err) {
    console.error("Error reviewing submission:", err);

    if (err?.code === "P2025") {
      return sendNotFound(res, "Submission not found");
    }

    return sendError(res, "Failed to review submission");
  }
};