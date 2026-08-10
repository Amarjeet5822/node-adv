const mongoose = require('mongoose');

const WhatsAppMessageSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    wabaId: {
      type: String,
      required: true,
      index: true,
    },
    phoneNumberId: {
      type: String,
      required: true,
      index: true,
    },
    wamId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    recipientPhone: {
      type: String,
      required: true,
      index: true,
    },
    senderPhone: {
      type: String,
    },
    direction: {
      type: String,
      enum: ['inbound', 'outbound'],
      required: true,
    },
    type: {
      type: String,
      enum: ['text', 'template', 'image', 'document', 'audio', 'video', 'interactive', 'location', 'unknown'],
      default: 'text',
    },
    content: {
      type: Object,
      required: true,
    },
    status: {
      type: String,
      enum: ['queued', 'sent', 'delivered', 'read', 'failed'],
      default: 'queued',
      index: true,
    },
    failureReason: {
      code: Number,
      message: String,
      details: String,
    },
    sentAt: Date,
    deliveredAt: Date,
    readAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('WhatsAppMessage', WhatsAppMessageSchema);
