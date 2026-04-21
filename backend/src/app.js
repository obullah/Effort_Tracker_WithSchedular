const express = require("express");
const cors = require("cors");

const reportRoutes = require("./routes/report.routes");
const scheduleRoutes = require("./routes/schedule.routes");
const userUploadRoutes = require("./routes/user-upload.routes");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

app.use("/api/report", reportRoutes);
app.use("/api/schedule", scheduleRoutes);
app.use("/api/users/upload", userUploadRoutes);

module.exports = app;
