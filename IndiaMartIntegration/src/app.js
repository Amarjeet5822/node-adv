require('dotenv').config();

const express = require('express');
const connectDB = require('./config/db');
const indexRoutes = require("../src/routes/index")
const { initCron } = require('./services/cronService');
const { startLeadWorkers } = require('./services/redisQueue');
const cors = require('cors');
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

const whitelist = [process.env.FE_URL, process.env.DEPLOYED_FE_URL];
const corsOptionsDelegate = (req, callback) => {
  if (whitelist.indexOf(req.header("Origin")) !== -1) {
    callback(null, {
      origin: req.header("Origin"),
      credentials: true,
      methods: "GET,HEAD,PATCH,POST,PUT,DELETE",
      allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    });
  } else {
    callback(null, { origin: false });
  }
};
app.use(cors(corsOptionsDelegate));
app.use('/api', indexRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});
// throw 404 if URL not found
app.all("*", function (req, res) {
	return apiResponse.notFoundResponse(res, "Page not found");
});

app.use((err, req, res, next) => {
  console.error('[Error]', err.stack);
  res.status(500).json({ success: false, message: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 8080;


app.listen(PORT, async () => {
  // initCron();
  // startLeadWorkers(); // Start listening to the background queue
  await connectDB()
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/health`);
  console.log(`📦 Leads API:    http://localhost:${PORT}/api/leads`);
  console.log(`⏰  Cron polling: every 30 minutes\n`);
});


module.exports = app;
