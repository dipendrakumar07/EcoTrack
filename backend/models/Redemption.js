const mongoose = require("mongoose");

const redemptionSchema = new mongoose.Schema(
  {
    residentName: { type: String, required: true },
    rewardId: { type: String, required: true },
    rewardTitle: { type: String, required: true },
    pointsCost: { type: Number, required: true },
    voucherCode: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Redemption", redemptionSchema);
