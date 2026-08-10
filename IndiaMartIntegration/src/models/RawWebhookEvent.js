const mongoose = require('mongoose');

const RawWebhookEventSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    wabaId: {
      type: String,
      index: true,
    },
    phoneNumberId: {
      type: String,
      index: true,
    },
    rawPayload: {
      type: Object,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'processed', 'failed', 'duplicate'],
      default: 'pending',
    },
    failureReason: {
      type: String,
      default: '',
    },
    processedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('RawWebhookEvent', RawWebhookEventSchema);
