const express = require('express');
const router = express.Router();

const authController = require('../controllers/whatsappAuthController');
const webhookController = require('../controllers/whatsappWebhookController');
const messageController = require('../controllers/whatsappMessageController');
const templateController = require('../controllers/whatsappTemplateController');
const validation = require('../Validations/whatsappValidation');

// 1. Meta Embedded Signup Auth Endpoints
router.post('/auth/exchange-code', validation.validateEmbeddedSignupAuth, authController.exchangeCode);
router.get('/auth/status', authController.getAccountStatus);
router.post('/auth/disconnect', authController.disconnectAccount);

// 2. Meta Webhook Ingestion & Handshake Endpoints method: get/post -> https://leachy-grumpily-gita.ngrok-free.dev/api/whatsapp/webhook
router.get('/webhook', webhookController.verifyWebhook);
router.post('/webhook', webhookController.handleWebhookPayload);

// 3. WhatsApp Messaging Endpoints
router.post('/messages/send', validation.validateSendMessage, messageController.sendMessage);
router.get('/messages', messageController.listMessages);

// 4. WhatsApp Template Endpoints
router.get('/templates', templateController.getTemplates);
router.post('/templates/sync', templateController.syncTemplates);
router.post('/templates', templateController.createTemplate);

// 5. System Health Check Endpoint
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'whatsapp-meta-cloud-api',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
