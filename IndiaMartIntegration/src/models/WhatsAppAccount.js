const mongoose = require('mongoose');

const WhatsAppAccountSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    wabaId: {
      type: String,
      required: true,
      unique: true,
    },
    phoneNumberId: {
      type: String,
      required: true,
      unique: true,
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
// Tenant → WhatsApp account lookup
WhatsAppAccountSchema.index(
  { tenantId: 1, status: 1 }
);

// Tenant → WABA lookup
WhatsAppAccountSchema.index(
  { tenantId: 1, wabaId: 1 },
  { unique: true }
);

// Tenant → Phone Number lookup
WhatsAppAccountSchema.index(
  { tenantId: 1, phoneNumberId: 1 },
  { unique: true }
);

// Find accounts that need token verification
WhatsAppAccountSchema.index(
  { status: 1, lastTokenVerifiedAt: 1 }
);

// Find accounts by webhook subscription status
WhatsAppAccountSchema.index(
  { isSubscribedToWebhooks: 1, status: 1 }
);
module.exports = mongoose.model('WhatsAppAccount', WhatsAppAccountSchema);
