const router = require('express').Router();
const webhookController = require('../controllers/webhookController');

// Route: POST /api/webhook/indiamart
// Purpose: Receive real-time lead updates from IndiaMart
router.post('/indiamart', webhookController.handleIndiaMartWebhook);

module.exports = router;
