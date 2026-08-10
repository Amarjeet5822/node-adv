const express = require("express");
const ClickToCallController = require("../controllers/ClickToCallController");

const router = express.Router();

// ── Authenticated Agent Endpoints ────────────────────────────────────
router.post("/initiate",  ClickToCallController.initiateCall);
router.post("/cancel",  ClickToCallController.cancelCall);
router.get("/active",  ClickToCallController.getActiveCall);
router.get("/history",  ClickToCallController.getCallHistory);
router.get("/history/:id",  ClickToCallController.getCallDetail);
router.put("/settings",  ClickToCallController.updateSettings);
router.get("/token", ClickToCallController.getJwtToken);

// ── Plivo Webhook Endpoints (Public — no auth, no decrypt) ───────────
router.post("/plivo-webhook/answer", ClickToCallController.handlePlivoAnswer);
router.post("/plivo-webhook/hangup", ClickToCallController.handlePlivoHangup);
router.post("/plivo-webhook/status", ClickToCallController.handlePlivoStatus);
router.post("/plivo-webhook/bleg-status", ClickToCallController.handlePlivoBlegStatus);
router.post("/plivo-webhook/record", ClickToCallController.handlePlivoRecord);
router.post("/plivo-webhook/webrtc-answer", ClickToCallController.handlePlivoWebRtcAnswer);
router.post("/plivo-webhook/incoming-to-browser", ClickToCallController.handleIncomingCallToBrowser);

module.exports = router;
