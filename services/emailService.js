/**
 * emailService.js — FREE version using Nodemailer + Gmail
 *
 * ✅ Zero cost — uses your existing Gmail account
 * ✅ No domain needed
 * ✅ No SendGrid / no payment
 * ✅ OTPs land in Inbox (not spam) because Gmail trusts Gmail
 *
 * ONE-TIME SETUP (2 minutes):
 * ─────────────────────────────────────────────────────────
 * 1. Go to https://myaccount.google.com/security
 * 2. Enable "2-Step Verification" (required)
 * 3. Search "App Passwords" in the search bar
 * 4. App → Mail | Device → Other → type "Pathalytics"
 * 5. Click Generate → copy the 16-character password
 * 6. Paste it as GMAIL_APP_PASSWORD in your .env
 * ─────────────────────────────────────────────────────────
 *
 * npm install nodemailer
 */

const nodemailer = require("nodemailer");

const APP_NAME = process.env.APP_NAME || "Pathalytics";

// Create reusable transporter (Gmail SMTP)
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,        // your Gmail address
    pass: process.env.GMAIL_APP_PASSWORD, // 16-char App Password (NOT your real password)
  },
});

/**
 * Send a 6-digit OTP email.
 * @param {string} toEmail  - Recipient email address
 * @param {string} otp      - 6-digit OTP
 */
async function sendOTPEmail(toEmail, otp) {
  const subject = `${otp} is your ${APP_NAME} verification code`;

  // Plain-text body (critical for inbox delivery)
  const textBody = `
Your ${APP_NAME} verification code is: ${otp}

This code expires in 10 minutes.
Do not share it with anyone — ${APP_NAME} will never ask for your code.

If you did not request this, ignore this email.

— ${APP_NAME} Team
`.trim();

  // Clean HTML body (no tracking pixels, no images = better inbox rate)
  const htmlBody = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table width="500" cellpadding="0" cellspacing="0"
          style="background:#fff;border-radius:12px;border:1px solid #e8e8e8;overflow:hidden;">

          <!-- Header bar -->
          <tr>
            <td style="background:#0f172a;padding:24px 32px;">
              <span style="color:#fff;font-size:18px;font-weight:700;letter-spacing:-0.3px;">${APP_NAME}</span>
            </td>
          </tr>

          <!-- Main content -->
          <tr>
            <td style="padding:32px 32px 24px;">
              <p style="margin:0 0 6px;font-size:20px;font-weight:700;color:#0f172a;">
                Your verification code
              </p>
              <p style="margin:0 0 28px;font-size:14px;color:#64748b;line-height:1.6;">
                Use the code below to complete your password reset.
                It expires in <strong style="color:#0f172a;">10 minutes</strong>.
              </p>

              <!-- OTP display box -->
              <div style="background:#f8fafc;border:2px dashed #e2e8f0;border-radius:10px;
                          padding:28px;text-align:center;margin-bottom:28px;">
                <p style="margin:0 0 4px;font-size:11px;font-weight:600;
                          letter-spacing:2px;color:#94a3b8;text-transform:uppercase;">
                  One-time password
                </p>
                <p style="margin:0;font-size:42px;font-weight:700;
                          letter-spacing:10px;color:#0f172a;font-family:'Courier New',monospace;">
                  ${otp}
                </p>
              </div>

              <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.6;">
                If you didn't request a password reset, you can safely ignore this email.
                Your account remains secure.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:16px 32px;border-top:1px solid #f1f5f9;">
              <p style="margin:0;font-size:11px;color:#cbd5e1;">
                This is an automated message from ${APP_NAME}. Please do not reply.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`.trim();

  const info = await transporter.sendMail({
    from: `"${APP_NAME} Security" <${process.env.GMAIL_USER}>`,
    to: toEmail,
    subject,
    text: textBody,
    html: htmlBody,
    headers: {
      // Prevents Gmail grouping repeated OTP emails into threads
      "X-Entity-Ref-ID": `${APP_NAME}-otp-${Date.now()}`,
    },
  });

  console.log("✅ OTP email sent:", info.messageId);
  return { provider: "gmail-smtp", messageId: info.messageId };
}

module.exports = { sendOTPEmail };