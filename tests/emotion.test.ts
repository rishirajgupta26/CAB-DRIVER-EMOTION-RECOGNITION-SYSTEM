
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import { pool } from "../src/config/database.js";

describe("Emotion API Tests", () => {
  let driverToken: string;
  let adminToken: string;
  let userId: number;
  let driverId: number;

  const testEmail = `emotion_test_${Date.now()}@example.com`;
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
      ["Emotion Test Driver", testEmail, "test_password", "driver"]
    );

    userId = userResult.rows[0].id;

    // Create temporary driver profile
    const driverResult = await pool.query(
      `INSERT INTO drivers (user_id, license_number, phone)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [userId, `EMO-${Date.now()}`, "9876543210"]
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
    // Related driver and emotion records are removed by CASCADE.
    if (userId) {
      await pool.query("DELETE FROM users WHERE id = $1", [userId]);
    }
  });

  // Test 1: Save emotion successfully
  it("should save emotion successfully", async () => {
    const response = await request(app)
      .post("/api/driver/emotions")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        emotion: "Happy",
        confidence: 95.5,
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.driver_id).toBe(driverId);
    expect(response.body.data.emotion).toBe("Happy");
    expect(Number(response.body.data.confidence)).toBe(95.5);
  });

  // Test 2: Reject missing emotion
  it("should reject missing emotion", async () => {
    const response = await request(app)
      .post("/api/driver/emotions")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        confidence: 85,
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  // Test 3: Reject empty emotion
  it("should reject empty emotion", async () => {
    const response = await request(app)
      .post("/api/driver/emotions")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        emotion: "   ",
        confidence: 85,
      });

    expect(response.status).toBe(400);
  });

  // Test 4: Reject invalid confidence
  it("should reject non-numeric confidence", async () => {
    const response = await request(app)
      .post("/api/driver/emotions")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        emotion: "Happy",
        confidence: "high",
      });

    expect(response.status).toBe(400);
  });

  // Test 5: Reject confidence outside 0-100
  it("should reject confidence greater than 100", async () => {
    const response = await request(app)
      .post("/api/driver/emotions")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        emotion: "Happy",
        confidence: 120,
      });

    expect(response.status).toBe(400);
  });

  // Test 6: Reject negative confidence
  it("should reject negative confidence", async () => {
    const response = await request(app)
      .post("/api/driver/emotions")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        emotion: "Sad",
        confidence: -10,
      });

    expect(response.status).toBe(400);
  });

  // Test 7: Get driver's emotion history
  it("should retrieve the driver's emotion history", async () => {
    const response = await request(app)
      .get("/api/driver/emotions")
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

  // Test 8: Reject request without token
  it("should reject requests without authentication", async () => {
    const response = await request(app)
      .get("/api/driver/emotions");

    expect(response.status).toBe(401);
  });

  // Test 9: Admin cannot access driver emotion APIs
  it("should reject admin access to driver emotion APIs", async () => {
    const response = await request(app)
      .get("/api/driver/emotions")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(403);
  });

  // Test 10: Driver cannot access admin emotion APIs
  it("should reject driver access to admin emotion APIs", async () => {
    const response = await request(app)
      .get("/api/admin/emotions")
      .set("Authorization", `Bearer ${driverToken}`);

    expect(response.status).toBe(403);
  });

  // Test 11: Admin can retrieve all emotion records
  it("should allow admin to retrieve all emotion records", async () => {
    const response = await request(app)
      .get("/api/admin/emotions")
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
