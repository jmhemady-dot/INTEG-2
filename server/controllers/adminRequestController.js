const mongoose = require("mongoose");
const adminRequestService = require("../services/adminRequestService");

const statuses = [
  "Pending", "In Progress", "Printing",
  "Ready for Pickup", "Completed"
];

async function listRequests(req, res) {
  try {
    res.json(await adminRequestService.listRequests(req.query.search, req.query.order));
  } catch (err) {
    console.error("Admin list error:", err.message);
    res.status(500).json({ error: "Unable to load requests" });
  }
}

async function updateRequestStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id) || !statuses.includes(status))
      return res.status(400).json({ error: "Invalid request or status" });

    const updated = await adminRequestService.updateRequestStatus(id, status);

    if (!updated)
      return res.status(404).json({ error: "Request not found" });

    res.json({ message: "Status updated", status: updated.status });
  } catch (err) {
    console.error("Admin update error:", err.message);
    res.status(500).json({ error: "Unable to update status" });
  }
}

async function downloadRequest(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(400).json({ error: "Invalid request" });

    const { file, ext, original, mime, error } = await adminRequestService.getRequestDownload(req.params.id);
    if (error === "requestNotFound")
      return res.status(404).json({ error: "Request not found" });
    if (error === "fileUnavailable")
      return res.status(404).json({ error: "File unavailable" });
    if (error === "invalidFilePath")
      return res.status(403).json({ error: "Invalid file path" });

    res.setHeader("Content-Type", mime);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Disposition",
      "attachment; filename=\"document" + ext + "\"; filename*=UTF-8''" +
      encodeURIComponent(original));

    res.sendFile(file);
  } catch (err) {
    if (err.code === "ENOENT")
      return res.status(404).json({ error: "File unavailable" });

    console.error("Download error:", err.message);
    if (!res.headersSent)
      res.status(500).json({ error: "Download failed" });
  }
}

module.exports = { listRequests, updateRequestStatus, downloadRequest };
