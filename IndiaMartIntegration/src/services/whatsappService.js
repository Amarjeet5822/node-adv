const axios = require('axios');
const config = require('../config/meta');
const WhatsAppMessage = require('../models/WhatsAppMessage');
const metaAuthService = require('./metaAuthService');

/**
 * Checks if phone number is within 24-hour customer service window
 * @param {string} tenantId 
 * @param {string} recipientPhone 
 * @returns {Promise<boolean>}
 */
async function isWithin24HourWindow(tenantId, recipientPhone) {
  const lastInbound = await WhatsAppMessage.findOne({
    tenantId,
    recipientPhone,
    direction: 'inbound',
  })
    .sort({ createdAt: -1 })
    .exec();

  if (!lastInbound) return false;
  
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return lastInbound.createdAt >= twentyFourHoursAgo;
}

/**
 * Sends free-form or media WhatsApp message via Graph API POST /{phone_number_id}/messages
 */
async function sendMessage({ tenantId, recipientPhone, type = 'text', content }) {
  const { account, accessToken } = await metaAuthService.getDecryptedTokenForTenant(tenantId);

  // Enforce 24-hour session window for non-template messages
  if (type !== 'template') {
    const isSessionOpen = await isWithin24HourWindow(tenantId, recipientPhone);
    if (!isSessionOpen) {
      throw new Error(
        '24_HOUR_WINDOW_EXPIRED: Cannot send free-form message outside 24-hour customer window. Please send an approved template message.'
      );
    }
  }

  // Build payload based on Meta Graph API message spec
  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: recipientPhone,
    type: type,
  };

  if (type === 'text') {
    payload.text = { preview_url: false, body: content.body };
  } else if (type === 'template') {
    payload.template = {
      name: content.templateName,
      language: { code: content.language || 'en_US' },
      components: content.components || [],
    };
  } else if (['image', 'document', 'audio', 'video'].includes(type)) {
    payload[type] = {
      link: content.mediaUrl,
      caption: content.caption || '',
    };
  } else if (type === 'interactive') {
    payload.interactive = content.interactive;
  }

  // Create initial DB record in QUEUED status
  const messageDoc = await WhatsAppMessage.create({
    tenantId,
    wabaId: account.wabaId,
    phoneNumberId: account.phoneNumberId,
    recipientPhone,
    direction: 'outbound',
    type,
    content: payload,
    status: 'queued',
  });

  try {
    const url = `${config.graphBaseUrl}/${config.graphApiVersion}/${account.phoneNumberId}/messages`;
    const response = await axios.post(url, payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });

    const wamId = response.data?.messages?.[0]?.id;
    
    // Update DB record to SENT status
    messageDoc.wamId = wamId;
    messageDoc.status = 'sent';
    messageDoc.sentAt = new Date();
    await messageDoc.save();

    return messageDoc;
  } catch (error) {
    const errData = error.response?.data?.error || {};
    messageDoc.status = 'failed';
    messageDoc.failureReason = {
      code: errData.code || 500,
      message: errData.message || error.message,
      details: errData.error_data?.details || '',
    };
    await messageDoc.save();
    
    console.error('[WhatsAppService] Error sending message via Graph API:', errData);
    throw new Error(errData.message || 'Failed to dispatch WhatsApp message via Graph API');
  }
}

/**
 * Marks incoming WhatsApp message as read
 */
async function markAsRead({ tenantId, wamId }) {
  const { account, accessToken } = await metaAuthService.getDecryptedTokenForTenant(tenantId);
  const url = `${config.graphBaseUrl}/${config.graphApiVersion}/${account.phoneNumberId}/messages`;
  
  await axios.post(
    url,
    {
      messaging_product: 'whatsapp',
      status: 'read',
      message_id: wamId,
    },
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
}

module.exports = {
  isWithin24HourWindow,
  sendMessage,
  markAsRead,
};
