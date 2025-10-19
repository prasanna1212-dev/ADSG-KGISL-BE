// File: services/logService.js (or any appropriate directory)

const Log = require("../models/Log");

const saveLogEntry = async (logData) => {
  try {
    const newLog = new Log(logData);
    await newLog.save();
    console.log("Log entry saved to MongoDB.");
  } catch (error) {
    console.error("Failed to save log entry to MongoDB:", error);
  }
};

module.exports = { saveLogEntry };