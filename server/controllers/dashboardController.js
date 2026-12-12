const mongoose = require("mongoose");
const authService = require("../services/authService");
const dashboardService = require("../services/dashboardService");

async function getStudentDashboard(req, res) {
  try {
    const token = req.cookies?.campus_token;
    if (!token || !process.env.JWT_SECRET) return res.status(401).json({ error: 'Unauthorized' });
    const payload = authService.verifySessionToken(token);
    if (!mongoose.isValidObjectId(payload.id)) return res.status(401).json({ error: 'Unauthorized' });
    const user = await authService.findUserById(payload.id).lean();
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!['student', 'faculty', 'admin'].includes(user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const data = await dashboardService.getStudentDashboard(user);
    if (user.role !== 'admin') res.set('Cache-Control', 'no-store');
    return res.json(data);
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Invalid session' });
    }
    console.error('Dashboard error:', err.message);
    return res.status(500).json({ error: 'Unable to load dashboard' });
  }
}

module.exports = { getStudentDashboard };
