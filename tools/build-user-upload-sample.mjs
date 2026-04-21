import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outputPath = path.resolve(
  __dirname,
  "../jira-time-tracker/public/user-upload-sample.xlsx"
);

const workbook = Workbook.create();
const sheet = workbook.worksheets.add("Users");

sheet.getRange("A1:C5").values = [
  ["User Name", "Email", "Notes"],
  ["Obaid Ullah", "obaidullah.14051995@gmail.com", "Example row"],
  ["Jane Doe", "jane.doe@example.com", "Add your team members here"],
  ["John Smith", "john.smith@example.com", ""],
  ["", "", ""],
];

sheet.getRange("A1:C1").format.fill.color = "#0f766e";
sheet.getRange("A1:C1").format.font.color = "#ffffff";
sheet.getRange("A1:C1").format.font.bold = true;
sheet.getRange("A1:C5").format.wrapText = true;
sheet.getRange("A2:B5").format.numberFormat = "@";
sheet.getRange("A:A").format.columnWidth = 24;
sheet.getRange("B:B").format.columnWidth = 32;
sheet.getRange("C:C").format.columnWidth = 28;
sheet.freezePanes.freezeRows(1);

await fs.mkdir(path.dirname(outputPath), { recursive: true });
const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);

console.log(outputPath);
