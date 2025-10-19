const mongoose = require('mongoose');

const passwordResetFailureLogSchema = new mongoose.Schema({
  email: { type: String, required: true },
  upn: { type: String, required: true },
  resetDate: { type: Date, default: Date.now },
  reason: { type: String, required: true },
  userDn: { type: String, required: true },
}, {
  collection: 'passwordresetfailurelogs'  // Match the collection name in your DB
});

module.exports = (conn) => conn.model('SecondaryPasswordResetFailureLog', passwordResetFailureLogSchema);
