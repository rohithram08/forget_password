/**
 * test-api.js — Sample API test script
 * 
 * Run: node test-api.js
 */

const http = require("http");

const BASE_URL = "http://localhost:4000";

// Sample test data
const SAMPLES = {
  email: "rohithram5468@gmail.com",
  phone: "9043630691",  // 10-digit number without +91
  invalidPhone: "123", // will fail validation
};

// Helper function to make HTTP requests
function makeRequest(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL + path);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        "Content-Type": "application/json",
      },
    };

    const req = http.request(options, (res) => {
      let data = "";

      res.on("data", (chunk) => {
        data += chunk;
      });

      res.on("end", () => {
        try {
          const json = JSON.parse(data);
          resolve({
            status: res.statusCode,
            body: json,
          });
        } catch {
          resolve({
            status: res.statusCode,
            body: data,
          });
        }
      });
    });

    req.on("error", reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

// Test cases
async function runTests() {
  console.log("🧪 Starting API Tests...\n");

  try {
    // ✅ Test 1: Health check
    console.log("📋 Test 1: Health Check (GET /)");
    let res = await makeRequest("GET", "/");
    console.log(`Status: ${res.status}`);
    console.log(`Response:`, res.body, "\n");

    // ✅ Test 2: Request OTP via Email
    console.log("📬 Test 2: Request OTP via Email");
    console.log(`Body:`, { email: SAMPLES.email });
    res = await makeRequest("POST", "/api/auth/forgot-password", {
      email: SAMPLES.email,
    });
    console.log(`Status: ${res.status}`);
    console.log(`Response:`, res.body);
    console.log(
      `⚠️  Check your email (${SAMPLES.email}) for OTP in dev mode, or check console above\n`
    );

    // ✅ Test 3: Request OTP via SMS
    console.log("📱 Test 3: Request OTP via Phone (SMS)");
    console.log(`Body:`, { phone: SAMPLES.phone });
    res = await makeRequest("POST", "/api/auth/forgot-password", {
      phone: SAMPLES.phone,
    });
    console.log(`Status: ${res.status}`);
    console.log(`Response:`, res.body);
    console.log(
      `⚠️  Check SMS on ${SAMPLES.phone} in dev mode, or check console above\n`
    );

    // ✅ Test 4: Request OTP with both email and phone
    console.log("📧📱 Test 4: Request OTP with Email + Phone");
    console.log(`Body:`, { email: SAMPLES.email, phone: SAMPLES.phone });
    res = await makeRequest("POST", "/api/auth/forgot-password", {
      email: SAMPLES.email,
      phone: SAMPLES.phone,
    });
    console.log(`Status: ${res.status}`);
    console.log(`Response:`, res.body, "\n");

    // ❌ Test 5: Missing email & phone (should fail)
    console.log("❌ Test 5: Missing Email & Phone (Expected Error)");
    console.log(`Body:`, {});
    res = await makeRequest("POST", "/api/auth/forgot-password", {});
    console.log(`Status: ${res.status}`);
    console.log(`Response:`, res.body, "\n");

    // ❌ Test 6: Invalid phone number (should fail)
    console.log("❌ Test 6: Invalid Phone Number (Expected Error)");
    console.log(`Body:`, { phone: SAMPLES.invalidPhone });
    res = await makeRequest("POST", "/api/auth/forgot-password", {
      phone: SAMPLES.invalidPhone,
    });
    console.log(`Status: ${res.status}`);
    console.log(`Response:`, res.body, "\n");

    // 📌 Test 7: Verify OTP (Manual - see instructions below)
    console.log("🔐 Test 7: Verify OTP (MANUAL TEST)");
    console.log("Instructions:");
    console.log("1. From Test 2 or 3 above, get the OTP from console/email/SMS");
    console.log('2. Replace "PASTE_OTP_HERE" in the request below');
    console.log('3. Run this curl command in PowerShell:\n');
    console.log(
      `$body = @{email="${SAMPLES.email}"; otp="PASTE_OTP_HERE"} | ConvertTo-Json`
    );
    console.log(
      `Invoke-WebRequest -Uri "http://localhost:4000/api/auth/verify-otp" -Method POST -Body $body -ContentType "application/json"\n`
    );

    // 📌 Test 8: Reset Password (Manual - see instructions below)
    console.log("🔑 Test 8: Reset Password (MANUAL TEST)");
    console.log("Instructions:");
    console.log("1. From Test 7, get the resetToken from response");
    console.log('2. Replace "PASTE_RESET_TOKEN_HERE" in the request below');
    console.log('3. Run this curl command in PowerShell:\n');
    console.log(
      `$body = @{resetToken="PASTE_RESET_TOKEN_HERE"; newPassword="NewPassword123"} | ConvertTo-Json`
    );
    console.log(
      `Invoke-WebRequest -Uri "http://localhost:4000/api/auth/reset-password" -Method POST -Body $body -ContentType "application/json"\n`
    );

    console.log("✅ Automated tests completed!");
  } catch (err) {
    console.error("❌ Test Error:", err.message);
  }
}

runTests();