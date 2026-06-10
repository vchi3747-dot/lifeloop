const fs = require("fs");
const c = fs.readFileSync("src/routes/index.tsx", "utf8");

// Find where the first actual import starts
const idx = c.indexOf('import { createFileRoute');
if (idx > 0) {
  const cleaned = c.substring(idx);
  fs.writeFileSync("src/routes/index.tsx", cleaned, "utf8");
  console.log("Removed " + idx + " chars of misplaced content from top");
} else {
  console.log("File starts clean, no fix needed");
}
