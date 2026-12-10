
import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../config/database.js";

function generateToken(user: {
  id: number;
  email: string;
  role: string;
}) {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is missing in .env");
  }

  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    secret,
    { expiresIn: "1d" }
  );
}

// DRIVER REGISTRATION
export async function registerDriver(
  req: Request,
  res: Response
) {
  const { name, email, password, phone, license_number } = req.body;

  if (!name || !email || !password || !phone || !license_number) {
    return res.status(400).json({
      success: false,
      message: "All fields are required",
    });
  }

  if (typeof password !== "string" || password.length < 8) {
    return res.status(400).json({
      success: false,
      message: "Password must contain at least 8 characters",
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existingUser = await client.query(
      "SELECT id FROM users WHERE email = $1",
      [normalizedEmail]
    );

    if (existingUser.rows.length > 0) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const userResult = await client.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role`,
      [String(name).trim(), normalizedEmail, hashedPassword, "driver"]
    );

    const user = userResult.rows[0];

    await client.query(
      `INSERT INTO drivers (user_id, license_number, phone)
       VALUES ($1, $2, $3)`,
      [user.id, String(license_number).trim(), String(phone).trim()]
    );

    await client.query("COMMIT");

    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      message: "Driver registered successfully",
      token,
      user,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Driver registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Driver registration failed",
    });
  } finally {
    client.release();
  }
}

// DRIVER AND ADMIN LOGIN
export async function loginUser(
  req: Request,
  res: Response
) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required",
    });
  }

  try {
    const normalizedEmail = String(email).trim().toLowerCase();

    const result = await pool.query(
      `SELECT id, name, email, password, role
       FROM users
       WHERE email = $1`,
      [normalizedEmail]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const user = result.rows[0];

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
}
