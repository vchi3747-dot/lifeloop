import { readFileSync, writeFileSync } from "fs";

const path = "D:\\LifeInLoop\\lifeloop\\src\\routes\\index.tsx";
let content = readFileSync(path, "utf8");

// Split into lines
const lines = content.split(/\r?\n/);

// Find the current state of the data section - look for the new data lines
// We need to find the `const barColor = ...` line and add periodKey/planned after it
let pctLineIdx = -1;
let barColorLineIdx = -1;

for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  if (l.includes("const pct = totalIncome > 0")) {
    pctLineIdx = i;
  }
  if (l.includes("const barColor = pct < 60")) {
    barColorLineIdx = i;
  }
}

console.log("pctLineIdx:", pctLineIdx, "barColorLineIdx:", barColorLineIdx);

// Check if periodKey already exists
let hasPeriodKey = false;
let hasPlanned = false;
for (let i = Math.max(0, barColorLineIdx - 5); i < barColorLineIdx + 10 && i < lines.length; i++) {
  if (lines[i].includes("const periodKey =")) hasPeriodKey = true;
  if (lines[i].includes("const planned =")) hasPlanned = true;
}

console.log("Has periodKey:", hasPeriodKey, "Has planned:", hasPlanned);

if (barColorLineIdx >= 0 && !hasPeriodKey && !hasPlanned) {
  // Insert periodKey and planned lines after barColor
  const newLines = [
    '  const periodKey = view === "year" ? "yearly" : "monthly";',
    '  const planned = (budgets as any[]).filter((b) => (b.period ?? "monthly") === periodKey).reduce((s, b) => s + (b.planned || 0), 0);',
  ];
  lines.splice(barColorLineIdx + 1, 0, ...newLines);
  console.log("Added periodKey and planned lines");
} else if (barColorLineIdx >= 0 && hasPeriodKey) {
  console.log("periodKey already exists, no change needed");
} else {
  console.log("Could not find barColor line to insert after");
}

// Also remove the unused `const total = ...` line if it exists
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes("const total = currentExpenses.reduce") && !lines[i].includes("totalIncome") && !lines[i].includes("totalExpenses")) {
    // Check if it's the OLD total line (the one before totalIncome/totalExpenses)
    const nextLine = lines[i + 1];
    if (nextLine && nextLine.includes("totalIncome")) {
      // Keep it, it's the first line of the new block
      console.log("Found total line as part of new block, keeping");
    } else {
      // This might be a duplicate/redundant total line
      console.log("Found potential unused total at line", i, "- not removing for safety");
    }
  }
}

content = lines.join("\n");
writeFileSync(path, content, "utf8");
console.log("File saved");
