const express = require("express");
const { register, login, getCurrentUser, logout } = require("../controllers/authController");
const { authenticate } = require("../middleware/authentication");
const authLimiter = require("../middleware/authRateLimit");

const router = express.Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.get("/me", authenticate, getCurrentUser);
router.post("/logout", logout);

module.exports = router;
