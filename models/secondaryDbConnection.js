

const mongoose = require('mongoose');


const secondaryDb = mongoose.createConnection(
    "mongodb://172.16.32.125:27017/ad-passwordReset-portal",
    {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    }
  );
  
  secondaryDb.on("connected", () => {
    console.log("✅ Connected to Secondary MongoDB at 172.16.32.100");
  });
  
  secondaryDb.on("error", (err) => {
    console.error("❌ Error connecting to Secondary MongoDB:", err);
  });


  module.exports = secondaryDb;
