// File: models/Log.js

const mongoose = require("mongoose");

const logSchema = new mongoose.Schema({
  timestamp: {
    type: Date,
    default: Date.now,
  },
  adServer: {
    type: String,
    required: true,
  },
  actionType: {
    type: String,
    enum: ["single_create", "bulk_create"], // Categorize the action
    required: true,
  },
  status: {
    type: String,
    enum: ["success", "failed"], // Overall status of the operation
    required: true,
  },
  initiator: {
    // Optional: if you have user authentication, store who initiated the request
    type: String, 
    default: "System/API",
  },
  totalUsers: {
    type: Number,
    required: function() { return this.actionType === "bulk_create"; } // Only required for bulk operations
  },
  processedUsers: {
    type: Number,
    required: function() { return this.actionType === "bulk_create"; }
  },
  successCount: {
    type: Number,
    default: 0,
  },
  failureCount: {
    type: Number,
    default: 0,
  },
  report: {
    type: mongoose.Schema.Types.Mixed, // Use Mixed to store the detailed report object
    required: true,
  },
  message: {
    type: String,
    required: true,
  },
  createdBy: { // <-- ADDED: The new field
    type: String,
    required: false, // Set to true if you want to make this a mandatory field
  },
});

const Log = mongoose.model("Log", logSchema);

module.exports = Log;