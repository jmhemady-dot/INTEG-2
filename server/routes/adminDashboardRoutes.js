const express = require("express");
const { getAdminDashboard } = require("../controllers/adminDashboardController");
const { authenticateAdminDashboard } = require("../middleware/authentication");

const router = express.Router();

router.use(authenticateAdminDashboard);
router.get("/", getAdminDashboard);

module.exports = router;
