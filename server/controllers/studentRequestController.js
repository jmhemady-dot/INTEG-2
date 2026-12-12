const studentRequestService = require("../services/studentRequestService");

async function getQueue(req, res) {
  try {
    res.json(await studentRequestService.getQueue(req.user._id, req.query.request_id));
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Unable to load queue" });
  }
}

async function getHistory(req, res) {
  try {
    res.json(await studentRequestService.getHistory(req.user._id, req.query.search));
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Unable to load history" });
  }
}

module.exports = { getQueue, getHistory };
