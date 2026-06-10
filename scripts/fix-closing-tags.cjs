const fs = require("fs");
const path = require("path");

const filePath = path.join(__dirname, "..", "src", "routes", "index.tsx");
let c = fs.readFileSync(filePath, "utf8");

// Find the pattern: right before ProfilePanel we need to add: </div>\n      </section>
const profilePattern = '          {activeTab === "profile" && (\r\n            <ProfilePanel />\r\n          )}\r\n\r\n      <nav';

// The closing tags that were removed: </div>\n      </section>\n
const closingTags = '        </div>\r\n      </section>\r\n\r\n';

// Insert closing tags before the profile tab section
const newProfileSection = closingTags + '          {activeTab === "profile" && (\r\n            <ProfilePanel />\r\n          )}\r\n\r\n      <nav';

if (c.includes(profilePattern)) {
  c = c.replace(profilePattern, newProfileSection);
  fs.writeFileSync(filePath, c, "utf8");
  console.log("✓ Added missing closing </div> and </section> before ProfilePanel");
} else {
  console.log("✗ Could not find profile pattern");
  // Try LF-only version
  const profilePatternLF = '          {activeTab === "profile" && (\n            <ProfilePanel />\n          )}\n\n      <nav';
  if (c.includes(profilePatternLF)) {
    const closingTagsLF = '        </div>\n      </section>\n\n';
    const newProfileSectionLF = closingTagsLF + '          {activeTab === "profile" && (\n            <ProfilePanel />\n          )}\n\n      <nav';
    c = c.replace(profilePatternLF, newProfileSectionLF);
    fs.writeFileSync(filePath, c, "utf8");
    console.log("✓ Added missing closing </div> and </section> before ProfilePanel (LF)");
  } else {
    console.log("✗ Pattern not found. Checking context...");
    const navIdx = c.indexOf('aria-label="Bottom navigation"');
    if (navIdx >= 0) {
      const context = c.slice(Math.max(0, navIdx - 100), navIdx + 50);
      console.log("Context before nav:", JSON.stringify(context));
    }
  }
}
