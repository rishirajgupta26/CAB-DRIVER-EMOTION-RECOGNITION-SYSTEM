
import type { Response } from "express";
import type { AuthRequest } from "../middlewares/auth.middleware.js";
import { pool } from "../config/database.js";

// GET LOGGED-IN DRIVER PROFILE
export async function getDriverProfile(
  req: AuthRequest,
  res: Response
) {
  try {
    const userId = req.user?.id;

    const result = await pool.query(
      `SELECT
        u.id AS user_id,
        u.name,
        u.email,
        u.role,
        d.id AS driver_id,
        d.license_number,
        d.phone,
        d.created_at
       FROM users u
       INNER JOIN drivers d ON u.id = d.user_id
       WHERE u.id = $1 AND u.role = 'driver'`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Driver profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Driver profile fetched successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Driver profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch driver profile",
    });
  }
}


// UPDATE LOGGED-IN DRIVER PROFILE
export async function updateDriverProfile(
  req: AuthRequest,
  res: Response
) {
  const userId = req.user?.id;
  const { name, phone, license_number } = req.body;

  if (
    (name !== undefined &&
      (typeof name !== "string" || !name.trim())) ||
    (phone !== undefined &&
      (typeof phone !== "string" || !phone.trim())) ||
    (license_number !== undefined &&
      (typeof license_number !== "string" || !license_number.trim()))
  ) {
    return res.status(400).json({
      success: false,
      message: "Provided fields must be non-empty strings",
    });
  }

  if (
    name === undefined &&
    phone === undefined &&
    license_number === undefined
  ) {
    return res.status(400).json({
      success: false,
      message: "At least one field is required",
    });
  }

  try {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const driverResult = await client.query(
        `SELECT d.id
         FROM drivers d
         INNER JOIN users u ON u.id = d.user_id
         WHERE u.id = $1 AND u.role = 'driver'`,
        [userId]
      );

      if (driverResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Driver profile not found",
        });
      }

      const driverId = driverResult.rows[0].id;

      if (name !== undefined) {
        await client.query(
          "UPDATE users SET name = $1 WHERE id = $2",
          [name.trim(), userId]
        );
      }

      await client.query(
        `UPDATE drivers
         SET phone = COALESCE($1, phone),
             license_number = COALESCE($2, license_number)
         WHERE id = $3`,
        [
          phone === undefined ? null : phone.trim(),
          license_number === undefined
            ? null
            : license_number.trim(),
          driverId,
        ]
      );

      await client.query("COMMIT");

      return res.status(200).json({
        success: true,
        message: "Driver profile updated successfully",
      });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Update driver profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update driver profile",
    });
  }
}
