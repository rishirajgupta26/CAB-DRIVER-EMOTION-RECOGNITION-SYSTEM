
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";

import app from "../src/app.js";
import { pool } from "../src/config/database.js";

const uniqueId = randomUUID();

const adminEmail = `test-admin-${uniqueId}@example.com`;
const driverEmail = `test-driver-${uniqueId}@example.com`;
const registrationEmail = `test-register-${uniqueId}@example.com`;

const testPassword = "TestPassword@123";

const testEmails = [
  adminEmail,
  driverEmail,
  registrationEmail,
];

describe("Authentication API Tests", () => {
  beforeAll(async () => {
    const hashedPassword = await bcrypt.hash(testPassword, 4);

    // Create temporary admin account
    await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)`,
      ["Test Admin", adminEmail, hashedPassword, "admin"]
    );

    // Create temporary driver account
    const driverResult = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      ["Test Driver", driverEmail, hashedPassword, "driver"]
    );

    await pool.query(
      `INSERT INTO drivers (user_id, license_number, phone)
       VALUES ($1, $2, $3)`,
      [
        driverResult.rows[0].id,
        `TEST-${uniqueId}`,
        "9000000000",
      ]
    );
  });

  afterAll(async () => {
    // Delete only temporary test records
    await pool.query(
      `DELETE FROM drivers
       WHERE user_id IN (
         SELECT id FROM users WHERE email = ANY($1::text[])
       )`,
      [testEmails]
    );

    await pool.query(
      "DELETE FROM users WHERE email = ANY($1::text[])",
      [testEmails]
    );

    await pool.end();
  });

  it("should register a new driver successfully", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test Registration",
        email: registrationEmail,
        password: testPassword,
        phone: "9111111111",
        license_number: `REG-${uniqueId}`,
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.user.role).toBe("driver");
    expect(response.body.user.email).toBe(registrationEmail);
    expect(response.body.token).toBeDefined();
  });

  it("should reject duplicate email registration", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Duplicate Driver",
        email: registrationEmail,
        password: testPassword,
        phone: "9222222222",
        license_number: `DUP-${uniqueId}`,
      });

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Email already registered");
  });

  it("should login an admin successfully", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: adminEmail,
        password: testPassword,
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.user.role).toBe("admin");
    expect(response.body.token).toBeDefined();
  });

  it("should login a driver successfully", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: driverEmail,
        password: testPassword,
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.user.role).toBe("driver");
    expect(response.body.token).toBeDefined();
  });

  it("should reject an incorrect password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: adminEmail,
        password: "WrongPassword123",
      });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Invalid email or password");
  });

  it("should reject an unknown email", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: `unknown-${uniqueId}@example.com`,
        password: testPassword,
      });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});
