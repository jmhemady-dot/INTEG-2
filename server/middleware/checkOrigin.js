function checkOrigin(req, res, next) {
  const allowed = process.env.CLIENT_URL || "http://localhost:5173";
  if (req.get("Origin") !== allowed)
    return res.status(403).json({ error: "Invalid request origin" });
  next();
}

module.exports = checkOrigin;
