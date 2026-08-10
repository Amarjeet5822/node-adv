const plivoClickToCallService = require('../services/plivoClickToCallService');
const apiResponse = require('../helpers/apiResponse');
const ClickToCallLog = require('../models/ClickToCallLogModel');

/**
 * Initiate a click-to-call
 */
const initiateCall = async (req, res) => {
    try {
        const { agentNumber= "+918035396952", leadNumber } = req.body;
        
        if (!agentNumber || !leadNumber) {
            return apiResponse.validationErrorWithData(res, "Missing Numbers", "Please provide agentNumber and leadNumber.");
        }

        const callLog = await plivoClickToCallService.initiateCall({
            agentNumber,
            leadNumber
        });
        return apiResponse.successResponseWithData(res, "Call initiated successfully.", callLog);
    } catch (err) {
        console.error("📞 Error initiating call:", err.message);
        return apiResponse.ErrorResponse(res, err.message);
    }
};

const cancelCall = async (req, res) => {
    return apiResponse.successResponse(res, "Not implemented for raw testing");
};

const getActiveCall = async (req, res) => {
    return apiResponse.successResponse(res, "Not implemented for raw testing");
};

const getCallHistory = async (req, res) => {
    try {
        const logs = await ClickToCallLog.find().sort({ createdAt: -1 });
        return apiResponse.successResponseWithData(res, "Call history retrieved.", logs);
    } catch (err) {
        return apiResponse.ErrorResponse(res, err.message);
    }
};

const getCallDetail = async (req, res) => {
    return apiResponse.successResponse(res, "Not implemented for raw testing");
};

const updateSettings = async (req, res) => {
    return apiResponse.successResponse(res, "Not implemented for raw testing");
};

// ================= WEBHOOKS ================= //

const handlePlivoAnswer = async (req, res) => {
    try {
        const { callLogId } = req.query;
        await ClickToCallLog.create({ type: 'answer_webhook', query: req.query, body: req.body });
        
        const xml = await plivoClickToCallService.generateAnswerXml(callLogId);
        res.set('Content-Type', 'text/xml');
        return res.send(xml);
    } catch (err) {
        console.error("📞 Webhook Error in handlePlivoAnswer:", err.message);
        res.set('Content-Type', 'text/xml');
        return res.send('<Response></Response>');
    }
};

const handlePlivoHangup = async (req, res) => {
    try {
        await ClickToCallLog.create({ type: 'hangup_webhook', query: req.query, body: req.body });
        res.set('Content-Type', 'text/xml');
        return res.status(200).send('<Response></Response>');
    } catch (err) {
        console.error("📞 Webhook Error in handlePlivoHangup:", err.message);
        res.set('Content-Type', 'text/xml');
        return res.status(200).send('<Response></Response>');
    }
};

const handlePlivoStatus = async (req, res) => {
    try {
        await ClickToCallLog.create({ type: 'status_webhook', query: req.query, body: req.body });
        return res.status(200).send('OK');
    } catch (err) {
        console.error("📞 Webhook Error in handlePlivoStatus:", err.message);
        return res.status(200).send('OK');
    }
};

const handlePlivoBlegStatus = async (req, res) => {
    try {
        await ClickToCallLog.create({ type: 'bleg_status_webhook', query: req.query, body: req.body });
        return res.status(200).send('OK');
    } catch (err) {
        console.error("📞 Webhook Error in handlePlivoBlegStatus:", err.message);
        return res.status(200).send('OK');
    }
};

const handlePlivoRecord = async (req, res) => {
    try {
        await ClickToCallLog.create({ type: 'record_webhook', query: req.query, body: req.body });
        return res.status(200).send('OK');
    } catch (err) {
        console.error("📞 Webhook Error in handlePlivoRecord:", err.message);
        return res.status(200).send('OK');
    }
};

const getJwtToken = async (req, res) => {
    try {
        const username = req.query.username || req.body.username || 'agent_demo';
        const tokenData = await plivoClickToCallService.generateToken(username);
        return apiResponse.successResponseWithData(res, "JWT Token generated successfully.", tokenData);
    } catch (err) {
        console.error("🔑 Error generating JWT token:", err.message);
        return apiResponse.ErrorResponse(res, err.message);
    }
};

const handlePlivoWebRtcAnswer = async (req, res) => {
    try {
        await ClickToCallLog.create({ type: 'webrtc_answer_webhook', query: req.query, body: req.body });
        const xml = await plivoClickToCallService.handleWebRtcAnswerXml(req.body, req.query);
        res.set('Content-Type', 'text/xml');
        return res.send(xml);
    } catch (err) {
        console.error("📞 Error handling WebRTC answer webhook:", err.message);
        res.set('Content-Type', 'text/xml');
        return res.send('<Response></Response>');
    }
};

/**
 * Handles an inbound PSTN call to our Plivo DID and routes it
 * to the agent's registered browser WebRTC softphone endpoint.
 */
const handleIncomingCallToBrowser = async (req, res) => {
    try {
        await ClickToCallLog.create({ type: 'incoming_to_browser_webhook', query: req.query, body: req.body });
        const xml = await plivoClickToCallService.handleIncomingToBrowserXml(req.body, req.query);
        res.set('Content-Type', 'text/xml');
        return res.send(xml);
    } catch (err) {
        console.error("📞 Error handling incoming-to-browser webhook:", err.message);
        res.set('Content-Type', 'text/xml');
        return res.send('<Response></Response>');
    }
};

module.exports = {
    initiateCall,
    cancelCall,
    getActiveCall,
    getCallHistory,
    getCallDetail,
    updateSettings,
    getJwtToken,
    handlePlivoAnswer,
    handlePlivoHangup,
    handlePlivoStatus,
    handlePlivoBlegStatus,
    handlePlivoRecord,
    handlePlivoWebRtcAnswer,
    handleIncomingCallToBrowser
};
