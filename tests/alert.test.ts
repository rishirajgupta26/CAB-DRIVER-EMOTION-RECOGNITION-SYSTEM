
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import { pool } from "../src/config/database.js";

describe("Alert API Tests", () => {
  let driverToken: string;
  let adminToken: string;
  let userId: number;
  let driverId: number;

  const testEmail = `alert_test_${Date.now()}@example.com`;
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
      ["Alert Test Driver", testEmail, "test_password", "driver"]
    );

    userId = userResult.rows[0].id;

    // Create temporary driver profile
    const driverResult = await pool.query(
      `INSERT INTO drivers (user_id, license_number, phone)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [userId, `ALT-${Date.now()}`, "9876543210"]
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
    // Related driver and alert records are removed by CASCADE.
    if (userId) {
      await pool.query("DELETE FROM users WHERE id = $1", [userId]);
    }
  });

  // Test 1: Create alert successfully
  it("should create a safety alert successfully", async () => {
    const response = await request(app)
      .post("/api/driver/alerts")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        alert_type: "Drowsiness",
        description: "Driver eyes remained closed.",
        severity: "high",
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.driver_id).toBe(driverId);
    expect(response.body.data.alert_type).toBe("Drowsiness");
    expect(response.body.data.severity).toBe("high");
  });

  // Test 2: Default severity
  it("should use medium severity when severity is omitted", async () => {
    const response = await request(app)
      .post("/api/driver/alerts")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        alert_type: "Head Position",
        description: "Unusual head movement detected.",
      });

    expect(response.status).toBe(201);
    expect(response.body.data.severity).toBe("medium");
  });

  // Test 3: Reject missing alert type
  it("should reject missing alert type", async () => {
    const response = await request(app)
      .post("/api/driver/alerts")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        description: "Test alert",
      });

    expect(response.status).toBe(400);
  });

  // Test 4: Reject empty alert type
  it("should reject empty alert type", async () => {
    const response = await request(app)
      .post("/api/driver/alerts")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        alert_type: "   ",
      });

    expect(response.status).toBe(400);
  });

  // Test 5: Reject invalid severity
  it("should reject invalid severity", async () => {
    const response = await request(app)
      .post("/api/driver/alerts")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        alert_type: "Drowsiness",
        severity: "critical",
      });

    expect(response.status).toBe(400);
  });

  // Test 6: Reject non-string description
  it("should reject non-string description", async () => {
    const response = await request(app)
      .post("/api/driver/alerts")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        alert_type: "Drowsiness",
        description: 123,
      });

    expect(response.status).toBe(400);
  });

  // Test 7: Get driver's alerts
  it("should retrieve the logged-in driver's alerts", async () => {
    const response = await request(app)
      .get("/api/driver/alerts")
      .set("Authorization", `Bearer ${driverToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);

    expect(
      response.body.data.every(
        (alert: { driver_id: number }) => alert.driver_id === driverId
      )
    ).toBe(true);
  });

  // Test 8: Reject request without token
  it("should reject requests without authentication", async () => {
    const response = await request(app)
      .get("/api/driver/alerts");

    expect(response.status).toBe(401);
  });

  // Test 9: Admin cannot access driver alert APIs
  it("should reject admin access to driver alert APIs", async () => {
    const response = await request(app)
      .get("/api/driver/alerts")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(403);
  });

  // Test 10: Driver cannot access admin alert APIs
  it("should reject driver access to admin alert APIs", async () => {
    const response = await request(app)
      .get("/api/admin/alerts")
      .set("Authorization", `Bearer ${driverToken}`);

    expect(response.status).toBe(403);
  });

  // Test 11: Admin can retrieve all alerts
  it("should allow admin to retrieve all alerts", async () => {
    const response = await request(app)
      .get("/api/admin/alerts")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);

    expect(
      response.body.data.some(
        (alert: { driver_id: number }) => alert.driver_id === driverId
      )
    ).toBe(true);
  });
});
