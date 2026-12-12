const express = require("express");
const { listRequests, updateRequestStatus, downloadRequest } = require("../controllers/adminRequestController");
const { authenticateAdminRequests } = require("../middleware/authentication");
const checkOrigin = require("../middleware/checkOrigin");

const router = express.Router();

router.use(authenticateAdminRequests);
router.get("/", listRequests);
router.patch("/:id/status", checkOrigin, updateRequestStatus);
router.get("/:id/download", downloadRequest);

module.exports = router;
