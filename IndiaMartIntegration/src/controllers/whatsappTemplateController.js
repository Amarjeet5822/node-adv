const apiResponse = require('../helpers/apiResponse');
const templateService = require('../services/templateService');
const WhatsAppTemplate = require('../models/WhatsAppTemplate');

/**
 * Gets cached templates for a tenant
 * GET /api/v1/whatsapp/templates?tenantId=...
 */
async function getTemplates(req, res) {
  try {
    const { tenantId } = req.query;
    if (!tenantId) {
      return apiResponse.validationErrorWithData(res, 'tenantId query parameter is required', {});
    }

    const templates = await WhatsAppTemplate.find({ tenantId }).sort({ createdAt: -1 });
    return apiResponse.successResponseWithData(res, 'WhatsApp templates retrieved', templates);
  } catch (error) {
    return apiResponse.ErrorResponse(res, error.message);
  }
}

/**
 * Triggers template sync with Meta Graph API
 * POST /api/v1/whatsapp/templates/sync
 */
async function syncTemplates(req, res) {
  try {
    const { tenantId } = req.body;
    if (!tenantId) {
      return apiResponse.validationErrorWithData(res, 'tenantId is required', {});
    }

    const synced = await templateService.syncTemplates(tenantId);
    return apiResponse.successResponseWithData(res, 'Templates synchronized from Meta Graph API', synced);
  } catch (error) {
    return apiResponse.ErrorResponse(res, error.message);
  }
}

/**
 * Submits a new template to Meta
 * POST /api/v1/whatsapp/templates
 */
async function createTemplate(req, res) {
  try {
    const { tenantId, name, category, language, components } = req.body;
    if (!tenantId || !name || !category || !components) {
      return apiResponse.validationErrorWithData(res, 'Missing template creation parameters', {});
    }

    const template = await templateService.createTemplate(tenantId, {
      name,
      category,
      language,
      components,
    });

    return apiResponse.successResponseWithData(res, 'Template submitted to Meta for approval', template);
  } catch (error) {
    return apiResponse.ErrorResponse(res, error.message);
  }
}

module.exports = {
  getTemplates,
  syncTemplates,
  createTemplate,
};
