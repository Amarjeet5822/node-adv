const mongoose = require("mongoose");

const clickToCallLogSchema = new mongoose.Schema(
  {
    // Keeping it flexible to accept any raw data from webhook or APIs
  },
  { strict: false, timestamps: true }
);

module.exports = mongoose.model("ClickToCallLog", clickToCallLogSchema);
