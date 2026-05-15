// src/modules/admin/admin.routes.js
import express from "express";
import {
  getAllInterns,
  getAllSubmissions,
  getInternDetails,
  getEligibleInternUsers,
} from "../controllers/adminController.js";

import{authMiddleware,adminMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

// 👨‍💼 Admin only
router.get("/interns", authMiddleware, adminMiddleware, getAllInterns);
router.get("/submissions", authMiddleware, adminMiddleware, getAllSubmissions);
router.get("/interns/:id", authMiddleware, adminMiddleware, getInternDetails);
router.get("/eligible-interns", authMiddleware, adminMiddleware, getEligibleInternUsers);

export default router;