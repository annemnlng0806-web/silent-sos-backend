const express = require("express");
const { Sequelize, DataTypes } = require("sequelize");
const path = require("path");

// Setup Express
const app = express();
app.use(express.json());

// Database (SQLite)
const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: path.join(__dirname, "../../database.sqlite"),
});

// Models
const DeviceToken = sequelize.define("DeviceToken", {
  token: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  userId: {
    type: DataTypes.STRING,
  },
  deviceInfo: {
    type: DataTypes.STRING,
  },
});

const Alert = sequelize.define("Alert", {
  sender: {
    type: DataTypes.STRING,
    defaultValue: "unknown",
  },
  category: {
    type: DataTypes.STRING,
    defaultValue: "Emergency",
  },
  message: {
    type: DataTypes.TEXT,
    defaultValue: "Help needed",
  },
  lat: {
    type: DataTypes.STRING,
  },
  lng: {
    type: DataTypes.STRING,
  },
});

// Sync DB
sequelize.sync().then(() => {
  console.log("✅ Database synced");
});

// Simple routes
app.get("/", (req, res) => {
  res.send("🚨 SilentSOS Backend is running!");
});

// Save device token
app.post("/device-token", async (req, res) => {
  try {
    const { token, userId, deviceInfo } = req.body;
    const device = await DeviceToken.create({ token, userId, deviceInfo });
    res.json(device);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Send alert
app.post("/alert", async (req, res) => {
  try {
    const { sender, category, message, lat, lng } = req.body;
    const alert = await Alert.create({ sender, category, message, lat, lng });
    res.json(alert);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get alerts
app.get("/alerts", async (req, res) => {
  const alerts = await Alert.findAll();
  res.json(alerts);
});

// Run server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
