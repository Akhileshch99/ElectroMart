import "dotenv/config";
import { randomBytes } from "node:crypto";
import app from "./app.js";
import { connectDatabase } from "./config/db.js";

const port = Number(process.env.PORT || 5000);

try {
  process.env.NODE_ENV ||= "development";
  if (!process.env.JWT_SECRET && process.env.NODE_ENV !== "production") {
    process.env.JWT_SECRET = randomBytes(32).toString("hex");
    console.warn("JWT_SECRET is unset; using a temporary development secret for this run");
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("Set JWT_SECRET to at least 32 characters");
  }
  if (process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "true") {
    throw new Error("COOKIE_SECURE=true is required in production");
  }
  await connectDatabase();
  const server = app.listen(port, () => console.log(`ElectroMart API listening on port ${port}`));
  const shutdown = () => server.close(() => process.exit(0));
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
} catch (error) {
  console.error("API startup failed:", error.message);
  process.exit(1);
}
