import { readFileSync, writeFileSync } from "fs";
const path = "D:\\LifeInLoop\\lifeloop\\src\\routes\\index.tsx";
let content = readFileSync(path, "utf8");

// Find the pattern: expenses IIFE followed by an extra </div> then </CollapsibleContent>
// Pattern 1: the extra </div> between the expenses IIFE closing and </CollapsibleContent>
const extraDivPattern = `                                })()}
                              </div>
                            </CollapsibleContent>`;

const fixedPattern = `                                })()}
                            </CollapsibleContent>`;

if (content.includes(extraDivPattern)) {
  content = content.replace(extraDivPattern, fixedPattern);
  writeFileSync(path, content, "utf8");
  console.log("Fixed extra </div>");
} else {
  console.log("Pattern not found as expected");
  // Try with different whitespace
  const altPattern = `                                })()}
                              </div>
                            </CollapsibleContent>`;
  const altFixed = `                                })()}
                            </CollapsibleContent>`;
  
  // Try to find any variation
  const idx = content.indexOf("})()}\n                              </div>\n                            </CollapsibleContent>");
  if (idx >= 0) {
    console.log("Found at index:", idx);
    const before = content.slice(0, idx + 6); // after })()}
    const after = content.slice(content.indexOf("</CollapsibleContent>", idx));
    content = before + "\n" + after;
    writeFileSync(path, content, "utf8");
    console.log("Fixed via index method");
  } else {
    console.log("Could not find the pattern. Checking for alternative structures...");
    // Try finding any area with double </div> before </CollapsibleContent>
    const allCollapsibleContentCloses = [...content.matchAll(/<\/CollapsibleContent>/g)];
    console.log(`Found ${allCollapsibleContentCloses.length} </CollapsibleContent> occurrences`);
  }
}
