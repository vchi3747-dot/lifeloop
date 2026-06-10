const fs = require("fs");
const p = require("path");
const fp = p.join(__dirname, "..", "src", "routes", "index.tsx");
let c = fs.readFileSync(fp, "utf8");

// Check if ProfilePanel is already in the JSX (not just imports)
let firstImport = c.indexOf('import { ProfilePanel }');
let secondUse = c.indexOf('ProfilePanel', firstImport + 20);

if (secondUse > 0) {
  console.log("ProfilePanel already used in JSX. No change needed.");
  process.exit(0);
}

// Insert ProfilePanel inside the content div, after the money section
// Find the money section end
let moneyStart = c.indexOf('activeTab === "money"');
let sectionEnd = c.indexOf('          </section>)}', moneyStart); 
let afterSectionIdx = sectionEnd + '          </section>)}'.length;

// Find the closing </div> of the content div
let contentDivEnd = c.indexOf('        </div>\n      </section>\n\n      <nav', afterSectionIdx);
if (contentDivEnd < 0) {
  contentDivEnd = c.indexOf('        </div>\r\n      </section>\r\n\r\n      <nav', afterSectionIdx);
}

if (contentDivEnd < 0) {
  console.error("Could not find content div end");
  process.exit(1);
}

const insertContent = `\n          {activeTab === "profile" && (\n            <ProfilePanel />\n          )}\n`;

c = c.slice(0, contentDivEnd) + insertContent + c.slice(contentDivEnd);

// Write back
let origLen = c.length;
fs.writeFileSync(fp, c, "utf8");
console.log("ProfilePanel added to JSX. File size:", origLen, "chars");
