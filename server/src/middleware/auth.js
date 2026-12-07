import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function protect(req, res, next) {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ message: "Please sign in to continue" });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user || user.isBlocked) return res.status(401).json({ message: "Account is unavailable" });
    req.user = user;
    next();
  } catch (error) {
    next(error.name === "TokenExpiredError" || error.name === "JsonWebTokenError"
      ? Object.assign(new Error("Session expired. Please sign in again"), { status: 401 })
      : error);
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ message: "Administrator access required" });
  next();
}
