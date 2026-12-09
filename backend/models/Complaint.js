const mongoose = require("mongoose");

const complaintSchema = new mongoose.Schema(
  {
    issueType: { type: String, required: true },
    zone: { type: String, required: true },
    location: { type: String, required: true },
    severity: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
      default: "Medium",
    },
    description: { type: String, required: true },
    reporterName: { type: String, required: true },
    reporterPhone: String,
    status: {
      type: String,
      enum: ["Open", "In Progress", "Resolved"],
      default: "Open",
    },
    resolutionNote: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Complaint", complaintSchema);
