// src/modules/admin/admin.routes.js
import express from "express";
import {
  getAllInterns,
  getAllSubmissions,
  getInternDetails,
  getEligibleInternUsers,
  getAuditLogs,
  getReadinessSummary,
  getReadinessTrends,
  captureReadinessSnapshotsNow,
  getRiskAlerts,
  resolveRiskAlert,
  getInternInterventions,
  createInternIntervention,
} from "../controllers/adminController.js";

import{authMiddleware,adminMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

// 👨‍💼 Admin only
router.get("/interns", authMiddleware, adminMiddleware, getAllInterns);
router.get("/submissions", authMiddleware, adminMiddleware, getAllSubmissions);
router.get("/interns/:id", authMiddleware, adminMiddleware, getInternDetails);
router.get("/eligible-interns", authMiddleware, adminMiddleware, getEligibleInternUsers);
router.get("/audit-logs", authMiddleware, adminMiddleware, getAuditLogs);
router.get("/readiness-summary", authMiddleware, adminMiddleware, getReadinessSummary);
router.get("/readiness-trends", authMiddleware, adminMiddleware, getReadinessTrends);
router.post("/readiness-snapshots/capture", authMiddleware, adminMiddleware, captureReadinessSnapshotsNow);
router.get("/risk-alerts", authMiddleware, adminMiddleware, getRiskAlerts);
router.patch("/risk-alerts/:id/resolve", authMiddleware, adminMiddleware, resolveRiskAlert);
router.get("/interns/:id/interventions", authMiddleware, adminMiddleware, getInternInterventions);
router.post("/interns/:id/interventions", authMiddleware, adminMiddleware, createInternIntervention);

export default router;