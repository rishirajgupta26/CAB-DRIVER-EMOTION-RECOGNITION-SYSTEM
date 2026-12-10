
import { describe, it, expect } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app.js";

const secret = process.env.JWT_SECRET!;

function generateTestToken(role: "admin" | "driver") {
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

describe("JWT Authentication Middleware", () => {
  it("should reject requests without a token", async () => {
    const response = await request(app)
      .get("/api/test/protected");

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it("should reject an invalid token", async () => {
    const response = await request(app)
      .get("/api/test/protected")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  it("should allow a valid admin token", async () => {
    const token = generateTestToken("admin");

    const response = await request(app)
      .get("/api/test/admin")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Admin access granted");
  });

  it("should allow a valid driver token", async () => {
    const token = generateTestToken("driver");

    const response = await request(app)
      .get("/api/test/driver")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Driver access granted");
  });

  it("should deny driver access to admin API", async () => {
    const token = generateTestToken("driver");

    const response = await request(app)
      .get("/api/test/admin")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it("should deny admin access to driver API", async () => {
    const token = generateTestToken("admin");

    const response = await request(app)
      .get("/api/test/driver")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it("should reject an expired token", async () => {
    const token = jwt.sign(
      {
        id: 1,
        email: "driver@test.com",
        role: "driver",
      },
      secret,
      { expiresIn: -1 }
    );

    const response = await request(app)
      .get("/api/test/protected")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
  });
});
