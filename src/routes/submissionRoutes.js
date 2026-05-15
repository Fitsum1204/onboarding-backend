// src/modules/submission/submission.routes.js
import express from "express";
import {
  submitTask,
  updateSubmission,
  getMySubmissions,
  reviewSubmission,
} from "../controllers/submissionController.js";
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware.js';
import { validateRequest } from "../middleware/validateRequest.js";
import {
  reviewSubmissionBodySchema,
  reviewSubmissionParamsSchema,
  submitTaskSchema,
  updateSubmissionBodySchema,
  updateSubmissionParamsSchema,
} from "../validators/submissionValidators.js";

const router = express.Router();

// 👨‍🎓 Intern
router.post("/", authMiddleware, validateRequest({ body: submitTaskSchema }), submitTask);
router.put(
  "/:taskId",
  authMiddleware,
  validateRequest({ params: updateSubmissionParamsSchema, body: updateSubmissionBodySchema }),
  updateSubmission
);
router.get("/me", authMiddleware, getMySubmissions);

// 👨‍💼 Admin
router.patch(
  "/:id/review",
  authMiddleware,
  adminMiddleware,
  validateRequest({ params: reviewSubmissionParamsSchema, body: reviewSubmissionBodySchema }),
  reviewSubmission
);

export default router;