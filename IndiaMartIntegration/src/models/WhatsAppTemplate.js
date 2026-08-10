const mongoose = require('mongoose');

const WhatsAppTemplateSchema = new mongoose.Schema(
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
    templateId: {
      type: String,
      index: true,
    },
    name: {
      type: String,
      required: true,
    },
    language: {
      type: String,
      required: true,
      default: 'en_US',
    },
    category: {
      type: String,
      enum: ['UTILITY', 'MARKETING', 'AUTHENTICATION'],
      required: true,
    },
    status: {
      type: String,
      enum: ['APPROVED', 'PENDING', 'REJECTED', 'PAUSED', 'DISABLED'],
      default: 'PENDING',
    },
    components: {
      type: Array,
      default: [],
    },
    rejectedReason: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

WhatsAppTemplateSchema.index({ tenantId: 1, name: 1, language: 1 }, { unique: true });

module.exports = mongoose.model('WhatsAppTemplate', WhatsAppTemplateSchema);
