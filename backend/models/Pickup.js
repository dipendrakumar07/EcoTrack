const mongoose = require("mongoose");

const timelineSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: String,
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const pickupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    zone: { type: String, required: true },
    materials: { type: [String], default: [] },
    quantity: String,
    recurring: { type: String, default: "One-time" },
    date: { type: Date, required: true },
    slot: String,
    notes: String,
    lat: Number,
    lng: Number,
    collectorName: String,
    vehicleNo: String,
    collectedKg: Number,
    timeline: { type: [timelineSchema], default: [] },
    status: {
      type: String,
      enum: ["Pending", "On the way", "Completed", "Cancelled"],
      default: "Pending",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Pickup", pickupSchema);
