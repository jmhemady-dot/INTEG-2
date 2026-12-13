const mongoose = require("mongoose");
const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const PrintRequest = require("../models/PrintRequest");
const { paperSizeValues } = require("../config/paperSizes");

const folder = path.resolve(__dirname, "../private-uploads");

const allowed = {
  ".pdf": ["application/pdf"],
  ".doc": ["application/msword", "application/octet-stream"],
  ".docx": ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/zip"],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".png": ["image/png"]
};

function validSignature(file, ext) {
  const b = file.buffer;
  if (ext === ".pdf") return b.subarray(0, 5).toString() === "%PDF-";
  if (ext === ".jpg" || ext === ".jpeg")
    return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (ext === ".png")
    return b.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"));
  if (ext === ".docx")
    return b.subarray(0, 4).equals(Buffer.from("504b0304", "hex"));
  if (ext === ".doc")
    return b.subarray(0, 8).equals(Buffer.from("d0cf11e0a1b11ae1", "hex"));
  return false;
}

async function submitPrintRequest(userId, file, options) {
  let savedPath;
  try {
    if (!file) return { error: "Select a document" };

    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed[ext] ||
        !allowed[ext].includes(file.mimetype) ||
        !validSignature(file, ext)) {
      return { error: "Unsupported or invalid document" };
    }

    const copies = Number(options.copies);
    const pages = Number(options.pages);
    const paper_size = options.paper_size;
    const color_mode = options.color_mode;
    const print_type = options.print_type;
    const orientation = options.orientation;

    if (!Number.isInteger(copies) || copies < 1 || copies > 100 ||
        !Number.isInteger(pages) || pages < 1 || pages > 1000 ||
        !paperSizeValues.includes(paper_size) ||
        !["Black and White", "Colored"].includes(color_mode) ||
        !["Single-sided", "Double-sided"].includes(print_type) ||
        !["Portrait", "Landscape"].includes(orientation)) {
      return { error: "Invalid printing options" };
    }

    const estimated_cost = copies * pages * (color_mode === "Colored" ? 5 : 1);

    const counter = await mongoose.connection.collection("counters")
      .findOneAndUpdate(
        { _id: "printQueue" },
        { $inc: { value: 1 } },
        { upsert: true, returnDocument: "after" }
      );

    const queue_number = counter.value;

    await fs.mkdir(folder, { recursive: true });
    const storedName = crypto.randomUUID() + ext;
    savedPath = path.join(folder, storedName);
    await fs.writeFile(savedPath, file.buffer, { flag: "wx" });

    const request = await PrintRequest.create({
      user_id: userId,
      filename: path.basename(file.originalname),
      file_path: storedName,
      copies,
      pages,
      paper_size,
      color_mode,
      print_type,
      orientation,
      estimated_cost,
      queue_number,
      status: "Pending"
    });

    return { id: request._id, queue_number, estimated_cost };
  } catch (err) {
    if (savedPath) await fs.unlink(savedPath).catch(() => {});
    throw err;
  }
}

module.exports = { submitPrintRequest };
