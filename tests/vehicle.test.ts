
import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
} from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import app from "../src/app.js";
import { pool } from "../src/config/database.js";

const secret = process.env.JWT_SECRET!;
const testEmail = `vehicle-${randomUUID()}@test.com`;
const vehicleNumber = `TEST-${randomUUID().slice(0, 8).toUpperCase()}`;

let driverToken: string;
let userId: number;
let vehicleId: number;

beforeAll(async () => {
  const hashedPassword = await bcrypt.hash("TestPassword123", 4);

  const userResult = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, 'driver')
     RETURNING id`,
    ["Vehicle Test Driver", testEmail, hashedPassword]
  );

  userId = userResult.rows[0].id;

  await pool.query(
    `INSERT INTO drivers (user_id, license_number, phone)
     VALUES ($1, $2, $3)`,
    [userId, `LIC-${randomUUID()}`, "9000000000"]
  );

  driverToken = jwt.sign(
    {
      id: userId,
      email: testEmail,
      role: "driver",
    },
    secret,
    { expiresIn: "1h" }
  );
});

afterAll(async () => {
  // Deleting this temporary user also removes its driver and vehicle records.
  await pool.query(
    "DELETE FROM users WHERE id = $1",
    [userId]
  );
});

describe("Vehicle API Tests", () => {
  it("should add a vehicle successfully", async () => {
    const response = await request(app)
      .post("/api/driver/vehicles")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        vehicle_number: vehicleNumber,
        vehicle_model: "Maruti Swift",
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    vehicleId = response.body.data.id;
    expect(response.body.data.vehicle_number).toBe(vehicleNumber);
  });

  it("should reject vehicle registration without vehicle number", async () => {
    const response = await request(app)
      .post("/api/driver/vehicles")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        vehicle_model: "Maruti Swift",
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("should reject duplicate vehicle numbers", async () => {
    const response = await request(app)
      .post("/api/driver/vehicles")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        vehicle_number: vehicleNumber,
        vehicle_model: "Another Model",
      });

    expect(response.status).toBe(409);
  });

  it("should fetch the logged-in driver's vehicles", async () => {
    const response = await request(app)
      .get("/api/driver/vehicles")
      .set("Authorization", `Bearer ${driverToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.total).toBeGreaterThanOrEqual(1);

    expect(
      response.body.data.some(
        (vehicle: { vehicle_number: string }) =>
          vehicle.vehicle_number === vehicleNumber
      )
    ).toBe(true);
  });

  it("should reject vehicle access without a token", async () => {
    const response = await request(app)
      .get("/api/driver/vehicles");

    expect(response.status).toBe(401);
  });

  it("should reject admin access to driver vehicle APIs", async () => {
    const adminToken = jwt.sign(
      {
        id: 2,
        email: "admin@test.com",
        role: "admin",
      },
      secret,
      { expiresIn: "1h" }
    );

    const response = await request(app)
      .get("/api/driver/vehicles")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(403);
  });


it("should update the driver's own vehicle", async () => {
  const response = await request(app)
    .put(`/api/driver/vehicles/${vehicleId}`)
    .set("Authorization", `Bearer ${driverToken}`)
    .send({
      vehicle_number: `${vehicleNumber}-UPDATED`,
      vehicle_model: "Updated Hyundai i20",
    });

  expect(response.status).toBe(200);
  expect(response.body.success).toBe(true);
  expect(response.body.data.vehicle_model).toBe(
    "Updated Hyundai i20"
  );
});

it("should reject updating a vehicle that does not exist or belong to the driver", async () => {
  const response = await request(app)
    .put("/api/driver/vehicles/999999999")
    .set("Authorization", `Bearer ${driverToken}`)
    .send({
      vehicle_model: "Unauthorized Update",
    });

  expect(response.status).toBe(404);
});

it("should delete the driver's own vehicle", async () => {
  const response = await request(app)
    .delete(`/api/driver/vehicles/${vehicleId}`)
    .set("Authorization", `Bearer ${driverToken}`);

  expect(response.status).toBe(200);
  expect(response.body.success).toBe(true);
});

it("should return 404 when deleting a non-existent vehicle", async () => {
  const response = await request(app)
    .delete("/api/driver/vehicles/999999999")
    .set("Authorization", `Bearer ${driverToken}`);

  expect(response.status).toBe(404);
});

});
