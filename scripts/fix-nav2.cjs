const fs = require("fs");
const path = require("path");

const filePath = path.join(__dirname, "..", "src", "routes", "index.tsx");
let c = fs.readFileSync(filePath, "utf8");

// 1. Remove the extra closing tags (the second </div>\n</section> before <nav)
// The correct pattern is: calendar section closes once, then we need profile section, then <nav>
// Find the pattern:         </div>\n      </section>\n\n        </div>\n      </section>\n\n      <nav
// The extra closing tags are between the calendar section and the nav

// Let's find the nav element to anchor our fix
const navIdx = c.indexOf('aria-label="Bottom navigation"');
console.log("Nav found at:", navIdx);

// Go backwards from nav to find the double close
const beforeNav = c.slice(Math.max(0, navIdx - 200), navIdx);
console.log("Before nav:", JSON.stringify(beforeNav));

// The section before nav should end with:
// Calendar section closing:       </div>\n      </section>\n
// Then profile section OR directly nav

// Let's find the section close tags before nav
const lastSectionClose = c.lastIndexOf("</section>", navIdx);
console.log("Last section close at:", lastSectionClose);
console.log("Context before section close:", JSON.stringify(c.slice(Math.max(0, lastSectionClose - 100), lastSectionClose + 50)));

// Find the section close before that
const secondLastSectionClose = c.lastIndexOf("</section>", lastSectionClose - 10);
console.log("2nd last section close at:", secondLastSectionClose);
console.log("Context:", JSON.stringify(c.slice(Math.max(0, secondLastSectionClose - 100), secondLastSectionClose + 50)));

// If there are two </section> tags close together, we have a problem
const diff = lastSectionClose - secondLastSectionClose;
console.log("Diff between section closes:", diff);

// Let's find what comes right before the nav
const beforeNavSection = c.slice(lastSectionClose, navIdx);
console.log("Between last section close and nav:", JSON.stringify(beforeNavSection));
