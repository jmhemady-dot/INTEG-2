const path = require("path");
const fs = require("fs/promises");
const User = require("../models/User");
const PrintRequest = require("../models/PrintRequest");

async function listRequests(searchQuery, order) {
  const search = String(searchQuery || "").trim().slice(0, 100);
  const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const pipeline = [
    {
      $lookup: {
        from: User.collection.name,
        localField: "user_id",
        foreignField: "_id",
        as: "student"
      }
    },
    { $unwind: { path: "$student", preserveNullAndEmptyArrays: true } }
  ];

  if (search) {
    pipeline.push({
      $match: {
        $or: [
          { filename: { $regex: escaped, $options: "i" } },
          { "student.fullname": { $regex: escaped, $options: "i" } },
          ...(Number.isSafeInteger(Number(search)) && search !== ""
            ? [{ queue_number: Number(search) }] : [])
        ]
      }
    });
  }

  pipeline.push(
    { $sort: order === "recent" ? { createdAt: -1, _id: -1 } : { queue_number: 1 } },
    { $limit: 200 },
    {
      $project: {
        filename: 1,
        pages: 1,
        copies: 1,
        estimated_cost: 1,
        status: 1,
        queue_number: 1,
        createdAt: 1,
        fullname: "$student.fullname",
        updatedAt: 1,
        paper_size: 1,
        color_mode: 1,
        print_type: 1,
        orientation: 1,
        email: "$student.email",
        student_id: "$student.student_id"
      }
    }
  );

  const requests = await PrintRequest.aggregate(pipeline);
  return { requests, limited: requests.length === 200 };
}

async function updateRequestStatus(id, status) {
  return PrintRequest.findByIdAndUpdate(
    id,
    { $set: { status } },
    { new: true, runValidators: true }
  );
}

async function getRequestDownload(id) {
  const request = await PrintRequest.findById(id).lean();
  if (!request)
    return { error: "requestNotFound" };

  const stored = request.file_path;
  if (typeof stored !== "string" ||
      !/^[a-f0-9-]{36}\.(pdf|doc|docx|jpg|jpeg|png)$/i.test(stored)) {
    return { error: "fileUnavailable" };
  }

  const directory = path.resolve(__dirname, "../private-uploads");
  const file = path.resolve(directory, stored);
  if (path.dirname(file) !== directory)
    return { error: "invalidFilePath" };

  await fs.access(file);

  const ext = path.extname(stored).toLowerCase();
  const mimes = {
    ".pdf": "application/pdf",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png"
  };

  const original = path.basename(
    String(request.filename || "document").replace(/\\/g, "/")
  ).replace(/[\r\n"]/g, "_");

  return { file, ext, original, mime: mimes[ext] };
}

module.exports = { listRequests, updateRequestStatus, getRequestDownload };
