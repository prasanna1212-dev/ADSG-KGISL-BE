const mongoose = require("mongoose");

const faqSchema = new mongoose.Schema({
  questionPatterns: [String],  // multiple variations of queries
  answer: { type: String, required: true }
});

module.exports = mongoose.model("FAQ", faqSchema);
