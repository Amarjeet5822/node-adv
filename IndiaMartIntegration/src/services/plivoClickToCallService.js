const axios = require('axios');
const ClickToCallLog = require('../models/ClickToCallLogModel');

const PLIVO_ACCOUNT_ID = process.env.PLIVO_ACCOUNT_ID;
const PLIVO_AUTH_TOKEN = process.env.PLIVO_AUTH_TOKEN;
const PLIVO_API_URL = process.env.PLIVO_API_URL || 'https://api.plivo.com';
const BASE_URL = process.env.BASE_URL;

const getPlivoApi = () => {
  if (!PLIVO_ACCOUNT_ID || !PLIVO_AUTH_TOKEN) {
    throw new Error('Plivo credentials not configured');
  }
  return axios.create({
    baseURL: `${PLIVO_API_URL}/v1/Account/${PLIVO_ACCOUNT_ID}/`,
    headers: {
      'Authorization': `Basic ${Buffer.from(PLIVO_ACCOUNT_ID + ':' + PLIVO_AUTH_TOKEN).toString('base64')}`,
      'Content-Type': 'application/json'
    }
  });
};

const formatForPlivo = (number) => {
  return number.startsWith('+') ? number : `+${number}`;
};

const PLIVO_FROM_NUMBER = process.env.PLIVO_FROM_NUMBER; // ADD THIS TO .ENV!

/**
 * 1. initiateCall
 */
exports.initiateCall = async ({ agentNumber, leadNumber }) => {
  try {
    console.log(`📞 [Plivo] Initiating call...`);

    if (!PLIVO_FROM_NUMBER) {
      throw new Error("Missing PLIVO_FROM_NUMBER in .env file. Please add your purchased Plivo number there.");
    }

    // Create Call Log for test
    const callLog = await ClickToCallLog.create({
      type: 'initiate_call_request',
      agentNumber,
      leadNumber,
      status: 'initiated'
    });

    const plivoApi = getPlivoApi();
    const answerUrl = `${BASE_URL}/api/click-to-call/plivo-webhook/answer?callLogId=${callLog._id}`;
    const hangupUrl = `${BASE_URL}/api/click-to-call/plivo-webhook/hangup?callLogId=${callLog._id}`;
    
    // Call the Agent FIRST, using the Plivo Number as the Caller ID
    const plivoPayload = {
      from: formatForPlivo(PLIVO_FROM_NUMBER),
      to: formatForPlivo(agentNumber), // Call the agent first!
      answer_url: answerUrl,
      hangup_url: hangupUrl,
      ring_timeout: 30,
      machine_detection: false
    };
    console.log("[Plivo ] : plivoPayload : ::: ", plivoPayload);
    let plivoRes;
    try {
      plivoRes = await plivoApi.post('Call/', plivoPayload);
      console.log("[Plivo ] : plivo response: ::: ", plivoRes.data);
    } catch (apiErr) {
      const plivoError = apiErr.response ? JSON.stringify(apiErr.response.data) : apiErr.message;
      console.error(`❌ [Plivo] API Error: ${plivoError}`);
      await ClickToCallLog.findByIdAndUpdate(callLog._id, { status: 'failed', error: plivoError });
      throw new Error(`Failed to initiate call with Plivo: ${plivoError}`);
    }

    const updatedLog = await ClickToCallLog.findByIdAndUpdate(callLog._id, {
      plivoCallUuid: plivoRes.data.request_uuid,
      plivoRequestPayload: plivoPayload,
      plivoResponsePayload: plivoRes.data,
      status: 'agent-ringing'
    }, { new: true });

    return updatedLog;
  } catch (error) {
    console.error(`❌ [Plivo] initiateCall error: ${error.message}`);
    throw error;
  }
};

/**
 * 2. generateAnswerXml
 */
exports.generateAnswerXml = async (callLogId) => {
  try {
    const callLog = await ClickToCallLog.findById(callLogId);
    if (!callLog) {
      return '<Response></Response>';
    }

    const leadNumberWithPlus = formatForPlivo(callLog.leadNumber || "");
    const plivoNumberWithPlus = formatForPlivo(PLIVO_FROM_NUMBER || "");
    const blegStatusUrl = `${BASE_URL}/api/click-to-call/plivo-webhook/bleg-status?callLogId=${callLogId}`;
    const recordWebhookUrl = `${BASE_URL}/api/click-to-call/plivo-webhook/record?callLogId=${callLogId}`;

    // When the agent answers, start recording when the Lead answers, then Dial the Lead
    const xml = `
        <Response>
          <Record action="${recordWebhookUrl}" method="POST" startOnDialAnswer="true" redirect="false" />
          <Dial callerId="${plivoNumberWithPlus}" callbackUrl="${blegStatusUrl}" ringTimeout="30">
            <Number>${leadNumberWithPlus}</Number>
          </Dial>
        </Response>
      `.trim();

    return xml;
  } catch (error) {
    console.error(`❌ [Plivo] generateAnswerXml error: ${error.message}`);
    throw error;
  }
};

