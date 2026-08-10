const apiResponse = require('../helpers/apiResponse');
const metaAuthService = require('../services/metaAuthService');
const WhatsAppAccount = require('../models/WhatsAppAccount');

/**
 * Handles Embedded Signup OAuth callback & token registration
 * POST /api/v1/whatsapp/auth/exchange-code
 */
async function exchangeCode(req, res) {
  try {
    const { tenantId, code, wabaId, phoneNumberId } = req.body;
    
    const account = await metaAuthService.onboardEmbeddedAccount({
      tenantId,
      code,
      wabaId,
      phoneNumberId,
    });

    return apiResponse.successResponseWithData(res, 'WhatsApp Account successfully connected via Meta Embedded Signup', {
      tenantId: account.tenantId,
      wabaId: account.wabaId,
      phoneNumberId: account.phoneNumberId,
      displayPhoneNumber: account.displayPhoneNumber,
      status: account.status,
      qualityRating: account.qualityRating,
      isSubscribedToWebhooks: account.isSubscribedToWebhooks,
    });
  } catch (error) {
    console.error('[WhatsAppAuthController] Error exchanging code:', error);
    return apiResponse.ErrorResponse(res, error.message || 'Failed to exchange Meta OAuth code');
  }
}

/**
 * Gets connection status & phone quality rating for a tenant
 * GET /api/v1/whatsapp/auth/status?tenantId=...
 */
async function getAccountStatus(req, res) {
  try {
    const { tenantId } = req.query;
    if (!tenantId) {
      return apiResponse.validationErrorWithData(res, 'tenantId query parameter is required', {});
    }

    const account = await WhatsAppAccount.findOne({ tenantId });
    if (!account) {
      return apiResponse.notFoundResponse(res, 'No WhatsApp Account found for tenant');
    }

    return apiResponse.successResponseWithData(res, 'WhatsApp Account connection status', {
      tenantId: account.tenantId,
      wabaId: account.wabaId,
      phoneNumberId: account.phoneNumberId,
      displayPhoneNumber: account.displayPhoneNumber,
      status: account.status,
      qualityRating: account.qualityRating,
      codeVerificationStatus: account.codeVerificationStatus,
      isSubscribedToWebhooks: account.isSubscribedToWebhooks,
      lastTokenVerifiedAt: account.lastTokenVerifiedAt,
    });
  } catch (error) {
    return apiResponse.ErrorResponse(res, error.message);
  }
}

/**
 * Disconnects WhatsApp Account for a tenant
 * POST /api/v1/whatsapp/auth/disconnect
 */
async function disconnectAccount(req, res) {
  try {
    const { tenantId } = req.body;
    const account = await WhatsAppAccount.findOneAndUpdate(
      { tenantId },
      { status: 'disconnected' },
      { new: true }
    );
    if (!account) {
      return apiResponse.notFoundResponse(res, 'No WhatsApp Account found to disconnect');
    }

    return apiResponse.successResponse(res, 'WhatsApp Account disconnected successfully');
  } catch (error) {
    return apiResponse.ErrorResponse(res, error.message);
  }
}

module.exports = {
  exchangeCode,
  getAccountStatus,
  disconnectAccount,
};
