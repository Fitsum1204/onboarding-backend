import express from "express";
import {
  getTechStackTemplates,
  getTechStackTemplateById,
} from "../controllers/techStackController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get all tech stack templates (public)
router.get("/", getTechStackTemplates);

// Get tech stack template by ID (public)
router.get("/:id", getTechStackTemplateById);

export default router;
