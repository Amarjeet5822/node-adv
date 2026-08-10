const { Queue, Worker, QueueEvents } = require("bullmq");
const IORedis = require("ioredis");

// Shared connection for BullMQ
const connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null, // Required by BullMQ
});

const queueName = "indiamart_leads";
const leadQueue = new Queue(queueName, { connection });
const queueEvents = new QueueEvents(queueName, { connection });

/**
 * Worker: Processes jobs from the queue in the background.
 */
const startLeadWorkers = () => {
  const worker = new Worker(
    queueName,
    async (job) => {
      const leadData = job.data;
      try {
        console.log(`\n[WORKER] 🚀 Started processing job ${job.id} for lead: ${leadData.name || 'Unknown'}`);
        
        // TODO: Implement actual background tasks here
        // 1. Send Welcome Email
        // 2. Send WhatsApp Notification
        // 3. Assign to Sales Team member
        
        console.log(`[WORKER] ✅ Successfully completed tasks for lead: ${leadData.name || 'Unknown'}`);
        return { status: "success", leadId: leadData._id };
      } catch (err) {
        console.error(`[WORKER] ❌ Error in job ${job.id}:`, err.message);
        throw err; // Throws to BullMQ so it can retry
      }
    },
    { connection, concurrency: 5 } // Process 5 leads concurrently
  );

  worker.on("failed", (job, err) => {
    console.error(`[WORKER] ❌ Job ${job.id} failed permanently:`, err.message);
  });

  worker.on("error", (err) => {
    console.error("[WORKER] Internal connection error:", err.message);
  });

  console.log("🚀 BullMQ Worker started for IndiaMart leads...");
};

/**
 * Enqueue Job: Adds a new lead to the queue for background processing.
 */
const enqueueLeadJob = async (leadData) => {
  const job = await leadQueue.add("process_lead", leadData, {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 }, 
    removeOnComplete: true, 
  });

  console.log(`[BULLMQ] 📦 Enqueued lead ${leadData.name || 'Unknown'} as Job ID: ${job.id}`);
  return job.id;
};

module.exports = { startLeadWorkers, enqueueLeadJob };
