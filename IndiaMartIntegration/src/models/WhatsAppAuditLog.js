const mongoose = require('mongoose');

const WhatsAppAuditLogSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      index: true,
    },
    action: {
      type: String,
      required: true,
      index: true,
    },
    performedBy: {
      type: String,
      default: 'system',
    },
    details: {
      type: Object,
      default: {},
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'FAILURE', 'WARNING'],
      default: 'SUCCESS',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WhatsAppAuditLog', WhatsAppAuditLogSchema);
