const mongoose = require("mongoose");
module.exports = mongoose.model("Category", new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  tags: [String],
  frequency: String,
  hazardous: { type: Boolean, default: false },
}));
