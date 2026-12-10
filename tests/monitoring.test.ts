
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import { pool } from "../src/config/database.js";

describe("Monitoring API Tests", () => {
  let driverToken: string;
  let adminToken: string;
  let userId: number;
  let driverId: number;

  const testEmail = `monitoring_test_${Date.now()}@example.com`;

  const secret = process.env.JWT_SECRET;

  beforeAll(async () => {
    if (!secret) {
      throw new Error("JWT_SECRET is missing from test environment.");
    }

    // Create temporary test user
    const userResult = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      ["Monitoring Test Driver", testEmail, "test_password", "driver"]
    );

    userId = userResult.rows[0].id;

    // Create temporary driver profile
    const driverResult = await pool.query(
      `INSERT INTO drivers (user_id, license_number, phone)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [userId, `MON-${Date.now()}`, "9876543210"]
    );

    driverId = driverResult.rows[0].id;

    // Generate driver JWT
    driverToken = jwt.sign(
      {
        id: userId,
        email: testEmail,
        role: "driver",
      },
      secret,
      { expiresIn: "1h" }
    );

    // Generate admin JWT
    adminToken = jwt.sign(
      {
        id: 999999,
        email: "admin-test@example.com",
        role: "admin",
      },
      secret,
      { expiresIn: "1h" }
    );
  });

  afterAll(async () => {
    // Delete only the temporary test user.
    // Related driver and monitoring records are removed by CASCADE.
    if (userId) {
      await pool.query("DELETE FROM users WHERE id = $1", [userId]);
    }
  });

  // Test 1: Save monitoring data
  it("should save monitoring data successfully", async () => {
    const response = await request(app)
      .post("/api/driver/monitoring")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        eye_status: "Open",
        head_position: "Normal",
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.driver_id).toBe(driverId);
    expect(response.body.data.eye_status).toBe("Open");
    expect(response.body.data.head_position).toBe("Normal");
  });

  // Test 2: Reject missing monitoring fields
  it("should reject invalid monitoring data", async () => {
    const response = await request(app)
      .post("/api/driver/monitoring")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        eye_status: "Open",
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  // Test 3: Reject excessively long values
  it("should reject monitoring values exceeding column limits", async () => {
    const response = await request(app)
      .post("/api/driver/monitoring")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        eye_status: "A".repeat(31),
        head_position: "Normal",
      });

    expect(response.status).toBe(400);
  });

  // Test 4: Get driver's monitoring history
  it("should retrieve the logged-in driver's monitoring history", async () => {
    const response = await request(app)
      .get("/api/driver/monitoring")
      .set("Authorization", `Bearer ${driverToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(
      response.body.data.every(
        (record: { driver_id: number }) => record.driver_id === driverId
      )
    ).toBe(true);
  });

  // Test 5: Reject request without token
  it("should reject requests without authentication", async () => {
    const response = await request(app)
      .get("/api/driver/monitoring");

    expect(response.status).toBe(401);
  });

  // Test 6: Admin cannot access driver monitoring APIs
  it("should reject admin access to driver monitoring APIs", async () => {
    const response = await request(app)
      .get("/api/driver/monitoring")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(403);
  });

  // Test 7: Driver cannot access admin monitoring API
  it("should reject driver access to admin monitoring API", async () => {
    const response = await request(app)
      .get("/api/admin/monitoring")
      .set("Authorization", `Bearer ${driverToken}`);

    expect(response.status).toBe(403);
  });

  // Test 8: Admin can retrieve all monitoring records
  it("should allow admin to retrieve all monitoring records", async () => {
    const response = await request(app)
      .get("/api/admin/monitoring")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);

    expect(
      response.body.data.some(
        (record: { driver_id: number }) => record.driver_id === driverId
      )
    ).toBe(true);
  });
});
