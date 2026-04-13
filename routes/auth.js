/**
 * routes/auth.js
 *
 * Forgot Password flow:
 *   POST /api/auth/forgot-password  → generate & send OTP
 *   POST /api/auth/verify-otp       → validate OTP
 *   POST /api/auth/reset-password   → save new password
 */

const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const { sendOTPEmail } = require("../services/emailService");
const { sendOTPSms } = require("../services/smsService");

// ── In-memory OTP store (swap for Redis in production) ──────────────────────
const otpStore = new Map();

// Generate secure 6-digit OTP
function generateOTP() {
  return crypto.randomInt(100000, 999999).toString();
}

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/forgot-password
// Body: { email?, phone? }
// ─────────────────────────────────────────────────────────────────────────────
router.post("/forgot-password", async (req, res) => {
  try {
    const { email, phone } = req.body;

    if (!email && !phone) {
      return res.status(400).json({ message: "Email or phone number is required." });
    }

    // TODO: Verify user exists in DB before sending OTP
    // const user = await User.findOne({ $or: [{ email }, { phone }] });
    // if (!user) return res.status(404).json({ message: "No account found." });

    const otp = generateOTP();
    const key = email || phone;

    // Save OTP
    otpStore.set(key, {
      otp,
      expiresAt: Date.now() + OTP_TTL_MS,
      attempts: 0,
      createdAt: Date.now(),
    });

    const results = {};

    if (email) {
      try {
        results.email = await sendOTPEmail(email, otp);
      } catch (emailErr) {
        console.error("Email send failed:", emailErr.message);
        // Don't expose provider errors to client
        return res.status(500).json({
          message: "Failed to send email. Check your GMAIL_USER and GMAIL_APP_PASSWORD.",
          debug: process.env.NODE_ENV === "development" ? emailErr.message : undefined,
        });
      }
    }

    if (phone) {
      try {
        results.sms = await sendOTPSms(phone, otp);
      } catch (smsErr) {
        console.error("SMS send failed:", smsErr.message);
        return res.status(500).json({
          message: "Failed to send SMS. Check your FAST2SMS_API_KEY.",
          debug: process.env.NODE_ENV === "development" ? smsErr.message : undefined,
        });
      }
    }

    // Log OTP in dev mode (REMOVE in production)
    if (process.env.NODE_ENV === "development") {
      console.log(`\n🔐 OTP for ${key}: ${otp}\n`);
    }

    return res.status(200).json({
      success: true,
      message: "OTP sent successfully.",
      maskedEmail: email ? maskEmail(email) : null,
      maskedPhone: phone ? maskPhone(phone) : null,
    });
  } catch (err) {
    console.error("forgot-password error:", err);
    return res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/verify-otp
// Body: { email|phone, otp }
// ─────────────────────────────────────────────────────────────────────────────
router.post("/verify-otp", (req, res) => {
  const { email, phone, otp } = req.body;
  const key = email || phone;

  if (!key || !otp) {
    return res.status(400).json({ message: "Contact and OTP are required." });
  }

  const record = otpStore.get(key);

  if (!record) {
    return res.status(400).json({ message: "OTP not found. Please request a new one." });
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(key);
    return res.status(410).json({ message: "OTP expired. Please request a new one." });
  }

  // Brute-force protection
  record.attempts += 1;
  if (record.attempts > 5) {
    otpStore.delete(key);
    return res.status(429).json({ message: "Too many attempts. Request a new OTP." });
  }

  if (record.otp !== otp) {
    return res.status(400).json({
      message: "Incorrect OTP.",
      attemptsLeft: Math.max(0, 5 - record.attempts),
    });
  }

  // ✅ Verified — issue reset token
  otpStore.delete(key);
  const resetToken = crypto.randomBytes(32).toString("hex");
  otpStore.set(`reset:${resetToken}`, {
    key,
    expiresAt: Date.now() + 5 * 60 * 1000, // 5 min to reset password
  });

  return res.status(200).json({ success: true, resetToken });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/reset-password
// Body: { resetToken, newPassword }
// ─────────────────────────────────────────────────────────────────────────────
router.post("/reset-password", async (req, res) => {
  const { resetToken, newPassword } = req.body;

  if (!resetToken || !newPassword) {
    return res.status(400).json({ message: "Token and new password are required." });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters." });
  }

  const record = otpStore.get(`reset:${resetToken}`);
  if (!record || Date.now() > record.expiresAt) {
    otpStore.delete(`reset:${resetToken}`);
    return res.status(400).json({ message: "Reset link expired. Please start over." });
  }

  // TODO: Hash and save to DB
  // const bcrypt = require("bcryptjs");
  // const hashed = await bcrypt.hash(newPassword, 12);
  // await User.findOneAndUpdate({ email: record.key }, { password: hashed });

  otpStore.delete(`reset:${resetToken}`);

  return res.status(200).json({ success: true, message: "Password reset successfully." });
});

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function maskEmail(email) {
  const [user, domain] = email.split("@");
  return user.slice(0, 2) + "***@" + domain;
}

function maskPhone(phone) {
  const c = phone.replace(/\D/g, "");
  return c.slice(0, 3) + "***" + c.slice(-3);
}

module.exports = router;