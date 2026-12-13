const express = require("express");
const { getPrintOptions, submitPrintRequest } = require("../controllers/printingController");
const { authenticatePrinting } = require("../middleware/authentication");
const checkOrigin = require("../middleware/checkOrigin");
const uploadDocument = require("../middleware/uploadDocument");

const router = express.Router();

router.get("/options", getPrintOptions);
router.post("/", authenticatePrinting, checkOrigin, uploadDocument, submitPrintRequest);

module.exports = router;
