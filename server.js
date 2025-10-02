// server.js
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const admin = require("firebase-admin");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const path = require("path");

const { sequelize, DeviceToken, Alert } = require("./src/models");

// 🔐 Load Firebase service account directly
const serviceAccount = require("./firebase-service-account.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// Setup Express app
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Create HTTP + WebSocket server
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// ✅ SOCKET.IO CONFIG
io.on("connection", (socket) => {
  console.log(`🟢 Socket connected: ${socket.id}`);

  // Listen for SOS test messages
  socket.on("sos_test", (data) => {
    console.log("📡 SOS Test received:", data);
    socket.emit("sos_ack", { message: "SOS received by server." });
  });

  socket.on("disconnect", () => {
    console.log(`🔴 Socket disconnected: ${socket.id}`);
  });
});

// ✅ RATE LIMITER (protect /send-alert)
const sendLimiter = rateLimit({
  windowMs: 30 * 1000, // 30 seconds
  max: 3, // max 3 requests per window
  message: { error: "⏳ Too many requests, please wait a bit." },
});

// ✅ Health check endpoint (pang test)
app.get("/api/health", (req, res) => {
  res.send({ status: "ok", uptime: process.uptime() });
});

// ✅ Register or update device token
app.post("/api/register-token", async (req, res) => {
  try {
    const { token, userId, deviceInfo } = req.body;
    if (!token) return res.status(400).send({ error: "❌ No token provided" });

    await DeviceToken.upsert({ token, userId, deviceInfo });
    return res.send({ success: true });
  } catch (err) {
    console.error("❌ Error registering token:", err);
    return res.status(500).send({ error: err.message });
  }
});

// ✅ Admin-protected send-alert endpoint
app.post("/api/send-alert", sendLimiter, async (req, res) => {
  try {
    const {
      sender = "unknown",
      category = "Emergency",
      message = "Help needed",
      lat,
      lng,
    } = req.body;

    // Save alert in DB
    const alert = await Alert.create({ sender, category, message, lat, lng });

    // Emit alert to all web socket clients
    io.emit("new_alert", alert);

    // Get device tokens from DB
    const tokens = (await DeviceToken.findAll())
      .map((t) => t.token)
      .filter(Boolean);

    // Firebase payload
    const payload = {
      notification: {
        title: `🚨 ALERT: ${category}`,
        body: message,
      },
      data: {
        alertId: String(alert.id),
        lat: lat ? String(lat) : "",
        lng: lng ? String(lng) : "",
      },
    };

    if (tokens.length) {
      const fcmResponse = await admin.messaging().sendToDevice(tokens, payload);

      // Cleanup invalid tokens
      const invalidTokens = [];
        fcmResponse.results.forEach((r, idx) => {
          if (r.error) {
            const code = r.error.code;
            if (
              code === "messaging/registration-token-not-registered" ||
              code === "messaging/invalid-registration-token"
           ) {
             invalidTokens.push(tokens[idx]);
            }
         }
       });


      if (invalidTokens.length) {
        await DeviceToken.destroy({ where: { token: invalidTokens } });
        console.log("🗑️ Removed invalid tokens:", invalidTokens);
      }
    } else {
      console.log("⚠️ No tokens registered (maybe add SMS fallback)");
    }

    return res.send({ success: true, alert });
  } catch (err) {
    console.error("❌ Error sending alert:", err);
    return res.status(500).send({ error: err.message });
  }
});

// ✅ Admin can list tokens
app.get("/api/tokens", async (req, res) => {
  const tokens = await DeviceToken.findAll();
  res.send({ tokens });
});

// ✅ Start server
(async () => {
  await sequelize.sync();
  const port = process.env.PORT || 4000;
  server.listen(port, () =>
    console.log(`🚀 Server listening on http://localhost:${port}`)
  );
})();
