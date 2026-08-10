const Model = require("../models/index")
const { fetchAndSaveLeads } = require('../services/indiamartService');

// ─── READ: Get all leads (with filter, search, pagination) ───────────────────
/**
 * GET /api/leads
 * Query params:
 *   status    → filter by status (new|contacted|qualified|lost|converted)
 *   search    → search by name, mobile, product
 *   page      → page number (default: 1)
 *   limit     → results per page (default: 20)
 */
module.exports.getLeads = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;

    const filter = {};

    if (status) {
      filter.status = status;
    }

    if (search) {
      filter.$or = [
        { SENDER_NAME: { $regex: search, $options: 'i' } },
        { SENDER_MOBILE: { $regex: search, $options: 'i' } },
        { SENDER_EMAIL: { $regex: search, $options: 'i' } },
        { QUERY_PRODUCT_NAME: { $regex: search, $options: 'i' } },
        { SENDER_CITY: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [leads, total] = await Promise.all([
      Model.Lead.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .select('-rawPayload'), // exclude heavy rawPayload from list view
      Model.Lead.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      count: leads.length,
      leads,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── READ: Get single lead by ID ─────────────────────────────────────────────
/**
 * GET /api/leads/:id
 */
module.exports.getLeadById = async (req, res) => {
  try {
    const lead = await Model.Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }
    return res.status(200).json({ success: true, lead });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── UPDATE: Update lead status, add note, set follow-up ─────────────────────
/**
 * PATCH /api/leads/:id
 * Body (all optional):
 *   status       → new|contacted|qualified|lost|converted
 *   followUpDate → ISO date string
 *   note         → string (appended to notes array)
 */
module.exports.updateLead = async (req, res) => {
  try {
    const { status, followUpDate, note } = req.body;

    const update = {};

    if (status) {
      const validStatuses = ['new', 'contacted', 'qualified', 'lost', 'converted'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
        });
      }
      update.status = status;
    }

    if (followUpDate) {
      update.followUpDate = new Date(followUpDate);
    }

    // If a note is provided, push it into the notes array
    const updateQuery = { $set: update };
    if (note && note.trim()) {
      updateQuery.$push = { notes: { text: note.trim() } };
    }

    const lead = await Model.Lead.findByIdAndUpdate(req.params.id, updateQuery, {
      new: true,         // return updated document
      runValidators: true,
    });

    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    return res.status(200).json({ success: true, lead });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── DELETE: Delete a lead ────────────────────────────────────────────────────
/**
 * DELETE /api/leads/:id
 */
module.exports.deleteLead = async (req, res) => {
  try {
    const lead = await Model.Lead.findByIdAndDelete(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }
    return res.status(200).json({ success: true, message: 'Lead deleted successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── SYNC: Manual trigger to fetch leads from IndiaMart API ──────────────────
/**
 * POST /api/leads/sync
 */
module.exports.syncLeads = async (req, res) => {
  try {
    const result = await fetchAndSaveLeads('manual');
    return res.status(200).json({
      success: true,
      message: 'IndiaMart leads synced successfully',
      ...result,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: `Sync failed: ${err.message}`,
    });
  }
};

// ─── SYNC LOGS: View polling history ─────────────────────────────────────────
/**
 * GET /api/leads/sync-logs
 * Query params:
 *   limit → number of recent logs (default: 20)
 */
module.exports.getSyncLogs = async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const logs = await Model.SyncLog.find()
      .sort({ executedAt: -1 })
      .limit(Number(limit));

    return res.status(200).json({ success: true, count: logs.length, logs });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
