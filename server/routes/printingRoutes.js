const express = require("express");
const { submitPrintRequest } = require("../controllers/printingController");
const { authenticatePrinting } = require("../middleware/authentication");
const checkOrigin = require("../middleware/checkOrigin");
const uploadDocument = require("../middleware/uploadDocument");

const router = express.Router();

router.post("/", authenticatePrinting, checkOrigin, uploadDocument, submitPrintRequest);

module.exports = router;
