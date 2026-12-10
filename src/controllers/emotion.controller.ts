
import { Request, Response } from "express";
import { pool } from "../config/database.js";
import { AuthRequest } from "../middlewares/auth.middleware.js";

// Save detected emotion for the logged-in driver
export const saveEmotion = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { emotion, confidence } = req.body;

    // Validate emotion
    if (
      typeof emotion !== "string" ||
      !emotion.trim() ||
      emotion.trim().length > 50
    ) {
      res.status(400).json({
        success: false,
        message: "Valid emotion is required (maximum 50 characters).",
      });
      return;
    }

    // Validate confidence
    if (
      confidence === undefined ||
      confidence === null ||
      typeof confidence !== "number" ||
      !Number.isFinite(confidence) ||
      confidence < 0 ||
      confidence > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Confidence must be a number between 0 and 100.",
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

    // Save emotion record
    const result = await pool.query(
      `INSERT INTO emotion_logs (driver_id, emotion, confidence)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [driverId, emotion.trim(), confidence]
    );

    res.status(201).json({
      success: true,
      message: "Emotion data saved successfully.",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Save emotion error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// Get emotion history of the logged-in driver
export const getMyEmotionHistory = async (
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
      `SELECT * FROM emotion_logs
       WHERE driver_id = $1
       ORDER BY detected_at DESC`,
      [driverResult.rows[0].id]
    );

    res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get emotion history error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// Admin: Get emotion records of all drivers
export const getAllEmotionRecords = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await pool.query(
      `SELECT
         el.id,
         el.driver_id,
         u.name AS driver_name,
         u.email AS driver_email,
         el.emotion,
         el.confidence,
         el.detected_at
       FROM emotion_logs el
       JOIN drivers d ON el.driver_id = d.id
       JOIN users u ON d.user_id = u.id
       ORDER BY el.detected_at DESC`
    );

    res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get all emotion records error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};
