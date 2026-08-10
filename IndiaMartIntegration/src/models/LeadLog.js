const mongoose = require('mongoose');

const leadLogSchema = new mongoose.Schema(
  {
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      required: true,
      index: true,
    },
    providerName: {
      type: String,
      required: true,
      default: 'IndiaMart',
      index: true
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('LeadLog', leadLogSchema);
