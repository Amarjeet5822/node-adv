const apiResponse = require('../helpers/apiResponse');
const whatsappService = require('../services/whatsappService');
const whatsappProviderRouter = require('../services/whatsappProviderRouter');
const WhatsAppMessage = require('../models/WhatsAppMessage');

/**
 * Sends text/media/template message
 * POST /api/v1/whatsapp/messages/send
 */
async function sendMessage(req, res) {
  try {
    const { tenantId, recipientPhone, type, content, whatsappProvider } = req.body;

    const result = await whatsappProviderRouter.sendMessage(
      { tenantId, whatsappProvider },
      { recipientPhone, type, content }
    );

    return apiResponse.successResponseWithData(res, 'WhatsApp message dispatched successfully', result);
  } catch (error) {
    console.error('[WhatsAppMessageController] Send error:', error);
    return apiResponse.ErrorResponse(res, error.message || 'Failed to dispatch message');
  }
}

/**
 * Lists messages history for a tenant
 * GET /api/v1/whatsapp/messages?tenantId=...
 */
async function listMessages(req, res) {
  try {
    const { tenantId, recipientPhone, limit = 50, page = 1 } = req.query;
    if (!tenantId) {
      return apiResponse.validationErrorWithData(res, 'tenantId query parameter is required', {});
    }

    const query = { tenantId };
    if (recipientPhone) query.recipientPhone = recipientPhone;

    const messages = await WhatsAppMessage.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .exec();

    const total = await WhatsAppMessage.countDocuments(query);

    return apiResponse.successResponseWithData(res, 'Messages history retrieved', {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      messages,
    });
  } catch (error) {
    return apiResponse.ErrorResponse(res, error.message);
  }
}

module.exports = {
  sendMessage,
  listMessages,
};
