/**
 * server.js — Pathalytics OTP Server
 *
 * Install dependencies:
 *   npm install express nodemailer axios dotenv cors
 *
 * Run:
 *   node server.js
 *   or: nodemon server.js
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");

const app = express();

app.use(cors());
app.use(express.json());

// Health check
app.get("/", (req, res) => {
  res.json({ status: "Pathalytics OTP Server running ✅" });
});

// Auth routes
app.use("/api/auth", authRoutes);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`\n🚀 Server running at http://localhost:${PORT}`);
  console.log(`📧 Gmail user: ${process.env.GMAIL_USER}`);
  console.log(`📱 Fast2SMS: ${process.env.FAST2SMS_API_KEY ? "configured ✅" : "missing ❌"}\n`);
});