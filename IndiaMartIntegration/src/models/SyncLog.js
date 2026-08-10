const mongoose = require('mongoose');

/**
 * SyncLog — audit trail for every polling attempt
 * Tells you: when it ran, how many leads fetched, how many saved, any errors.
 */
const syncLogSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['cron', 'manual'],
    required: true,
  },
  status: {
    type: String,
    enum: ['success', 'failed'],
    default: 'success',
  },
  fetched: { type: Number, default: 0 },
  saved: { type: Number, default: 0 },
  skipped: { type: Number, default: 0 },
  error: { type: String, default: null },
  requestStartTime: { type: Date, required: true }, 
  requestEndTime: { type: Date, required: true }
}, {
  timestamps: true
});

module.exports = mongoose.model('SyncLog', syncLogSchema);
