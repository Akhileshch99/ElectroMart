import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import User from "../models/User.js";
import { setAuthCookie } from "../utils/tokens.js";
import { sendPasswordResetEmail } from "../services/email.js";
import { isValidEmail } from "../utils/validation.js";

const publicUser = (user) => ({
  id: user.id, name: user.name, email: user.email, role: user.role,
  avatar: user.avatar, phone: user.phone, address: user.address
});

export async function register(req, res) {
  const { name, email, password } = req.body;
  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100 ||
      !isValidEmail(email) || typeof password !== "string" || password.length < 8 || password.length > 128) {
    return res.status(400).json({ message: "Enter a name, valid email, and password with at least 8 characters" });
  }
  if (await User.exists({ email: email.toLowerCase() })) {
    return res.status(409).json({ message: "An account with this email already exists" });
  }
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 12) });
  setAuthCookie(res, user.id);
  res.status(201).json({ user: publicUser(user) });
}

export async function login(req, res) {
  if (!isValidEmail(req.body.email) || typeof req.body.password !== "string") {
    return res.status(400).json({ message: "Enter a valid email and password" });
  }
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select("+password");
  if (!user || !(await bcrypt.compare(req.body.password || "", user.password))) {
    return res.status(401).json({ message: "Email or password is incorrect" });
  }
  if (user.isBlocked) return res.status(403).json({ message: "This account has been blocked" });
  setAuthCookie(res, user.id);
  res.json({ user: publicUser(user) });
}

export function logout(req, res) {
  res.clearCookie("token", {
    httpOnly: true, secure: process.env.COOKIE_SECURE === "true",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
  });
  res.json({ message: "Signed out" });
}

export async function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

export async function updateProfile(req, res) {
  const allowed = ["name", "phone", "address", "avatar"];
  if (req.body.name !== undefined && (typeof req.body.name !== "string" || req.body.name.trim().length < 2 || req.body.name.trim().length > 100)) {
    return res.status(400).json({ message: "Name must be between 2 and 100 characters" });
  }
  if (req.body.phone !== undefined && (typeof req.body.phone !== "string" || req.body.phone.length > 30)) {
    return res.status(400).json({ message: "Enter a valid phone number" });
  }
  for (const key of allowed) if (req.body[key] !== undefined) req.user[key] = req.body[key];
  await req.user.save();
  res.json({ user: publicUser(req.user) });
}

export async function changePassword(req, res) {
  if (typeof req.body.currentPassword !== "string" || typeof req.body.password !== "string" ||
      req.body.password.length < 8 || req.body.password.length > 128) {
    return res.status(400).json({ message: "Enter your current password and a new password of 8 to 128 characters" });
  }
  const user = await User.findById(req.user.id).select("+password");
  if (!(await bcrypt.compare(req.body.currentPassword || "", user.password))) {
    return res.status(400).json({ message: "Current password is incorrect" });
  }
  if ((req.body.password || "").length < 8) return res.status(400).json({ message: "Password must be at least 8 characters" });
  user.password = await bcrypt.hash(req.body.password, 12);
  await user.save();
  setAuthCookie(res, user.id);
  res.json({ message: "Password updated" });
}

export async function forgotPassword(req, res) {
  if (!isValidEmail(req.body.email)) return res.status(400).json({ message: "Enter a valid email address" });
  const user = await User.findOne({ email: req.body.email.toLowerCase() });
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    user.resetPasswordToken = crypto.createHash("sha256").update(token).digest("hex");
    user.resetPasswordExpires = Date.now() + 30 * 60 * 1000;
    await user.save();
    const base = process.env.CLIENT_URL || "http://localhost:5173";
    await sendPasswordResetEmail(user.email, `${base}/reset-password/${token}`);
  }
  res.json({ message: "If an account exists for that email, a reset link has been sent" });
}

export async function resetPassword(req, res) {
  if (!/^[a-f0-9]{64}$/i.test(req.params.token) || typeof req.body.password !== "string" ||
      req.body.password.length < 8 || req.body.password.length > 128) {
    return res.status(400).json({ message: "Reset link or password is invalid" });
  }
  const hashed = crypto.createHash("sha256").update(req.params.token).digest("hex");
  const user = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpires: { $gt: Date.now() }
  }).select("+password +resetPasswordToken +resetPasswordExpires");
  if (!user) return res.status(400).json({ message: "Reset link is invalid or expired" });
  if ((req.body.password || "").length < 8) return res.status(400).json({ message: "Password must be at least 8 characters" });
  user.password = await bcrypt.hash(req.body.password, 12);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
  res.json({ message: "Password reset successfully" });
}
