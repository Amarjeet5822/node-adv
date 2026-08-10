const router = require("express").Router();
const leadRoutes = require("./leadRoutes");
const webhookRoutes = require("./webhookRoutes");
const clickToCallRoutes = require("./clickToCall");
const whatsappRoutes = require("./whatsappRoutes");

router.use("/lead", leadRoutes);
router.use("/webhook", webhookRoutes);
router.use("/click-to-call/", clickToCallRoutes);
router.use("/whatsapp", whatsappRoutes);

module.exports = router;