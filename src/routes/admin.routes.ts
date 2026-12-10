
import { Router } from "express";
import {
  getDashboardStats,
  getAllDrivers,
} from "../controllers/admin.controller.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

import {
  getAllMonitoringRecords,
} from "../controllers/monitoring.controller.js";

import {
  getAllEmotionRecords,
} from "../controllers/emotion.controller.js";

import {
  getAllAlerts,
} from "../controllers/alert.controller.js";

const router = Router();

// All admin routes require admin authentication
router.use(authenticateToken, authorizeRoles("admin"));

// Monitoring APIs
router.get("/monitoring", getAllMonitoringRecords);

// Emotion APIs
router.get("/emotions", getAllEmotionRecords);

// Alert APIs
router.get("/alerts", getAllAlerts);

// Dashboard statistics
router.get("/dashboard", getDashboardStats);

// Get all drivers
router.get("/drivers", getAllDrivers);

export default router;
