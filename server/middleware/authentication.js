const mongoose = require("mongoose");
const authService = require("../services/authService");

async function authenticate(req, res, next) {
  try {
    const token = req.cookies?.campus_token;
    if (!token) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const payload = authService.verifySessionToken(token);
    const user = await authService.findUserById(payload.id);

    if (!user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Invalid session" });
  }
}

async function authenticateAdminDashboard(req, res, next) {
  try {
    const token = req.cookies?.campus_token;
    if (!token) return res.status(401).json({ error: "Please log in" });

    const payload = authService.verifySessionToken(token);
    const user = await authService.findUserById(payload.id);

    if (!user) return res.status(401).json({ error: "Invalid session" });
    if (user.role !== "admin")
      return res.status(403).json({ error: "Administrators only" });

    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Invalid session" });
  }
}

async function authenticateAdminRequests(req, res, next) {
  try {
    const token = req.cookies?.campus_token;
    if (!token) return res.status(401).json({ error: "Please log in" });

    const payload = authService.verifySessionToken(token);
    if (!mongoose.isValidObjectId(payload.id))
      return res.status(401).json({ error: "Invalid session" });

    const user = await authService.findUserById(payload.id);

    if (!user) return res.status(401).json({ error: "Invalid session" });
    if (user.role !== "admin")
      return res.status(403).json({ error: "Administrators only" });

    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Invalid session" });
  }
}

async function authenticateStudentRequests(req, res, next) {
  try {
    const token = req.cookies?.campus_token;
    const payload = authService.verifySessionToken(token);
    const user = await authService.findUserById(payload.id);

    if (!user || !["student", "faculty"].includes(user.role)) {
      return res.status(403).json({ error: "Access denied" });
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Please log in" });
  }
}

async function authenticatePrinting(req, res, next) {
  try {
    const token = req.cookies?.campus_token;
    const payload = authService.verifySessionToken(token);
    if (!mongoose.isValidObjectId(payload.id)) throw Error("Invalid user");
    const user = await authService.findUserById(payload.id);
    if (!user || !["student", "faculty"].includes(user.role))
      return res.status(403).json({ error: "Access denied" });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Please log in" });
  }
}

module.exports = {
  authenticate,
  authenticateAdminDashboard,
  authenticateAdminRequests,
  authenticateStudentRequests,
  authenticatePrinting
};
