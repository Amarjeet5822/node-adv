const apiResponse = require('../helpers/apiResponse');

function validateEmbeddedSignupAuth(req, res, next) {
  const { tenantId, wabaId, phoneNumberId } = req.body;
  if (!tenantId || !wabaId || !phoneNumberId) {
    return apiResponse.validationErrorWithData(res, 'Missing required fields: tenantId, wabaId, and phoneNumberId are mandatory', {});
  }
  next();
}

function validateSendMessage(req, res, next) {
  const { tenantId, recipientPhone, type, content } = req.body;
  if (!tenantId || !recipientPhone || !content) {
    return apiResponse.validationErrorWithData(res, 'Missing required fields: tenantId, recipientPhone, and content are required', {});
  }
  if (type && !['text', 'template', 'image', 'document', 'audio', 'video', 'interactive'].includes(type)) {
    return apiResponse.validationErrorWithData(res, 'Invalid message type specified', {});
  }
  next();
}

module.exports = {
  validateEmbeddedSignupAuth,
  validateSendMessage,
};
