
import { Router } from "express";

import {
  getDriverProfile,
  updateDriverProfile,
} from "../controllers/driver.controller.js";

import {
  addVehicle,
  getMyVehicles,
  updateVehicle,
  deleteVehicle,
} from "../controllers/vehicle.controller.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

import {
  saveMonitoringData,
  getMyMonitoringHistory,
} from "../controllers/monitoring.controller.js";

import {
  saveEmotion,
  getMyEmotionHistory,
} from "../controllers/emotion.controller.js";

import {
  createAlert,
  getMyAlerts,
} from "../controllers/alert.controller.js";

const router = Router();

// All driver routes require driver authentication
router.use(authenticateToken, authorizeRoles("driver"));

// Driver profile APIs
router.get("/profile", getDriverProfile);
router.put("/profile", updateDriverProfile);

// Vehicle APIs
router.post("/vehicles", addVehicle);
router.get("/vehicles", getMyVehicles);
router.put("/vehicles/:id", updateVehicle);
router.delete("/vehicles/:id", deleteVehicle);

// Monitoring APIs
router.post("/monitoring", saveMonitoringData);
router.get("/monitoring", getMyMonitoringHistory);

// Emotion APIs
router.post("/emotions", saveEmotion);
router.get("/emotions", getMyEmotionHistory);

// Alert APIs
router.post("/alerts", createAlert);
router.get("/alerts", getMyAlerts);

export default router;
