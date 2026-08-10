const axios = require('axios');
const config = require('../config/meta');
const WhatsAppTemplate = require('../models/WhatsAppTemplate');
const metaAuthService = require('./metaAuthService');

/**
 * Syncs message templates from Meta Graph API to MongoDB cache
 */
async function syncTemplates(tenantId) {
  const { account, accessToken } = await metaAuthService.getDecryptedTokenForTenant(tenantId);
  const url = `${config.graphBaseUrl}/${config.graphApiVersion}/${account.wabaId}/message_templates`;

  const response = await axios.get(url, {
    params: {
      limit: 100,
      access_token: accessToken,
    },
  });

  const metaTemplates = response.data?.data || [];
  const syncedTemplates = [];

  for (const t of metaTemplates) {
    const templateDoc = await WhatsAppTemplate.findOneAndUpdate(
      { tenantId, name: t.name, language: t.language },
      {
        tenantId,
        wabaId: account.wabaId,
        templateId: t.id,
        name: t.name,
        language: t.language,
        category: t.category,
        status: t.status,
        components: t.components || [],
        rejectedReason: t.rejected_reason || '',
      },
      { upsert: true, new: true }
    );
    syncedTemplates.push(templateDoc);
  }

  return syncedTemplates;
}

/**
 * Submits a new WhatsApp message template to Meta for approval
 */
async function createTemplate(tenantId, templateData) {
  const { account, accessToken } = await metaAuthService.getDecryptedTokenForTenant(tenantId);
  const url = `${config.graphBaseUrl}/${config.graphApiVersion}/${account.wabaId}/message_templates`;

  const payload = {
    name: templateData.name.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
    language: templateData.language || 'en_US',
    category: templateData.category || 'UTILITY',
    components: templateData.components,
  };

  const response = await axios.post(url, payload, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  const createdTemplate = await WhatsAppTemplate.create({
    tenantId,
    wabaId: account.wabaId,
    templateId: response.data.id,
    name: payload.name,
    language: payload.language,
    category: payload.category,
    status: response.data.status || 'PENDING',
    components: payload.components,
  });

  return createdTemplate;
}

module.exports = {
  syncTemplates,
  createTemplate,
};
