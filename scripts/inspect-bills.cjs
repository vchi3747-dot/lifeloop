const fs = require("fs");
const c = fs.readFileSync("src/routes/index.tsx", "utf8");

// Find the bills section - it's an IIFE inside moneySection === "bills"
const billsSection = c.indexOf('moneySection === "bills" &&');
const billsSectionEnd = c.indexOf("moneySection === 'budget'", billsSection);
const section = c.substring(billsSection, billsSectionEnd);

console.log(section);
