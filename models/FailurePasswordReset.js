const mongoose = require('mongoose');

// Schema for password reset logs
const passwordResetFailureLogSchema = new mongoose.Schema({
  email: { type: String, required: true },
  upn: { type: String, required: true },
  resetDate: { type: Date, default: Date.now }, // Store the date and time of password reset
  reason:{type:String,require:true},
  userDn:{type:String,require:true},
});

// Model for the schema
const FailurePasswordResetLog = mongoose.model('PasswordResetFailureLog', passwordResetFailureLogSchema);

module.exports = FailurePasswordResetLog;
