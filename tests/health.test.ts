
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Health Check API", () => {
  it("should return healthy status when database is connected", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);

    expect(response.body).toMatchObject({
      success: true,
      message: "Cab Driver Monitoring Backend is running",
      database: "connected",
      status: "healthy",
    });

    expect(response.body.timestamp).toBeDefined();
  });
});
