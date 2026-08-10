const { Lead, SyncLog, LeadLog } = require('../models');
const { formatIndiaMartLead } = require('../services/indiamartService');
const { enqueueLeadJob } = require('../services/redisQueue');

exports.handleIndiaMartWebhook = async (req, res) => {
  try {
    const leadPayload = req.body;
    // Log the incoming webhook for debugging
    console.log(`\n[WEBHOOK] 🛎️ Received IndiaMart Webhook at ${new Date().toISOString()}`);
    console.log(`[WEBHOOK] Payload:`, JSON.stringify(leadPayload, null, 2));

    // IndiaMart wraps the actual lead(s) inside 'RESPONSE' or 'DATA' depending on the API/Webhook version.
    let extractedData = leadPayload.RESPONSE || leadPayload.DATA || leadPayload;
    
    // Convert to array if it's a single object
    const leadsData = Array.isArray(extractedData) ? extractedData : [extractedData];

    for (const data of leadsData) {
      // IndiaMart sometimes sends UNIQUE_QUERY_ID as a byte array (e.g. [54, 53, 48...]) instead of a string.
      // We must convert it back to a standard string.
      let rawId = data.UNIQUE_QUERY_ID;
      let uniqueId = rawId;
      if (Array.isArray(rawId)) {
          uniqueId = String.fromCharCode(...rawId);
      } else if (Buffer.isBuffer(rawId)) {
          uniqueId = rawId.toString('utf8');
      } else if (rawId) {
          uniqueId = String(rawId).trim();
      }
      data.UNIQUE_QUERY_ID = uniqueId;
      if (uniqueId) {
        const existingLead = await Lead.findOne({ providerId: uniqueId });

        if (!existingLead) {
          const formattedData = formatIndiaMartLead(data);
          formattedData.source = 'IndiaMart';

          const newLead = new Lead(formattedData);

          const lead = await newLead.save();          
          
          // Save the raw webhook payload to LeadLog
          await LeadLog.create({
            leadId: lead._id,
            providerName: 'IndiaMart',
            data: data // The original webhook payload
          });

          // Push to BullMQ for background work (email, whatsapp, trigger, etc)
          await enqueueLeadJob(lead);
          console.log(`[WEBHOOK] ✅ New lead saved & pushed to BullMQ: ${newLead.name}`);
        } else {
          console.log(`[WEBHOOK] ⚠️ Lead already exists: ${uniqueId}`);
          continue
        }
      } else {
        console.log(`[WEBHOOK] ⚠️ Received payload without UNIQUE_QUERY_ID`);
        throw new Error("Invalid Lead");
      }
    }
    return res.status(200).json({ success: true });

  } catch (error) {
    console.error(`[WEBHOOK ERROR] ❌ Failed to process webhook:`, error.message);
    if (!res.headersSent) {
      return res.status(500).json({ success: false, message: 'Internal Server Error' });
    }
  }
};
