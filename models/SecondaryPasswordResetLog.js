const mongoose = require('mongoose');

const passwordResetLogSchema = new mongoose.Schema({
  email: { type: String, required: true },
  upn: { type: String, required: true },
  resetDate: { type: Date, default: Date.now },
}, {
  collection: 'passwordresetlogs'  // Match the collection name in your DB
});

module.exports = (conn) => conn.model('SecondaryPasswordResetLog', passwordResetLogSchema);
