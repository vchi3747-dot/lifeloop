const fs = require("fs");
const path = require("path");

const filePath = path.join(__dirname, "..", "src", "routes", "index.tsx");
let c = fs.readFileSync(filePath, "utf8");
let count = 0;

// Fix patterns: `Srv({ data: patch })` -> `Srv(patch)`
const patterns = [
  { old: 'updateExpenseSrv({ data: patch })', new: 'updateExpenseSrv(patch)' },
  { old: 'updateBillSrv({ data: patch })', new: 'updateBillSrv(patch)' },
  { old: 'updateBudgetSrv({ data: patch })', new: 'updateBudgetSrv(patch)' },
  { old: 'updateEmergencySrv({ data: patch })', new: 'updateEmergencySrv(patch)' },
  { old: 'updateEmiSrv({ data: patch })', new: 'updateEmiSrv(patch)' },
];

for (const { old, new: replacement } of patterns) {
  // Try with \r\n and various whitespace
  const escapedOld = old.replace(/ /g, '\\s*');
  const regex = new RegExp(escapedOld, 'g');
  const matches = c.match(regex);
  if (matches) {
    c = c.replace(regex, replacement);
    count += matches.length;
    console.log(`Fixed ${matches.length} occurrences of ${old}`);
  }
}

// Also check for any remaining `({ data: ` patterns with variable names
let idx = 0;
let remaining = 0;
while ((idx = c.indexOf('({ data: ', idx)) >= 0) {
  // Check if the character before `(` is not from a const declaration
  const before = c[idx - 1];
  const context = c.slice(idx, idx + 50).replace(/\r?\n/g, ' ');
  // Skip if it's `const { data:` destructuring
  if (context.includes('const') || context.includes('} =')) {
    idx++;
    continue;
  }
  // Check what comes after `data: `
  const afterData = c.slice(idx + 8, idx + 30);
  // If it's not `{` (an object literal), it's a variable name
  if (afterData.trim()[0] !== '{') {
    console.log('REMAINING: ' + context);
    remaining++;
  }
  idx++;
}

console.log(`\nTotal patterns fixed: ${count}`);
console.log(`Remaining suspicious patterns: ${remaining}`);
fs.writeFileSync(filePath, c, "utf8");
