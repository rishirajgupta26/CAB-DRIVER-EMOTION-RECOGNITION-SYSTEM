
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { pool } from "./database.js";

dotenv.config();

async function createAdmin() {
  const name = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error("Admin credentials missing in .env");
  }

  if (password.length < 12) {
    throw new Error("Admin password must be at least 12 characters");
  }

  const existing = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [email]
  );

  if (existing.rows.length > 0) {
    console.log("Admin account already exists.");
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)`,
    [name, email, hashedPassword, "admin"]
  );

  console.log("Admin account created successfully!");
}

createAdmin()
  .catch((error) => {
    console.error("Admin creation failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
