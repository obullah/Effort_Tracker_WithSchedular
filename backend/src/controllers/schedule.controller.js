const {
  deleteSchedule,
  getScheduleSnapshot,
  runScheduleNow,
  upsertSchedule,
} = require("../services/schedule.service");

const getSchedule = (req, res) => {
  res.json(getScheduleSnapshot());
};

const createOrUpdateSchedule = async (req, res) => {
  try {
    const { users, runAt, windowDays } = req.body;
    const result = await upsertSchedule({ users, runAt, windowDays });

    res.json(result);
  } catch (error) {
    res.status(error.status || 500).json({
      error: error.message || "Failed to save schedule",
      details: error.details,
    });
  }
};

const triggerScheduleNow = async (req, res) => {
  try {
    const result = await runScheduleNow();
    res.json(result);
  } catch (error) {
    res.status(error.status || 500).json({
      error: error.message || "Failed to run schedule",
      details: error.details,
    });
  }
};

const removeSchedule = (req, res) => {
  res.json(deleteSchedule());
};

module.exports = {
  createOrUpdateSchedule,
  getSchedule,
  removeSchedule,
  triggerScheduleNow,
};
