require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const authRoutes = require("./src/routes/authRoutes");
const scrapeRoutes = require("./src/routes/scrapeRoutes");

const app = express();

const defaultOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  "https://webscrapper-mernapp.onrender.com",
  "https://webscrapper-mern3.onrender.com"
];

const envOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(",")
      .map((origin) => origin.trim().replace(/\/+$/, ""))
      .filter(Boolean)
  : [];

const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no Origin header (e.g. curl, Postman, health checks)
      if (!origin) return callback(null, true);

      const normalizedOrigin = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);

app.use(express.json({ limit: "1mb" }));

// Home route
app.get("/", (_req, res) => {
  res.json({ message: "Web Scraper API is running" });
});

// Health check route
app.get("/api/health", (_req, res) => {
  const connected = mongoose.connection.readyState === 1;

  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "degraded",
    database: connected ? "connected" : "disconnected",
    dbName: mongoose.connection.name || null
  });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/scrape", scrapeRoutes);

// Error handling
app.use((err, _req, res, _next) => {
  console.error("Application error:", err);

  res.status(err.status || 500).json({
    message: err.message || "Internal server error"
  });
});

const PORT = process.env.PORT || 5000;

// Start server
async function start() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from backend/.env");
  }

  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from backend/.env");
  }

  console.log("Connecting to MongoDB Atlas...");

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000
  });

  console.log(
    `MongoDB Connected Successfully! Database: ${mongoose.connection.name}`
  );

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

// Detailed startup error
start().catch((error) => {
  console.error("\n========== STARTUP FAILED ==========");
  console.error("Error:", error.message);

  if (error.reason && error.reason.servers) {
    console.error("\nIndividual MongoDB server errors:");

    for (const [address, server] of error.reason.servers) {
      console.error("\nServer:", address);
      console.error("Status:", server.type);
      console.error(
        "Reason:",
        server.error?.message || "No detailed error available"
      );
    }
  }

  console.error("\nFull error details:");
  console.error(error.stack);

  console.error("====================================");

  process.exit(1);
});