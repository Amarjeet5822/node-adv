const mongoose = require('mongoose');

const WhatsAppAccountSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    wabaId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    phoneNumberId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    displayPhoneNumber: {
      type: String,
      default: '',
    },
    businessId: {
      type: String,
      default: '',
    },
    encryptedAccessToken: {
      type: String,
      required: true,
    },
    tokenIv: {
      type: String,
      required: true,
    },
    tokenAuthTag: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['connected', 'disconnected', 'token_expired', 'restricted'],
      default: 'connected',
    },
    qualityRating: {
      type: String,
      enum: ['UNKNOWN', 'GREEN', 'YELLOW', 'RED'],
      default: 'UNKNOWN',
    },
    codeVerificationStatus: {
      type: String,
      enum: ['VERIFIED', 'UNVERIFIED', 'NOT_REQUESTED'],
      default: 'VERIFIED',
    },
    isSubscribedToWebhooks: {
      type: Boolean,
      default: false,
    },
    lastTokenVerifiedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WhatsAppAccount', WhatsAppAccountSchema);