/**
 * 3. generateToken (JWT via Plivo REST API)
 */
exports.generateToken = async (username = 'agent_demo') => {
  try {
    if (!PLIVO_ACCOUNT_ID || !PLIVO_AUTH_TOKEN) {
      throw new Error('Plivo credentials not configured in .env');
    }
    const now = Math.floor(Date.now() / 1000);
    const payload = {
      iss: PLIVO_ACCOUNT_ID,
      sub: username,
      nbf: now,
      exp: now + 86400,
      per: {
        voice: {
          incoming_allow: true,
          outgoing_allow: true
        }
      }
    };

    const appId = process.env.PLIVO_APP_ID || '29928616989265068';
    payload.app = appId;

    const plivoApi = getPlivoApi();
    const res = await plivoApi.post('JWT/Token/', payload);
    console.log('[Plivo] JWT Token generated via Plivo REST API:', res.data);
    if (!res.ok) {
      throw new Error("Failed to generate token");
    }
    const token = res.data.token || res.data.jwt || res.data;
    return { token, username, expiresAt: new Date((now + 86400) * 1000) };
  } catch (error) {
    const errorDetails = error.response ? JSON.stringify(error.response.data) : error.message;
    console.error(`❌ [Plivo] JWT API Error: ${errorDetails}`);
    throw new Error(`Plivo REST API JWT generation failed: ${errorDetails}`);
  }
};

/**
 * 4. handleIncomingToBrowserXml (Route incoming PSTN call → Browser Softphone)
 * Called when an external number calls your Plivo DID and you want it to ring
 * the agent's browser softphone (agent_demo endpoint).
 */
exports.handleIncomingToBrowserXml = async (reqBody = {}, reqQuery = {}) => {
  const baseUrl = BASE_URL || 'https://leachy-grumpily-gita.ngrok-free.dev';
  const hangupUrl = `${baseUrl}/api/click-to-call/plivo-webhook/hangup`;
  const recordWebhookUrl = `${baseUrl}/api/click-to-call/plivo-webhook/record?source=incoming_browser`;
  const username = 'agent_demo'; // The registered WebRTC browser endpoint

  console.log(`📲 [Plivo Incoming] Routing inbound call to browser endpoint: ${username} (with recording)`);

  const xml = `
    <Response>
      <Record action="${recordWebhookUrl}" method="POST" startOnDialAnswer="true" redirect="false" />
      <Dial callerId="${PLIVO_FROM_NUMBER || ''}" hangupUrl="${hangupUrl}">
        <User>sip:${username}@phone.plivo.com</User>
      </Dial>
    </Response>
  `.trim();

  return xml;
};

/**
 * 5. handleWebRtcAnswerXml (Outbound WebRTC Call XML Generator)
 */
exports.handleWebRtcAnswerXml = async (reqBody = {}, reqQuery = {}) => {
  const to = reqBody.To || reqBody.to || reqQuery.To || reqQuery.to || "";
  const formattedTo = formatForPlivo(to);
  const plivoNumberWithPlus = formatForPlivo(PLIVO_FROM_NUMBER || "");
  const baseUrl = BASE_URL || process.env.BASE_URL || 'https://leachy-grumpily-gita.ngrok-free.dev';
  const recordWebhookUrl = `${baseUrl}/api/click-to-call/plivo-webhook/record?source=webrtc`;

  console.log(`📞 [Plivo WebRTC Webhook] Dialing outbound lead with Recording: ${formattedTo} from: ${plivoNumberWithPlus}`);

  const xml = `
      <Response>
        <Record action="${recordWebhookUrl}" method="POST" startOnDialAnswer="true" redirect="false" />
        <Dial callerId="${plivoNumberWithPlus}">
          <Number>${formattedTo}</Number>
        </Dial>
      </Response>
    `.trim();

  return xml;
};

