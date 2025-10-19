// models/User.js
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    domainJoinUPN: {type:String , required:true},
    password: {type:String , required:true},
    role: { type: String, default: 'user' },
    email: {type:String , required:true},
    employeeNumber: {type:String , required:true},
    domainToJoin: {type:String , required:true},
    isApproved: { type: Boolean, default: false },
    otp: { type: String }, // OTP for verification
    otpExpiry: { type: Date } // OTP expiration time
});

module.exports = mongoose.model('User', userSchema);
