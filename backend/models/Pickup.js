const mongoose = require("mongoose");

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
    collectorName: String,
    vehicleNo: String,
    collectedKg: Number,
    status: {
      type: String,
      enum: ["Pending", "On the way", "Completed", "Cancelled"],
      default: "Pending",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Pickup", pickupSchema);
