
import { Request, Response } from "express";
import { pool } from "../config/database.js";
import { AuthRequest } from "../middlewares/auth.middleware.js";

// Save monitoring data for the logged-in driver
export const saveMonitoringData = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const {
      eye_status,
      head_position,
      ear,
      drowsiness,
      distraction,
      pitch,
      yaw,
      roll,
    } = req.body;

    // Existing required fields validation
    if (
      typeof eye_status !== "string" ||
      typeof head_position !== "string" ||
      !eye_status.trim() ||
      !head_position.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Eye status and head position are required.",
      });
      return;
    }

    if (
      eye_status.trim().length > 30 ||
      head_position.trim().length > 50
    ) {
      res.status(400).json({
        success: false,
        message: "Input exceeds the allowed length.",
      });
      return;
    }

    // Validate optional numeric AI fields
    const numericFields = { ear, pitch, yaw, roll };

    for (const [field, value] of Object.entries(numericFields)) {
      if (
        value !== undefined &&
        value !== null &&
        (typeof value !== "number" || !Number.isFinite(value))
      ) {
        res.status(400).json({
          success: false,
          message: `Invalid ${field} value.`,
        });
        return;
      }
    }

    if (
      ear !== undefined &&
      ear !== null &&
      (ear < 0 || ear > 2)
    ) {
      res.status(400).json({
        success: false,
        message: "EAR must be between 0 and 2.",
      });
      return;
    }

    // Validate optional boolean AI fields
    if (
      (drowsiness !== undefined &&
        drowsiness !== null &&
        typeof drowsiness !== "boolean") ||
      (distraction !== undefined &&
        distraction !== null &&
        typeof distraction !== "boolean")
    ) {
      res.status(400).json({
        success: false,
        message: "Drowsiness and distraction must be boolean values.",
      });
      return;
    }

    // Find driver ID using authenticated user's ID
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

    // Save monitoring record with AI results
    const result = await pool.query(
      `INSERT INTO monitoring_logs
       (
         driver_id,
         eye_status,
         head_position,
         ear,
         drowsiness,
         distraction,
         pitch,
         yaw,
         roll
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        driverId,
        eye_status.trim(),
        head_position.trim(),
        ear ?? null,
        drowsiness ?? null,
        distraction ?? null,
        pitch ?? null,
        yaw ?? null,
        roll ?? null,
      ]
    );

    res.status(201).json({
      success: true,
      message: "Monitoring data saved successfully.",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Save monitoring data error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// Get monitoring history of the logged-in driver
export const getMyMonitoringHistory = async (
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
      `SELECT * FROM monitoring_logs
       WHERE driver_id = $1
       ORDER BY monitored_at DESC`,
      [driverResult.rows[0].id]
    );

    res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get monitoring history error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// Admin: Get monitoring records of all drivers
export const getAllMonitoringRecords = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await pool.query(
      `SELECT
         ml.id,
         ml.driver_id,
         u.name AS driver_name,
         u.email AS driver_email,
         ml.eye_status,
         ml.head_position,
         ml.ear,
         ml.drowsiness,
         ml.distraction,
         ml.pitch,
         ml.yaw,
         ml.roll,
         ml.monitored_at
       FROM monitoring_logs ml
       JOIN drivers d ON ml.driver_id = d.id
       JOIN users u ON d.user_id = u.id
       ORDER BY ml.monitored_at DESC`
    );

    res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get all monitoring records error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};
