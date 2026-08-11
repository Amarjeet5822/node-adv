const crypto = require('crypto');
const config = require('../config/meta');
const cryptoHelper = require('../helpers/cryptoHelper');
const RawWebhookEvent = require('../models/RawWebhookEvent');
const whatsappQueueService = require('../services/whatsappQueueService');

/**
 * Meta Webhook Handshake Verification
 * GET /api/whatsapp/webhook
 */
function verifyWebhook(req, res) {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  console.log('[WhatsAppWebhook] Verification request received:', { mode, token, challenge });
  if (mode === 'subscribe' && token === config.webhookVerifyToken) {
    console.log('[WhatsAppWebhook] Verification success challenge acknowledged');
    return res.status(200).send(challenge);
  } else {
    console.warn('[WhatsAppWebhook] Verification failed token mismatch');
    return res.sendStatus(403);
  }
}

/**
 * Sub-50ms Idempotent Webhook Event Ingestion
 * POST /api/whatsapp/webhook
 */
async function handleWebhookPayload(req, res) {
  // 1. Signature Verification (X-Hub-Signature-256)
  const signature = req.headers['x-hub-signature-256'];
  const rawBody = JSON.stringify(req.body);
  
  if (config.appSecret && signature) {
    const isValid = cryptoHelper.verifyWebhookSignature(rawBody, signature);
    if (!isValid) {
      console.warn('[WhatsAppWebhook] Invalid X-Hub-Signature-256 received');
      return res.status(401).json({ status: 'invalid_signature' });
    }
  }

  const payload = req.body;
  const wabaId = payload.entry?.[0]?.id || 'unknown_waba';

  // Compute unique hash / eventId for idempotency
  const eventHash = crypto.createHash('md5').update(rawBody).digest('hex');
  const eventId = `evt_${eventHash}`;

  try {
    // 2. Persist Raw Payload in MongoDB
    const rawDoc = await RawWebhookEvent.findOneAndUpdate(
      { eventId },
      {
        eventId,
        wabaId,
        rawPayload: payload,
        status: 'pending',
      },
      { upsert: true, new: true }
    );

    // 3. Dispatch job to BullMQ queue for async processing
    await whatsappQueueService.enqueueWebhookEvent(eventId, wabaId, payload);

    // 4. Return sub-50ms HTTP 200 OK response to Meta
    return res.status(200).json({ status: 'received' });
  } catch (error) {
    console.error('[WhatsAppWebhook] Ingestion error:', error);
    // Return 200 to prevent Meta from retrying broken endpoint repeatedly
    return res.status(200).json({ status: 'received_with_error' });
  }
}

module.exports = {
  verifyWebhook,
  handleWebhookPayload,
};
