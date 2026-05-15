import express from "express";
import {
  reviewCode,
  generateLearningPath,
  askQuestion,
  generateExercise,
  generateCustomTrack,
} from "../controllers/aiController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { aiLimiters } from "../middleware/aiLimiters.js";
import {
  askQuestionSchema,
  generateCustomTrackSchema,
  generateExerciseSchema,
  generateLearningPathSchema,
  reviewCodeSchema,
} from "../validators/aiValidators.js";

const router = express.Router();

// Code Review
router.post(
  "/review",
  authMiddleware,
  aiLimiters.reviewCode,
  validateRequest({ body: reviewCodeSchema }),
  reviewCode
);

// Generate Learning Path
router.post(
  "/learning-path",
  authMiddleware,
  aiLimiters.generateLearningPath,
  validateRequest({ body: generateLearningPathSchema }),
  generateLearningPath
);

// Technical Q&A
router.post(
  "/ask",
  authMiddleware,
  aiLimiters.askQuestion,
  validateRequest({ body: askQuestionSchema }),
  askQuestion
);

// Generate Exercise
router.post(
  "/exercise",
  authMiddleware,
  aiLimiters.generateExercise,
  validateRequest({ body: generateExerciseSchema }),
  generateExercise
);

// Generate Custom Track
router.post(
  "/generate-custom-track",
  authMiddleware,
  aiLimiters.generateCustomTrack,
  validateRequest({ body: generateCustomTrackSchema }),
  generateCustomTrack
);

export default router;
