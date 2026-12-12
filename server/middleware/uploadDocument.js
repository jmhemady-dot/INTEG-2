const multer = require("multer");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

function uploadDocument(req, res, next) {
  upload.single("document")(req, res, err => {
    if (err) return res.status(400).json({ error: err.message });
    next();
  });
}

module.exports = uploadDocument;
