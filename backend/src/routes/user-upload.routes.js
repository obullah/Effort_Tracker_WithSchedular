const express = require("express");

const { uploadUsers } = require("../controllers/user-upload.controller");

const router = express.Router();

router.post("/", uploadUsers);

module.exports = router;
