/**
 * smsService.js — FREE version using Fast2SMS
 *
 * ✅ Free credits on signup (~₹50 worth = ~100 SMS)
 * ✅ Works with Indian numbers (+91)
 * ✅ No Twilio, no payment required to start
 * ✅ DLT not required for OTP route (Quick SMS)
 *
 * ONE-TIME SETUP (3 minutes):
 * ─────────────────────────────────────────────────────────
 * 1. Go to https://www.fast2sms.com
 * 2. Sign up with your mobile number
 * 3. Verify your account
 * 4. Go to Dev API → API Key → copy it
 * 5. Paste it as FAST2SMS_API_KEY in your .env
 * ─────────────────────────────────────────────────────────
 *
 * npm install axios
 */

const axios = require("axios");

const APP_NAME = process.env.APP_NAME || "Pathalytics";

/**
 * Send a 6-digit OTP via SMS (Indian numbers only).
 * @param {string} phone  - 10-digit Indian number (without +91)
 * @param {string} otp    - 6-digit OTP
 */
async function sendOTPSms(phone, otp) {
  // Strip country code if user sends +91XXXXXXXXXX
  const cleaned = phone.replace(/^\+91/, "").replace(/\D/g, "");

  if (cleaned.length !== 10) {
    throw new Error("Phone number must be 10 digits (Indian number).");
  }

  const message = `${otp} is your ${APP_NAME} OTP. Valid for 10 minutes. Do not share this code with anyone.`;

  const response = await axios.get("https://www.fast2sms.com/dev/bulkV2", {
    params: {
      authorization: process.env.FAST2SMS_API_KEY,
      variables_values: otp,
      route: "otp",          // OTP route = higher deliverability
      numbers: cleaned,
    },
    headers: {
      "cache-control": "no-cache",
    },
  });

  if (!response.data.return) {
    throw new Error(`Fast2SMS error: ${JSON.stringify(response.data)}`);
  }

  console.log("✅ OTP SMS sent:", response.data);
  return { provider: "fast2sms", requestId: response.data.request_id };
}

/**
 * Alternative: Send via custom message (if OTP route not working)
 */
async function sendOTPSmsCustom(phone, otp) {
  const cleaned = phone.replace(/^\+91/, "").replace(/\D/g, "");
  const message = `${otp} is your ${APP_NAME} verification code. Valid 10 minutes. -${APP_NAME}`;

  const response = await axios.post(
    "https://www.fast2sms.com/dev/bulkV2",
    {
      route: "q",   // Quick route
      message,
      language: "english",
      flash: 0,
      numbers: cleaned,
    },
    {
      headers: {
        authorization: process.env.FAST2SMS_API_KEY,
        "Content-Type": "application/json",
      },
    }
  );

  return { provider: "fast2sms-quick", data: response.data };
}

module.exports = { sendOTPSms, sendOTPSmsCustom };