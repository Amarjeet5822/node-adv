const axios = require('axios');
const config = require('../config/meta');
const cryptoHelper = require('../helpers/cryptoHelper');
const WhatsAppAccount = require('../models/WhatsAppAccount');
const WhatsAppAuditLog = require('../models/WhatsAppAuditLog');

/**
 * Exchanges OAuth authorization code for Access Token.
 * Calls Meta Graph API endpoint GET /oauth/access_token
 * @param {string} code 
 * @returns {Promise<object>} Token payload
 */
async function exchangeCodeForToken(code) {
  try {
    const url = `${config.graphBaseUrl}/${config.graphApiVersion}/oauth/access_token`;
    const response = await axios.get(url, {
      params: {
        client_id: config.appId,
        client_secret: config.appSecret,
        code: code,
      },
    });

    return response.data; // { access_token, token_type, expires_in }
  } catch (error) {
    console.error('[MetaAuthService] Error exchanging code for token:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || 'Meta OAuth code exchange failed');
  }
}

/**
 * Fetches WABA Details & Phone Numbers from Meta Graph API
 * @param {string} wabaId 
 * @param {string} accessToken 
 */
async function getWabaDetails(wabaId, accessToken) {
  try {
    const url = `${config.graphBaseUrl}/${config.graphApiVersion}/${wabaId}`;
    const response = await axios.get(url, {
      params: {
        fields: 'id,name,currency,timezone_id,message_template_namespace,phone_numbers{id,display_phone_number,verified_name,quality_rating,code_verification_status}',
        access_token: accessToken,
      },
    });
    return response.data;
  } catch (error) {
    console.error('[MetaAuthService] Error fetching WABA details:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || 'Failed to fetch WABA details from Meta');
  }
}

/**
 * Programmatically Subscribes WABA to REA Webhooks.
 * Meta Endpoint: POST /{waba_id}/subscribed_apps
 * @param {string} wabaId 
 * @param {string} accessToken 
 */
async function subscribeWabaToApp(wabaId, accessToken) {
  try {
    const url = `${config.graphBaseUrl}/${config.graphApiVersion}/${wabaId}/subscribed_apps`;
    const response = await axios.post(url, {}, {
      params: {
        access_token: accessToken,
      },
    });
    return response.data; // { success: true }
  } catch (error) {
    console.error('[MetaAuthService] Error subscribing WABA to app webhooks:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error?.message || 'Failed to subscribe WABA to webhooks');
  }
}

/**
 * Verifies & inspects access token details via GET /debug_token
 * @param {string} inputToken 
 */
async function debugToken(inputToken) {
  try {
    const url = `${config.graphBaseUrl}/debug_token`;
    const response = await axios.get(url, {
      params: {
        input_token: inputToken,
        access_token: `${config.appId}|${config.appSecret}`,
      },
    });
    return response.data?.data;
  } catch (error) {
    console.error('[MetaAuthService] Debug token error:', error.response?.data || error.message);
    return null;
  }
}

/**
 * Onboards a hotel/tenant WhatsApp Account via Meta Embedded Signup
 */
async function onboardEmbeddedAccount({ tenantId, code, wabaId, phoneNumberId }) {
  // 1. Exchange OAuth code for permanent/long-lived token
  let tokenData;
  if (code) {
    tokenData = await exchangeCodeForToken(code);  // { access_token, token_type, expires_in }
  }
  
  // Use exchanged token or fallback to BSP system user token
  const accessToken = tokenData?.access_token || config.bspSystemUserToken;
  if (!accessToken) {
    throw new Error('No access token available for Embedded Signup onboarding');
  }

  // 2. Fetch WABA details
  const wabaDetails = await getWabaDetails(wabaId, accessToken);
  
  const phoneNumbers = wabaDetails.phone_numbers?.data || [];
  const targetPhone = phoneNumbers.find((p) => p.id === phoneNumberId) || phoneNumbers[0] || {};
  
  // 3. Encrypt token using AES-256-GCM
  const { encryptedData, iv, authTag } = cryptoHelper.encryptToken(accessToken);

  // 4. Auto-subscribe WABA to webhooks
  let isSubscribed = false;
  try {
    const subRes = await subscribeWabaToApp(wabaId, accessToken);
    isSubscribed = subRes?.success || false;
  } catch (e) {
    console.warn('[MetaAuthService] Auto-subscription warning:', e.message);
  }

  // 5. Upsert WhatsAppAccount in MongoDB
  const account = await WhatsAppAccount.findOneAndUpdate(
    { tenantId },
    {
      tenantId,
      wabaId,
      phoneNumberId: targetPhone.id || phoneNumberId,
      displayPhoneNumber: targetPhone.display_phone_number || '',
      encryptedAccessToken: encryptedData,
      tokenIv: iv,
      tokenAuthTag: authTag,
      status: 'connected',
      qualityRating: targetPhone.quality_rating || 'UNKNOWN',
      codeVerificationStatus: targetPhone.code_verification_status || 'VERIFIED',
      isSubscribedToWebhooks: isSubscribed,
      lastTokenVerifiedAt: new Date(),
    },
    { upsert: true, new: true }
  );

  // Log Audit
  await WhatsAppAuditLog.create({
    tenantId,
    action: 'EMBEDDED_SIGNUP_CONNECTED',
    status: 'SUCCESS',
    details: { wabaId, phoneNumberId: account.phoneNumberId, isSubscribed },
  });

  return account;
}

/**
 * Gets decrypted access token for tenant
 */
async function getDecryptedTokenForTenant(tenantId) {
  const account = await WhatsAppAccount.findOne({ tenantId, status: 'connected' });
  if (!account) {
    throw new Error(`Active WhatsApp Account not found for tenantId ${tenantId}`);
  }

  const token = cryptoHelper.decryptToken(
    account.encryptedAccessToken,
    account.tokenIv,
    account.tokenAuthTag
  );

  return { account, accessToken: token };
}

module.exports = {
  exchangeCodeForToken,
  getWabaDetails,
  subscribeWabaToApp,
  debugToken,
  onboardEmbeddedAccount,
  getDecryptedTokenForTenant,
};
