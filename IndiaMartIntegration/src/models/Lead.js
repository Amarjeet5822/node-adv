const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema(
  {
    name: { type: String },
    subject: { type: String, default: null },
    phone: { type: String },
    email: { type: String },
    company: { type: String },
    message: { type: String },
    source: { type: String, default: null, },
    status: {
      type: String,
      enum: [
        "NEW",
        "CONTACTED",
        "QUALIFIED",
        "LOST",
        "WON"
      ],
      default: "NEW"
    },
    providerId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    address: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    }
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Lead', leadSchema);
