const express = require("express");
const { getQueue, getHistory } = require("../controllers/studentRequestController");
const { authenticateStudentRequests } = require("../middleware/authentication");

const router = express.Router();

router.use(authenticateStudentRequests);
router.get("/queue", getQueue);
router.get("/history", getHistory);

module.exports = router;
