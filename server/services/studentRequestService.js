const mongoose = require("mongoose");
const PrintRequest = require("../models/PrintRequest");

async function getQueue(userId, requestId) {
  const active = await PrintRequest.find({
    user_id: userId,
    status: { $ne: "Completed" }
  }).select("-file_path").sort({ queue_number: -1 }).lean();

  const selected = active.find(
    r => String(r._id) === String(requestId)
  ) || active[0] || null;

  if (!selected) {
    return {
      requests: [], selected: null,
      ahead: 0, totalQueue: 0, estimate: 0
    };
  }

  const ahead = await PrintRequest.countDocuments({
    queue_number: { $lt: selected.queue_number },
    status: { $nin: ["Completed", "Ready for Pickup"] }
  });

  const totalQueue = await PrintRequest.countDocuments({
    status: { $nin: ["Completed", "Ready for Pickup"] }
  });

  return {
    requests: active,
    selected,
    ahead,
    totalQueue,
    estimate: ahead * 2
  };
}

async function getHistory(userId, searchQuery) {
  const userFilter = { user_id: userId };
  const search = String(searchQuery || "").trim().slice(0, 100);
  const filter = { ...userFilter };

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.filename = { $regex: escaped, $options: "i" };
  }

  const [requests, total, completed, totals] = await Promise.all([
    PrintRequest.find(filter).select("-file_path")
      .sort({ createdAt: -1, _id: -1 }).limit(500).lean(),
    PrintRequest.countDocuments(userFilter),
    PrintRequest.countDocuments({
      ...userFilter, status: "Completed"
    }),
    PrintRequest.aggregate([
      { $match: { user_id: new mongoose.Types.ObjectId(userId) } },
      { $group: {
        _id: null,
        pages: { $sum: "$pages" },
        cost: { $sum: "$estimated_cost" }
      }}
    ])
  ]);

  return {
    requests,
    stats: {
      total,
      completed,
      pages: totals[0]?.pages || 0,
      cost: totals[0]?.cost || 0
    },
    limited: requests.length === 500
  };
}

module.exports = { getQueue, getHistory };
