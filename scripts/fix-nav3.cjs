const fs = require("fs");
const path = require("path");

const filePath = path.join(__dirname, "..", "src", "routes", "index.tsx");
let c = fs.readFileSync(filePath, "utf8");

// Find the pattern: extra closing tags before nav
// The current section around the issue:
// ... })()}\n\n\n        </div>\n      </section>\n        </div>\n      </section>\n\n      <nav

// Target: Replace the extra close + add ProfilePanel
// Old: </section>\n        </div>\n      </section>\n\n      <nav
// New: </section>\n\n          {activeTab === "profile" && (\n            <ProfilePanel />\n          )}\n\n      <nav

const oldPattern = '</section>\n        </div>\n      </section>\n\n      <nav';
const newPattern = '</section>\n\n          {activeTab === "profile" && (\n            <ProfilePanel />\n          )}\n\n      <nav';

// Try \r\n version first
const oldPatternCRLF = '</section>\r\n        </div>\r\n      </section>\r\n\r\n      <nav';
const newPatternCRLF = '</section>\r\n\r\n          {activeTab === "profile" && (\r\n            <ProfilePanel />\r\n          )}\r\n\r\n      <nav';

let idx = c.indexOf(oldPatternCRLF);
if (idx >= 0) {
  console.log("Found pattern with CRLF at", idx);
  c = c.slice(0, idx) + newPatternCRLF + c.slice(idx + oldPatternCRLF.length);
  fs.writeFileSync(filePath, c, "utf8");
  console.log("Fixed successfully!");
} else {
  idx = c.indexOf(oldPattern);
  if (idx >= 0) {
    console.log("Found pattern with LF at", idx);
    c = c.slice(0, idx) + newPattern + c.slice(idx + oldPattern.length);
    fs.writeFileSync(filePath, c, "utf8");
    console.log("Fixed successfully!");
  } else {
    console.log("Pattern not found.");
    // Let's search more broadly
    const navIdx = c.indexOf('aria-label="Bottom navigation"');
    console.log("Nav at:", navIdx);
    const contextStart = Math.max(0, navIdx - 300);
    console.log("Context:", JSON.stringify(c.slice(contextStart, navIdx + 50)));
  }
}
