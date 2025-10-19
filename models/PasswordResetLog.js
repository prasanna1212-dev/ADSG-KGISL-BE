const mongoose = require('mongoose');

// Schema for password reset logs
const passwordResetLogSchema = new mongoose.Schema({
  email: { type: String, required: true },
  upn: { type: String, required: true },
  resetDate: { type: Date, default: Date.now }, // Store the date and time of password reset
});

// Model for the schema
const PasswordResetLog = mongoose.model('PasswordResetLog', passwordResetLogSchema);

module.exports = PasswordResetLog;
