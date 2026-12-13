const printingService = require("../services/printingService");
const { paperSizes } = require("../config/paperSizes");

function getPrintOptions(req, res) {
  res.json({ paperSizes });
}

async function submitPrintRequest(req, res) {
  try {
    const { error, ...request } = await printingService.submitPrintRequest(
      req.user._id, req.file, req.body
    );
    if (error) return res.status(400).json({ error });

    return res.status(201).json({
      message: "Print request submitted",
      ...request
    });
  } catch (err) {
    console.error("Print submission error:", err.message);
    res.status(500).json({ error: "Could not submit request" });
  }
}

module.exports = { getPrintOptions, submitPrintRequest };
