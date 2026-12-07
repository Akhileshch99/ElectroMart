import nodemailer from "nodemailer";

export async function sendPasswordResetEmail(email, url) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, EMAIL_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD) {
    throw new Error("Email service is not configured");
  }
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD }
  });
  await transporter.sendMail({
    from: EMAIL_FROM,
    to: email,
    subject: "Reset your ElectroMart password",
    text: `Use this link within 30 minutes to reset your password: ${url}`
  });
}
