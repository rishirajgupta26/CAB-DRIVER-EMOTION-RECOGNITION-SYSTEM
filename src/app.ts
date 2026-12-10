
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import { pool } from "./config/database.js";
import authRoutes from "./routes/auth.routes.js";
import {
  authenticateToken,
  authorizeRoles,
} from "./middlewares/auth.middleware.js";
import adminRoutes from "./routes/admin.routes.js";
import driverRoutes from "./routes/driver.routes.js";

dotenv.config();

const app = express();

// Security and request middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/driver", driverRoutes);

// Health Check
app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      success: true,
      message: "Cab Driver Monitoring Backend is running",
      database: "connected",
      status: "healthy",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    res.status(503).json({
      success: false,
      message: "Database connection failed",
      database: "disconnected",
      status: "unhealthy",
    });
  }
});

// Protected test routes
app.get(
  "/api/test/protected",
  authenticateToken,
  (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Authentication successful",
    });
  }
);

app.get(
  "/api/test/admin",
  authenticateToken,
  authorizeRoles("admin"),
  (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Admin access granted",
    });
  }
);

app.get(
  "/api/test/driver",
  authenticateToken,
  authorizeRoles("driver"),
  (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Driver access granted",
    });
  }
);

export default app;
