const fs = require("fs");
const path = require("path");

const filePath = path.join(__dirname, "..", "src", "routes", "index.tsx");
let c = fs.readFileSync(filePath, "utf8");
let changes = 0;

// 1. Add `User` to the lucide-react import
const lucideImportOld = 'import { LayoutDashboard, ListChecks, AlarmClock, Heart, CalendarDays, Bell, X, Wallet, MessageCircle, Trash2, ChevronDown } from "lucide-react"';
const lucideImportNew = 'import { LayoutDashboard, ListChecks, AlarmClock, Heart, CalendarDays, Bell, X, Wallet, MessageCircle, Trash2, ChevronDown, User } from "lucide-react"';
if (c.includes(lucideImportOld)) {
  c = c.replace(lucideImportOld, lucideImportNew);
  console.log("✓ Added `User` to lucide-react import");
  changes++;
} else if (c.includes("User") && c.includes('"lucide-react"')) {
  console.log("✓ `User` already in import");
} else {
  console.log("✗ Could not find lucide-react import line");
}

// 2. Remove the stale `activeTab === "calendar"` block (now in LifePanel)
// Find the full calendar block
const calendarBlockStart = c.indexOf('\n          {activeTab === "calendar" && (() => {');
if (calendarBlockStart < 0) {
  // Try with \r\n
  const idxCRLF = c.indexOf('\r\n          {activeTab === "calendar" && (() => {');
  if (idxCRLF >= 0) {
    // Find the closing of this block (it's a self-contained IIFE)
    // Pattern: })()}\n\n\n        </div>\n      </section>
    const blockContent = c.slice(idxCRLF);
    const closingIIFE = blockContent.indexOf("})()");
    if (closingIIFE >= 0) {
      // Find the section close after the IIFE
      const afterIIFE = blockContent.slice(closingIIFE + 5);
      const sectionClose = afterIIFE.indexOf("</section>");
      if (sectionClose >= 0) {
        const blockEnd = idxCRLF + closingIIFE + 5 + sectionClose + "</section>".length;
        const blockContent_removed = c.slice(idxCRLF, blockEnd);
        console.log("Found calendar block:", JSON.stringify(blockContent_removed.slice(0, 100)) + "...");
        c = c.slice(0, idxCRLF) + c.slice(blockEnd);
        console.log("✓ Removed stale calendar tab block");
        changes++;
      }
    }
  }
} else {
  // LF version
  const blockContent = c.slice(calendarBlockStart);
  const closingIIFE = blockContent.indexOf("})()");
  if (closingIIFE >= 0) {
    const afterIIFE = blockContent.slice(closingIIFE + 5);
    const sectionClose = afterIIFE.indexOf("</section>");
    if (sectionClose >= 0) {
      const blockEnd = calendarBlockStart + closingIIFE + 5 + sectionClose + "</section>".length;
      const blockContent_removed = c.slice(calendarBlockStart, blockEnd);
      console.log("Found calendar block:", JSON.stringify(blockContent_removed.slice(0, 100)) + "...");
      c = c.slice(0, calendarBlockStart) + c.slice(blockEnd);
      console.log("✓ Removed stale calendar tab block");
      changes++;
    }
  }
}

// 3. Also remove stale icon imports if they're truly unused
// ListChecks, AlarmClock, CalendarDays may still be used elsewhere. Let's check.
// Actually, let's keep them for now and handle in a separate step.

if (changes > 0) {
  fs.writeFileSync(filePath, c, "utf8");
  console.log(`\nDone! ${changes} change(s) applied to index.tsx`);
} else {
  console.log("\nNo changes were needed for index.tsx");
}
