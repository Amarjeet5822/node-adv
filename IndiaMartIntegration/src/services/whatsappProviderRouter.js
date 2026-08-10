const whatsappService = require('./whatsappService');

/**
 * Provider Router to support dual-provider coexistence (AiSensy vs Meta Cloud)
 */
class WhatsAppProviderRouter {
  /**
   * Routes outbound text/template message based on tenant provider feature flag
   */
  async sendMessage(tenantConfig, messagePayload) {
    const provider = tenantConfig.whatsappProvider || 'meta_cloud';

    if (provider === 'meta_cloud') {
      return await whatsappService.sendMessage({
        tenantId: tenantConfig.tenantId,
        recipientPhone: messagePayload.recipientPhone,
        type: messagePayload.type || 'text',
        content: messagePayload.content,
      });
    } else if (provider === 'aisensy') {
      // Coexistence bridge for legacy AiSensy provider API calls
      console.log(`[ProviderRouter] Routing message to AiSensy legacy provider for tenant ${tenantConfig.tenantId}`);
      // Add AiSensy SDK / API call invocation here if required
      return { provider: 'aisensy', status: 'dispatched_legacy' };
    } else {
      throw new Error(`Unsupported WhatsApp Provider: ${provider}`);
    }
  }
}

module.exports = new WhatsAppProviderRouter();
