const express = require("express");
const { register, login, startGoogleLogin, googleLogin, getCurrentUser, logout } = require("../controllers/authController");
const { authenticate } = require("../middleware/authentication");
const checkOrigin = require("../middleware/checkOrigin");
const authLimiter = require("../middleware/authRateLimit");

const router = express.Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/google/challenge", checkOrigin, startGoogleLogin);
router.post("/google", checkOrigin, authLimiter, googleLogin);
router.get("/me", authenticate, getCurrentUser);
router.post("/logout", logout);

module.exports = router;
