import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
  getJobMarketInsights,
  getPortfolioRecommendations,
  triggerJobScrape,
} from "../controllers/jobMarketController.js";

const router = express.Router();

router.post("/scrape", authMiddleware, triggerJobScrape);
router.get("/insights", authMiddleware, getJobMarketInsights);
router.get("/recommendations", authMiddleware, getPortfolioRecommendations);

export default router;
