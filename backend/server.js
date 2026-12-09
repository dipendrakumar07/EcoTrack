const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();
const store = require("./store");

const app = express();
app.use(cors());
app.use(express.json());

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/ecotrack";
let isConnecting = false;
let lastDbError = "";
let retryTimer = null;

function scheduleReconnect() {
  if (retryTimer || mongoose.connection.readyState === 1) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    connectDB();
  }, 15000);
}

async function connectDB() {
  if (mongoose.connection.readyState === 1 || isConnecting) return;
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  isConnecting = true;
  try {
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 6000,
    });
    lastDbError = "";
    console.log("MongoDB Atlas connected");
    await store.syncOnMongoConnect();
  } catch (err) {
    lastDbError = err.message;
    console.warn("MongoDB unreachable — running seamlessly on local persistent storage (backend/data/db.json).");
    scheduleReconnect();
  } finally {
    isConnecting = false;
  }
}

mongoose.connection.on("disconnected", () => {
  console.warn("MongoDB disconnected — switching to local storage & retrying in background...");
  scheduleReconnect();
});

app.get("/", (req, res) =>
  res.json({
    message: "EcoTrack API running",
    dbConnected: mongoose.connection.readyState === 1,
    storageMode: mongoose.connection.readyState === 1 ? "mongodb" : "local",
    pendingSync: store.getPendingSyncCount(),
    ...(lastDbError ? { atlasNote: lastDbError } : {}),
  })
);

app.use("/api/pickups", require("./routes/pickups"));
app.use("/api/categories", require("./routes/categories"));
app.use("/api/centers", require("./routes/centers"));
app.use("/api/complaints", require("./routes/complaints"));
app.use("/api/rewards", require("./routes/rewards"));
app.use("/api/stats", require("./routes/stats"));

connectDB();

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));
