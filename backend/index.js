require("dotenv").config();
const app = require("./src/app");
const { hydrateScheduler } = require("./src/services/schedule.service");

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

hydrateScheduler().catch((error) => {
  console.error("FAILED TO HYDRATE SCHEDULER:", error.message);
});
