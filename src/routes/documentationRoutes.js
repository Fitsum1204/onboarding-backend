import express from "express";
import {
  getAllDocumentation,
  getDocumentationById,
  createDocumentation,
  updateDocumentation,
  deleteDocumentation,
  getAllLearningPaths,
  getLearningPathById,
  createLearningPath,
  updateLearningPath,
  deleteLearningPath,
  startLearningPath,
  completeStep,
  getUserProgress,
} from "../controllers/documentationController.js";
import { authMiddleware} from "../middleware/authMiddleware.js";

const router = express.Router();

// Documentation Routes
router.get("/documentation", authMiddleware, getAllDocumentation);
router.get("/documentation/:id", authMiddleware, getDocumentationById);
router.post("/documentation", authMiddleware, createDocumentation);
router.put("/documentation/:id", authMiddleware, updateDocumentation);
router.delete("/documentation/:id", authMiddleware, deleteDocumentation);

// Learning Paths Routes
router.get("/learning-paths", authMiddleware, getAllLearningPaths);
router.get("/learning-paths/:id", authMiddleware, getLearningPathById);
router.post("/learning-paths", authMiddleware, createLearningPath);
router.put("/learning-paths/:id", authMiddleware, updateLearningPath);
router.delete("/learning-paths/:id", authMiddleware, deleteLearningPath);

// Progress Routes
router.post("/learning-paths/:id/start", authMiddleware, startLearningPath);
router.post("/steps/:stepId/complete", authMiddleware, completeStep);
router.get("/progress", authMiddleware, getUserProgress);

export default router;
