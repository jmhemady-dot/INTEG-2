const mongoose = require("mongoose");
const PrintRequest = require("../models/PrintRequest");

async function getStudentDashboard(user) {
  if (user.role === 'admin') {
    return {
      user: { fullname: user.fullname, role: user.role },
      stats: { pending: 0, total: 0, completed: 0 },
      latestQueueNumber: null,
      recent: [],
      preview: true
    };
  }

  const owner = new mongoose.Types.ObjectId(user._id);
  const [total, pending, completed, recent] = await Promise.all([
    PrintRequest.countDocuments({ user_id: owner }),
    PrintRequest.countDocuments({ user_id: owner, status: 'Pending' }),
    PrintRequest.countDocuments({ user_id: owner, status: 'Completed' }),
    PrintRequest.find({ user_id: owner })
      .sort({ createdAt: -1, _id: -1 })
      .limit(5)
      .select('filename status queue_number createdAt')
      .lean()
  ]);
  const last = await PrintRequest.findOne({ user_id: owner })
    .sort({ createdAt: -1, _id: -1 })
    .select('queue_number')
    .lean();

  return {
    user: { fullname: user.fullname, role: user.role },
    stats: { pending, total, completed },
    latestQueueNumber: last?.queue_number ?? null,
    recent: recent.map(r => ({
      id: r._id.toString(),
      filename: r.filename,
      status: r.status,
      queueNumber: r.queue_number,
      createdAt: r.createdAt
    }))
  };
}

module.exports = { getStudentDashboard };
