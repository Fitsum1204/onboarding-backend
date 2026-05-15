import express from "express";
import {
  saveCustomTrack,
  switchTrack,
  getUserCustomTracks,
} from "../controllers/customTrackController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

// Save generated custom track
router.post("/save", authMiddleware, saveCustomTrack);

// Switch between tracks
router.put("/switch", authMiddleware, switchTrack);

// Get user's custom tracks
router.get("/my-tracks", authMiddleware, getUserCustomTracks);

export default router;
