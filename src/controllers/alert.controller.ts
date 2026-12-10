
import { Request, Response } from "express";
import { pool } from "../config/database.js";
import { AuthRequest } from "../middlewares/auth.middleware.js";

const allowedSeverities = ["low", "medium", "high"];

// Create a safety alert for the logged-in driver
export const createAlert = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { alert_type, description, severity } = req.body;

    // Validate alert type
    if (
      typeof alert_type !== "string" ||
      !alert_type.trim() ||
      alert_type.trim().length > 50
    ) {
      res.status(400).json({
        success: false,
        message: "Valid alert type is required (maximum 50 characters).",
      });
      return;
    }

    // Validate description
    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Description must be a string.",
      });
      return;
    }

    // Validate severity (default: medium)
    const alertSeverity = severity ?? "medium";

    if (
      typeof alertSeverity !== "string" ||
      !allowedSeverities.includes(alertSeverity)
    ) {
      res.status(400).json({
        success: false,
        message: "Severity must be low, medium, or high.",
      });
      return;
    }

    // Find driver ID using logged-in user's ID
    const driverResult = await pool.query(
      "SELECT id FROM drivers WHERE user_id = $1",
      [req.user!.id]
    );

    if (driverResult.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: "Driver profile not found.",
      });
      return;
    }

    const driverId = driverResult.rows[0].id;

    // Create alert
    const result = await pool.query(
      `INSERT INTO alerts
       (driver_id, alert_type, description, severity)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        driverId,
        alert_type.trim(),
        description?.trim() || null,
        alertSeverity,
      ]
    );

    res.status(201).json({
      success: true,
      message: "Safety alert created successfully.",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Create alert error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// Get alerts belonging to the logged-in driver
export const getMyAlerts = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const driverResult = await pool.query(
      "SELECT id FROM drivers WHERE user_id = $1",
      [req.user!.id]
    );

    if (driverResult.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: "Driver profile not found.",
      });
      return;
    }

    const result = await pool.query(
      `SELECT * FROM alerts
       WHERE driver_id = $1
       ORDER BY created_at DESC`,
      [driverResult.rows[0].id]
    );

    res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get driver alerts error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// Admin: Get alerts from all drivers
export const getAllAlerts = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await pool.query(
      `SELECT
         a.id,
         a.driver_id,
         u.name AS driver_name,
         u.email AS driver_email,
         a.alert_type,
         a.description,
         a.severity,
         a.created_at
       FROM alerts a
       JOIN drivers d ON a.driver_id = d.id
       JOIN users u ON d.user_id = u.id
       ORDER BY a.created_at DESC`
    );

    res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get all alerts error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};
