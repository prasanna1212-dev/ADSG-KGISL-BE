const mongoose = require('mongoose');

const OtpSchema = new mongoose.Schema({
    email: { type: String, required: true},
    username:{type: String, required: true},
    otp: { type: String, required: true },
    otpExpiry: { type: Date, required: true },
  });
   
  const Otp = mongoose.model("otp",OtpSchema)

  module.exports = Otp;