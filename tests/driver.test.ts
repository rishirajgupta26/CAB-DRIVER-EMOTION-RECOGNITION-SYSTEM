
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
const testEmail = `driver-${randomUUID()}@test.com`;
const testLicense = `TEST-${randomUUID()}`;

let driverToken: string;
let driverId: number;

const adminToken = jwt.sign(
  {
    id: 2,
    email: "admin@test.com",
    role: "admin",
  },
  secret,
  { expiresIn: "1h" }
);

beforeAll(async () => {
  const hashedPassword = await bcrypt.hash("TestPassword123", 4);

  const userResult = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, 'driver')
     RETURNING id`,
    ["Temporary Test Driver", testEmail, hashedPassword]
  );

  driverId = userResult.rows[0].id;

  await pool.query(
    `INSERT INTO drivers (user_id, license_number, phone)
     VALUES ($1, $2, $3)`,
    [driverId, testLicense, "9000000000"]
  );

  driverToken = jwt.sign(
    {
      id: driverId,
      email: testEmail,
      role: "driver",
    },
    secret,
    { expiresIn: "1h" }
  );
});

afterAll(async () => {
  // Delete only the temporary test user.
  await pool.query(
    "DELETE FROM users WHERE email = $1",
    [testEmail]
  );
});

describe("Driver API Tests", () => {
  it("should fetch the logged-in driver's profile", async () => {
    const response = await request(app)
      .get("/api/driver/profile")
      .set("Authorization", `Bearer ${driverToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.email).toBe(testEmail);
    expect(response.body.data).toHaveProperty("license_number");
    expect(response.body.data).toHaveProperty("phone");
  });

  it("should update the logged-in driver's profile", async () => {
    const response = await request(app)
      .put("/api/driver/profile")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        name: "Updated Test Driver",
        phone: "9111111111",
        license_number: `${testLicense}-UPDATED`,
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it("should return the updated driver profile", async () => {
    const response = await request(app)
      .get("/api/driver/profile")
      .set("Authorization", `Bearer ${driverToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.name).toBe("Updated Test Driver");
    expect(response.body.data.phone).toBe("9111111111");
    expect(response.body.data.license_number).toBe(
      `${testLicense}-UPDATED`
    );
  });

  it("should reject requests without a token", async () => {
    const response = await request(app)
      .get("/api/driver/profile");

    expect(response.status).toBe(401);
  });

  it("should reject admin access to driver routes", async () => {
    const response = await request(app)
      .get("/api/driver/profile")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(403);
  });

  it("should return 404 when the driver profile does not exist", async () => {
    const missingDriverToken = jwt.sign(
      {
        id: 999999999,
        email: "missing@test.com",
        role: "driver",
      },
      secret,
      { expiresIn: "1h" }
    );

    const response = await request(app)
      .get("/api/driver/profile")
      .set("Authorization", `Bearer ${missingDriverToken}`);

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });
});
