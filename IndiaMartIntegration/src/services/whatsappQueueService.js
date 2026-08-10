const { Queue, Worker } = require('bullmq');
const Redis = require('ioredis');
const RawWebhookEvent = require('../models/RawWebhookEvent');
const WhatsAppMessage = require('../models/WhatsAppMessage');
const WhatsAppAccount = require('../models/WhatsAppAccount');

const connection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

// Define BullMQ Queues
const webhookQueue = new Queue('whatsapp-webhook-queue', { connection });
const dlqQueue = new Queue('whatsapp-dlq', { connection });

/**
 * Enqueues a raw webhook event for background idempotent processing
 */
async function enqueueWebhookEvent(eventId, wabaId, rawPayload) {
  return await webhookQueue.add('process-webhook', { eventId, wabaId, rawPayload }, {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  });
}

/**
 * Process incoming webhook events
 */
async function processWebhookJob(job) {
  const { eventId, rawPayload } = job.data;
  
  const rawDoc = await RawWebhookEvent.findOne({ eventId });
  if (!rawDoc || rawDoc.status === 'processed') {
    return; // Already processed / idempotent exit
  }

  try {
    const entries = rawPayload.entry || [];
    for (const entry of entries) {
      const changes = entry.changes || [];
      for (const change of changes) {
        const value = change.value || {};
        const metadata = value.metadata || {};
        const phoneNumberId = metadata.phone_number_id;

        // Find tenant account matching phoneNumberId
        const account = await WhatsAppAccount.findOne({ phoneNumberId });
        const tenantId = account ? account.tenantId : null;

        // 1. Process Messages (Inbound)
        if (value.messages && value.messages.length > 0) {
          for (const msg of value.messages) {
            const wamId = msg.id;
            const senderPhone = msg.from;
            const msgType = msg.type || 'text';

            let contentData = {};
            if (msgType === 'text') {
              contentData = { body: msg.text?.body || '' };
            } else if (msg[msgType]) {
              contentData = msg[msgType];
            }

            if (tenantId) {
              await WhatsAppMessage.findOneAndUpdate(
                { wamId },
                {
                  tenantId,
                  wabaId: account.wabaId,
                  phoneNumberId,
                  wamId,
                  recipientPhone: metadata.display_phone_number || '',
                  senderPhone,
                  direction: 'inbound',
                  type: msgType,
                  content: contentData,
                  status: 'delivered',
                },
                { upsert: true, new: true }
              );
            }
          }
        }

        // 2. Process Status Updates (sent, delivered, read, failed)
        if (value.statuses && value.statuses.length > 0) {
          for (const st of value.statuses) {
            const wamId = st.id;
            const newStatus = st.status; // 'sent', 'delivered', 'read', 'failed'

            const updateData = { status: newStatus };
            if (newStatus === 'sent') updateData.sentAt = new Date(parseInt(st.timestamp) * 1000);
            if (newStatus === 'delivered') updateData.deliveredAt = new Date(parseInt(st.timestamp) * 1000);
            if (newStatus === 'read') updateData.readAt = new Date(parseInt(st.timestamp) * 1000);

            if (newStatus === 'failed' && st.errors) {
              updateData.failureReason = {
                code: st.errors[0]?.code,
                message: st.errors[0]?.title || st.errors[0]?.details,
              };
            }

            await WhatsAppMessage.findOneAndUpdate({ wamId }, updateData);
          }
        }
      }
    }

    rawDoc.status = 'processed';
    rawDoc.processedAt = new Date();
    await rawDoc.save();

  } catch (error) {
    console.error('[WhatsAppQueueWorker] Error processing webhook job:', error);
    rawDoc.status = 'failed';
    rawDoc.failureReason = error.message;
    await rawDoc.save();

    // Push to DLQ if max attempts reached
    if (job.attemptsMade >= 3) {
      await dlqQueue.add('dead-letter-webhook', { ...job.data, error: error.message });
    }
    throw error;
  }
}

// Initialize worker listening on background task queue
let webhookWorker;
function initWorkers() {
  webhookWorker = new Worker('whatsapp-webhook-queue', processWebhookJob, {
    connection,
    concurrency: 5,
  });

  webhookWorker.on('failed', (job, err) => {
    console.error(`[WhatsAppQueueWorker] Job ${job?.id} failed with error:`, err.message);
  });
}

module.exports = {
  webhookQueue,
  dlqQueue,
  enqueueWebhookEvent,
  initWorkers,
};
