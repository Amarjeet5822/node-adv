require('dotenv').config();

module.exports = {
  graphApiVersion: process.env.META_GRAPH_API_VERSION || 'v20.0',
  graphBaseUrl: process.env.META_GRAPH_BASE_URL || 'https://graph.facebook.com',
  appId: process.env.META_APP_ID || '',
  appSecret: process.env.META_APP_SECRET || '',
  webhookVerifyToken: process.env.META_WEBHOOK_VERIFY_TOKEN || 'default_verify_token',
  encryptionKey: process.env.META_TOKEN_ENCRYPTION_KEY || '12345678901234567890123456789012', // 32 bytes for AES-256
  bspSystemUserToken: process.env.META_BSP_SYSTEM_USER_TOKEN || '',
};
