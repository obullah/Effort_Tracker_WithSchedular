const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");
const { promisify } = require("util");

const execFileAsync = promisify(execFile);

const PYTHON_CANDIDATES = [
  process.env.PYTHON_EXECUTABLE,
  "/Users/obaidullah/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3",
  "python3",
].filter(Boolean);

const SCRIPT_PATH = path.join(__dirname, "../scripts/extract_users.py");
const SUPPORTED_EXTENSIONS = new Set([".xlsx", ".xlsm", ".csv", ".tsv"]);

const parseBase64Payload = (contentBase64) => {
  const payload = String(contentBase64 || "").replace(/^data:.*;base64,/, "");

  if (!payload) {
    const error = new Error("Uploaded file content is empty");
    error.status = 400;
    throw error;
  }

  return Buffer.from(payload, "base64");
};

const getSafeExtension = (fileName) => {
  const extension = path.extname(fileName || "").toLowerCase();

  if (!SUPPORTED_EXTENSIONS.has(extension)) {
    const error = new Error("Only .xlsx, .xlsm, .csv, and .tsv files are supported");
    error.status = 400;
    throw error;
  }

  return extension;
};

const pickPythonCommand = async () => {
  for (const command of PYTHON_CANDIDATES) {
    try {
      await execFileAsync(command, ["--version"]);
      return command;
    } catch {
      continue;
    }
  }

  const error = new Error("Python runtime for spreadsheet parsing is not available");
  error.status = 500;
  throw error;
};

const extractUsersFromUpload = async ({ fileName, contentBase64 }) => {
  const extension = getSafeExtension(fileName);
  const fileBuffer = parseBase64Payload(contentBase64);
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "effort-users-"));
  const tempFilePath = path.join(tempDir, `users${extension}`);

  try {
    await fs.writeFile(tempFilePath, fileBuffer);

    const pythonCommand = await pickPythonCommand();
    const { stdout } = await execFileAsync(pythonCommand, [SCRIPT_PATH, tempFilePath]);
    const parsed = JSON.parse(stdout);

    return {
      users: parsed.users || [],
      count: parsed.count || 0,
      sourceFileName: fileName,
    };
  } catch (error) {
    if (!error.status) {
      error.status = 500;
    }

    if (!error.message || error.message === "Command failed") {
      error.message = "Failed to parse uploaded user sheet";
    }

    throw error;
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
};

module.exports = { extractUsersFromUpload };
