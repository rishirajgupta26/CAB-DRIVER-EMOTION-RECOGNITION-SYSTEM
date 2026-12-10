
import { describe, it, expect } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app.js";

const secret = process.env.JWT_SECRET!;

function generateToken(role: "admin" | "driver") {
  return jwt.sign(
    {
      id: role === "admin" ? 2 : 1,
      email: `${role}@test.com`,
      role,
    },
    secret,
    { expiresIn: "1h" }
  );
}

describe("Admin API Tests", () => {
  const adminToken = generateToken("admin");
  const driverToken = generateToken("driver");

  it("should return dashboard statistics for admin", async () => {
    const response = await request(app)
      .get("/api/admin/dashboard")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveProperty("total_drivers");
    expect(response.body.data).toHaveProperty("total_vehicles");
    expect(response.body.data).toHaveProperty("total_monitoring_logs");
    expect(response.body.data).toHaveProperty("total_emotion_logs");
    expect(response.body.data).toHaveProperty("total_alerts");
  });

  it("should return all drivers for admin", async () => {
    const response = await request(app)
      .get("/api/admin/drivers")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toBeInstanceOf(Array);
    expect(response.body).toHaveProperty("total");
  });

  it("should reject requests without a token", async () => {
    const response = await request(app)
      .get("/api/admin/dashboard");

    expect(response.status).toBe(401);
  });

  it("should reject driver access to dashboard", async () => {
    const response = await request(app)
      .get("/api/admin/dashboard")
      .set("Authorization", `Bearer ${driverToken}`);

    expect(response.status).toBe(403);
  });

  it("should reject driver access to drivers list", async () => {
    const response = await request(app)
      .get("/api/admin/drivers")
      .set("Authorization", `Bearer ${driverToken}`);

    expect(response.status).toBe(403);
  });
});
