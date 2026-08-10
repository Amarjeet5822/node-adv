const cron = require('node-cron');
const { fetchAndSaveLeads } = require('./indiamartService');

/**
 * Initializes all cron jobs for the application.
 */
function initCron() {
  cron.schedule('*/30 * * * *', async () => {
    console.log(`\n[CRON] ${new Date().toISOString()} — Starting IndiaMart lead sync...`);
    try {

      // const result = await fetchAndSaveLeads('cron');
      console.log(`[CRON] Sync process executed. `);
    } catch (err) {
      console.error(`[CRON] Sync failed:`, err.message);
    }
  });
  
  console.log('⏰ Cron service initialized.');
}

module.exports = { initCron };
