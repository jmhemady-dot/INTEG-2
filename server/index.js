require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const connectDB = require("./config/db");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true
}));

app.use(express.json());
app.use(require("cookie-parser")());
app.use("/api/admin/dashboard", require("./routes/adminDashboardRoutes"));

app.use("/api/admin/requests", require("./routes/adminRequestRoutes"));
app.use("/api/student", require("./routes/studentRequestRoutes"));
app.use("/api/printing", require("./routes/printingRoutes"));

app.use("/api/dashboard", require("./routes/dashboardRoutes"));
app.use("/api/auth", require("./routes/authRoutes"));

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Campus Prints API is running",
    database: "connected"
  });
});

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Campus Prints API running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();










