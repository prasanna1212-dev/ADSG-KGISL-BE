const mongoose = require('mongoose');

const dailySchema = new mongoose.Schema({
    time: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true
    },
    cc: {
      type: [String],
      default: []
    },
    bcc: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      default: "in_active" // Optional: default value
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }, { _id: false });
  
  const weeklySchema = new mongoose.Schema({
    time: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true
    },
    cc: {
      type: [String],
      default: []
    },
    bcc: {
      type: [String],
      default: []
    },
    weekday: {
      type: String,
      required: true // e.g., "Monday"
    },
    status: {
      type: String,
      default: "in_active"
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }, { _id: false });
  
  const monthlySchema = new mongoose.Schema({
    time: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true
    },
    cc: {
      type: [String],
      default: []
    },
    bcc: {
      type: [String],
      default: []
    },
    day: {
      type: Number,
      required: true // e.g., 1–31
    },
    status: {
      type: String,
      default: "in_active"
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }, { _id: false });
  

const reportMailSchedulesSchema = new mongoose.Schema({
  daily: [dailySchema],
  weekly: [weeklySchema],
  monthly: [monthlySchema]
}, {
  timestamps: true
});

const ReportMailSchedules = mongoose.model('reportMailSchedules', reportMailSchedulesSchema);

module.exports = ReportMailSchedules;


