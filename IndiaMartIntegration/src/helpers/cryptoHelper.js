const crypto = require('crypto');
const config = require('../config/meta');

const ALGORITHM = 'aes-256-gcm';

/**
 * Encrypts a plain text token using AES-256-GCM.
 * @param {string} text - Plain text token
 * @returns {object} { encryptedData, iv, authTag }
 */
function encryptToken(text) {
  if (!text) return { encryptedData: '', iv: '', authTag: '' };
  
  // Ensure key length is exactly 32 bytes
  const key = Buffer.from(config.encryptionKey.padEnd(32, '0').slice(0, 32));
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  
  return {
    encryptedData: encrypted,
    iv: iv.toString('hex'),
    authTag: authTag,
  };
}

/**
 * Decrypts an encrypted token using AES-256-GCM.
 * @param {string} encryptedData - Encrypted hex string
 * @param {string} ivHex - IV hex string
 * @param {string} authTagHex - Auth Tag hex string
 * @returns {string} Decrypted plain text
 */
function decryptToken(encryptedData, ivHex, authTagHex) {
  if (!encryptedData || !ivHex || !authTagHex) return '';
  
  const key = Buffer.from(config.encryptionKey.padEnd(32, '0').slice(0, 32));
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

/**
 * Validates Meta Webhook HMAC SHA-256 Signature (X-Hub-Signature-256).
 * @param {string|Buffer} rawBody - Raw HTTP body
 * @param {string} signatureHeader - Header value 'sha256=...'
 * @returns {boolean}
 */
function verifyWebhookSignature(rawBody, signatureHeader) {
  if (!signatureHeader || !config.appSecret) return false;
  
  const parts = signatureHeader.split('=');
  if (parts.length !== 2 || parts[0] !== 'sha256') return false;
  
  const expectedHash = parts[1];
  const actualHash = crypto
    .createHmac('sha256', config.appSecret)
    .update(rawBody)
    .digest('hex');
    
  return crypto.timingSafeEqual(Buffer.from(expectedHash), Buffer.from(actualHash));
}

module.exports = {
  encryptToken,
  decryptToken,
  verifyWebhookSignature,
};
