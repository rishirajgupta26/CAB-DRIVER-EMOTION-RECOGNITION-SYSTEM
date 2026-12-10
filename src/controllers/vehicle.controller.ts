
import type { Response } from "express";
import type { AuthRequest } from "../middlewares/auth.middleware.js";
import { pool } from "../config/database.js";

// ADD VEHICLE FOR LOGGED-IN DRIVER
export async function addVehicle(
  req: AuthRequest,
  res: Response
) {
  const userId = req.user?.id;
  const { vehicle_number, vehicle_model } = req.body;

  if (
    typeof vehicle_number !== "string" ||
    !vehicle_number.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: "Vehicle number is required",
    });
  }

  if (
    vehicle_model !== undefined &&
    vehicle_model !== null &&
    typeof vehicle_model !== "string"
  ) {
    return res.status(400).json({
      success: false,
      message: "Vehicle model must be a string",
    });
  }

  try {
    const driverResult = await pool.query(
      `SELECT id FROM drivers WHERE user_id = $1`,
      [userId]
    );

    if (driverResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Driver profile not found",
      });
    }

    const driverId = driverResult.rows[0].id;

    const result = await pool.query(
      `INSERT INTO vehicles
       (driver_id, vehicle_number, vehicle_model)
       VALUES ($1, $2, $3)
       RETURNING id, driver_id, vehicle_number, vehicle_model, created_at`,
      [
        driverId,
        vehicle_number.trim().toUpperCase(),
        vehicle_model?.trim() || null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Vehicle added successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Vehicle number already registered",
      });
    }

    console.error("Add vehicle error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to add vehicle",
    });
  }
}



 // GET ALL VEHICLES OF LOGGED-IN DRIVER
export async function getMyVehicles(
  req: AuthRequest,
  res: Response
) {
  const userId = req.user?.id;

  try {
    const driverResult = await pool.query(
      "SELECT id FROM drivers WHERE user_id = $1",
      [userId]
    );

    if (driverResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Driver profile not found",
      });
    }

    const driverId = driverResult.rows[0].id;

    const result = await pool.query(
      `SELECT
        id,
        vehicle_number,
        vehicle_model,
        created_at
       FROM vehicles
       WHERE driver_id = $1
       ORDER BY created_at DESC`,
      [driverId]
    );

    return res.status(200).json({
      success: true,
      message: "Vehicles fetched successfully",
      total: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("Fetch vehicles error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch vehicles",
    });
  }
}



 // UPDATE DRIVER'S OWN VEHICLE
export async function updateVehicle(
  req: AuthRequest,
  res: Response
) {
  const userId = req.user?.id;
  const vehicleId = Number(req.params.id);
  const { vehicle_number, vehicle_model } = req.body;

  if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid vehicle ID",
    });
  }

  if (
    vehicle_number === undefined &&
    vehicle_model === undefined
  ) {
    return res.status(400).json({
      success: false,
      message: "At least one field is required",
    });
  }

  if (
    vehicle_number !== undefined &&
    (typeof vehicle_number !== "string" || !vehicle_number.trim())
  ) {
    return res.status(400).json({
      success: false,
      message: "Vehicle number must be a non-empty string",
    });
  }

  if (
    vehicle_model !== undefined &&
    vehicle_model !== null &&
    typeof vehicle_model !== "string"
  ) {
    return res.status(400).json({
      success: false,
      message: "Vehicle model must be a string",
    });
  }

  try {
    const result = await pool.query(
      `UPDATE vehicles
       SET vehicle_number = COALESCE($1, vehicle_number),
           vehicle_model = COALESCE($2, vehicle_model)
       WHERE id = $3
       AND driver_id = (
         SELECT id FROM drivers WHERE user_id = $4
       )
       RETURNING id, driver_id, vehicle_number, vehicle_model, created_at`,
      [
        vehicle_number === undefined
          ? null
          : vehicle_number.trim().toUpperCase(),
        vehicle_model === undefined || vehicle_model === null
          ? null
          : vehicle_model.trim(),
        vehicleId,
        userId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Vehicle updated successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Vehicle number already registered",
      });
    }

    console.error("Update vehicle error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update vehicle",
    });
  }
}


 // DELETE DRIVER'S OWN VEHICLE
export async function deleteVehicle(
  req: AuthRequest,
  res: Response
) {
  const userId = req.user?.id;
  const vehicleId = Number(req.params.id);

  if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid vehicle ID",
    });
  }

  try {
    const result = await pool.query(
      `DELETE FROM vehicles
       WHERE id = $1
       AND driver_id = (
         SELECT id FROM drivers WHERE user_id = $2
       )
       RETURNING id, vehicle_number`,
      [vehicleId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Vehicle deleted successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Delete vehicle error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete vehicle",
    });
  }
}
