const axios = require('axios');
const Model = require("../models/index")
require("dotenv").config()

const apiKey = process.env.INDIAMART_GLUSR
const INDIAMART_API_URL = `https://mapi.indiamart.com/wservce/crm/crmListing/v2/?glusr_crm_key=${apiKey}`;

/**
 * Formats a JS Date to IndiaMart's required format: "DD-MMM-YYYY HH:MM:SS"
 * Example output: "13-Jul-2025 14:30:00"
 */
const formatIndiaMartDate = (date) => {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();

  const HH = String(date.getHours()).padStart(2, '0');
  const MM = String(date.getMinutes()).padStart(2, '0');
  const SS = String(date.getSeconds()).padStart(2, '0');

  return `${dd}-${mm}-${yyyy} ${HH}:${MM}:${SS}`;
};
const getDateRange = ({ minutes = 0, hours = 0, days = 0 } = {}) => {
  const endTime = new Date();

  const startTime = new Date(endTime);

  if (minutes) {
    startTime.setMinutes(startTime.getMinutes() - minutes);
  }

  if (hours) {
    startTime.setHours(startTime.getHours() - hours);
  }

  if (days) {
    startTime.setDate(startTime.getDate() - days);
  }
  return { startTime, endTime };
};

/**
 * Formats IndiaMart raw lead payload into our CRM schema format.
 * Adopts business logic (like checking ALT fields) inspired by the Adonis codebase.
 */
const formatIndiaMartLead = (data) => {
  // Take primary mobile/email, fallback to ALT if primary is missing
  const phone = data.SENDER_MOBILE || data.SENDER_MOBILE_ALT || '';
  const email = data.SENDER_EMAIL || data.SENDER_EMAIL_ALT || '';

  // Clean up message if needed
  const message = data.QUERY_MESSAGE ? data.QUERY_MESSAGE.trim() : '';
  const address = {
    state: data.SENDER_STATE || null,
    city: data.SENDER_CITY || null,
    address: data?.SENDER_ADDRESS || null,
    pinCode: data?.SENDER_PINCODE || null,
    countryISO: data?.SENDER_COUNTRY_ISO || null,
  }
  return {
    name: data.SENDER_NAME || 'Unknown',
    phone: phone,
    subject: data?.SUBJECT || null,
    email: email,
    company: data.SENDER_COMPANY || null,
    message: message,
    address,
    source: 'IndiaMart',
    providerId: data.UNIQUE_QUERY_ID 
  };
};

/**
 * Core function: Fetch datas from IndiaMart API and upsert into MongoDB
 *
 * @param {string} triggerType - 'cron' or 'manual' (for SyncLog)
 * @returns {Object} { fetched, saved, skipped }
 */
const fetchAndSaveLeads = async (triggerType = 'cron') => {
  const { startTime, endTime } = getDateRange({ minutes: 15, hours: 0, days: 0 })
  const params = {
    glusr_usr_key: process.env.INDIAMART_GLUSR,
    key: process.env.INDIAMART_KEY,
    start_time: formatIndiaMartDate(startTime),
    end_time: formatIndiaMartDate(endTime),
  };

  let fetched = 0;
  let saved = 0;
  let skipped = 0;
  let syncStatus = 'success';
  let syncError = null;

  try {
    console.log(`[IndiaMart] Polling from ${params.start_time} to ${params.end_time}`);
    console.log("params => >>>>>>>>>>>>", params)
    const response = await axios.get(INDIAMART_API_URL, { params });
    if (!response.data || !response.data.RESPONSE ) {
      throw new Error(
        'Invalid response'
      );
    }
    // IndiaMart wraps leads inside response.data.DATA
    const leads = response.data?.DATA || [];
    fetched = leads.length;

    console.log("leads :::::::::::", leads)
    console.log(`[IndiaMart] Fetched ${fetched} leads`);

    for (const lead of leads) {
      try {
        // Apply business logic to format the lead data
        const formattedLead = formatIndiaMartLead(lead);
        console.log(":::::::::::::: formatedLead => ", formattedLead)
        // upsert: insert if new, update if exists (based on providerId)
        const result = await Model.Lead.findOneAndUpdate(
          { providerId: lead.UNIQUE_QUERY_ID },
          {
            $set: formattedLead,
            $setOnInsert: { status: 'NEW' },
          },
          {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true,
          }
        );

        // Save raw payload in LeadLog table
        if (result) {
          await Model.LeadLog.create({
            leadId: result._id,
            providerName: 'IndiaMart',
            data: lead
          });
          saved++;
        }
      } catch (err) {
        if (err.code === 11000) {
          // Duplicate key — lead already exists with same UNIQUE_QUERY_ID
          skipped++;
        } else {
          console.error(`[IndiaMart] Lead save error (${lead.UNIQUE_QUERY_ID}):`, err.message);
        }
      }
    }

    console.log(`[IndiaMart] Done — Saved: ${saved}, Skipped: ${skipped}`);
  } catch (err) {
    syncStatus = 'failed';
    syncError = err.message;

    // Detailed error logging to know if IndiaMart blocked you (e.g., 429 Too Many Requests)
    if (err.response && err.response.data) {
      console.error('[IndiaMart] API Error Data:', JSON.stringify(err.response.data, null, 2));
    } else {
      console.error('[IndiaMart] API Error:', err.message);
    }

    // re-throw so the caller (cron/controller) knows it failed
    throw err;
  } finally {
    // Always write a sync log regardless of success or failure
    await Model.SyncLog.create({
      type: triggerType,
      status: syncStatus,
      fetched,
      saved,
      skipped,
      error: syncError,
      requestStartTime: startTime,
      requestEndTime: endTime,
    });
  }

  return { fetched, saved, skipped };
};

module.exports = { fetchAndSaveLeads, formatIndiaMartLead };
