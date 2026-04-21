const express = require("express");

const {
  createOrUpdateSchedule,
  getSchedule,
  removeSchedule,
  triggerScheduleNow,
} = require("../controllers/schedule.controller");

const router = express.Router();

router.get("/", getSchedule);
router.post("/", createOrUpdateSchedule);
router.post("/run-now", triggerScheduleNow);
router.delete("/", removeSchedule);

module.exports = router;
