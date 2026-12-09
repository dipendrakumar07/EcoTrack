const mongoose = require("mongoose");

module.exports = mongoose.model(
  "Center",
  new mongoose.Schema({
    name: { type: String, required: true },
    address: String,
    hours: String,
    phone: String,
    accepts: [String],
    capacityUsed: { type: Number, default: 0 },
    lat: Number,
    lng: Number,
  })
);
