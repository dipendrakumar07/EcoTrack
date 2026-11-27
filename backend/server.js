const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => res.json({ message: "EcoTrack API running" }));
app.use("/api/pickups", require("./routes/pickups"));
app.use("/api/categories", require("./routes/categories"));
app.use("/api/centers", require("./routes/centers"));
app.use("/api/stats", require("./routes/stats"));

mongoose
  .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/ecotrack")
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB error:", err.message));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));
