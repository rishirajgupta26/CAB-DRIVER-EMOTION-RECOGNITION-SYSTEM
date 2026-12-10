import dotenv from "dotenv";

dotenv.config({
  path: ".env.test",
  override: true,
});

if (process.env.DB_NAME !== "cab_driver_monitoring") {
  throw new Error(
    "Safety check failed: Expected cab_driver_monitoring database"
  );
}

console.log("Vitest configured to use cab_driver_monitoring!");