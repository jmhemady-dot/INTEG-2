const adminDashboardService = require("../services/adminDashboardService");

async function getAdminDashboard(req, res) {
  try {
    res.json(await adminDashboardService.getAdminDashboard());
  } catch (error) {
    console.error("Admin dashboard:", error.message);
    res.status(500).json({ error: "Unable to load admin dashboard" });
  }
}

module.exports = { getAdminDashboard };
