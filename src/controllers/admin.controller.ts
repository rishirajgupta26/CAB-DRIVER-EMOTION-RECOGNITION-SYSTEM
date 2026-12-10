
import type { Request, Response } from "express";
import { pool } from "../config/database.js";

// ADMIN DASHBOARD STATISTICS
export async function getDashboardStats(
  _req: Request,
  res: Response
) {
  try {
    const result = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM drivers) AS total_drivers,
        (SELECT COUNT(*) FROM vehicles) AS total_vehicles,
        (SELECT COUNT(*) FROM monitoring_logs) AS total_monitoring_logs,
        (SELECT COUNT(*) FROM emotion_logs) AS total_emotion_logs,
        (SELECT COUNT(*) FROM alerts) AS total_alerts
    `);

    return res.status(200).json({
      success: true,
      message: "Dashboard statistics fetched successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Dashboard statistics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard statistics",
    });
  }
}

// GET ALL REGISTERED DRIVERS
export async function getAllDrivers(
  _req: Request,
  res: Response
) {
  try {
    const result = await pool.query(`
      SELECT
        d.id AS driver_id,
        u.id AS user_id,
        u.name,
        u.email,
        u.role,
        d.license_number,
        d.phone,
        d.created_at
      FROM drivers d
      INNER JOIN users u ON d.user_id = u.id
      ORDER BY d.created_at DESC
    `);

    return res.status(200).json({
      success: true,
      message: "Drivers fetched successfully",
      total: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("Fetch drivers error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch drivers",
    });
  }
}
