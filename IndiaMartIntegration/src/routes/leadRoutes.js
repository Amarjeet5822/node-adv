const express = require('express');
const router = express.Router();
const {
  getLeads,
  getLeadById,
  updateLead,
  deleteLead,
  syncLeads,
  getSyncLogs,
} = require('../controllers/leadController');

router.post('/sync', syncLeads);
router.get('/sync-logs', getSyncLogs);

router.get('/', getLeads);
router.get('/:id', getLeadById);
router.patch('/:id', updateLead);
router.delete('/:id', deleteLead);

module.exports = router;
