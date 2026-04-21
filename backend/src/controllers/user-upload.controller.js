const { extractUsersFromUpload } = require("../services/user-upload.service");

const uploadUsers = async (req, res) => {
  try {
    const { fileName, contentBase64 } = req.body;
    const result = await extractUsersFromUpload({ fileName, contentBase64 });
    res.json(result);
  } catch (error) {
    res.status(error.status || 500).json({
      error: error.message || "Failed to upload users",
      details: error.details,
    });
  }
};

module.exports = { uploadUsers };
