import express from 'express';
import { createIntern,getInternDashboard } from '../controllers/internController.js';
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware.js';


const router = express.Router();



router.post("/", authMiddleware, adminMiddleware, createIntern);
router.get(
  "/dashboard",
  authMiddleware,
  getInternDashboard
);


export default router;