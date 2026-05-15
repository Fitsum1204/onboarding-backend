// src/modules/track/track.routes.js
import express from "express";
import {
  createTrack,
  createModule,
  createTask,
  getTrackById,
  getAllTracks,
} from "../controllers/trackController.js";
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

// 🔐 Admin only
router.post("/", authMiddleware, adminMiddleware, createTrack);
router.post("/module", authMiddleware, adminMiddleware, createModule);
router.post("/task", authMiddleware, adminMiddleware, createTask);

// 👨‍🎓 Intern/Admin
router.get("/", authMiddleware, getAllTracks);
router.get("/:id", authMiddleware, getTrackById);

export default router;