
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const projectRoutes = require("./routes/projects");
const analyzeRoutes = require("./routes/analyze");
const reportRoutes = require("./routes/reports");
require("dotenv").config();

const app = express();

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  })
);

app.use(express.json({ limit: "5mb" }));
app.use("/api/projects", projectRoutes);
app.use("/api/analyze", analyzeRoutes);
app.use("/api/reports", reportRoutes);

// Welcome route
app.get("/", (req, res) => {
  res.send("Welcome to RepoLens Backend!");
});

// Health check route
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "RepoLens backend is running successfully!",
    database: mongoose.connection.readyState === 1
      ? "Connected"
      : "Disconnected",
  });
});

// Connect to MongoDB and start the server
async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully!");

    // Create projects collection if it doesn't exist
    const collections = await mongoose.connection.db
      .listCollections({ name: "projects" })
      .toArray();

    if (collections.length === 0) {
      await mongoose.connection.db.createCollection("projects");
      console.log("Projects collection created!");
    }

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`RepoLens server running on http://localhost:${PORT}`);
    });

  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
}

startServer();
