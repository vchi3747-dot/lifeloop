const fs = require("fs");
const path = require("path");

const filePath = path.join(__dirname, "..", "src", "routes", "index.tsx");
let c = fs.readFileSync(filePath, "utf8");
let count = 0;

// Patch 1: Replace `Fn({ data: {` -> `Fn({`
// The `({ data: {` starts right after the function name. Before it is `Fn` or `Srv` or `2`.
const searchStr = '({ data: {';
const replaceStr = '({';

let idx = 0;
while ((idx = c.indexOf(searchStr, idx)) >= 0) {
  // Check if preceded by a function call - look at the char right before `(`
  // Character before `(` is the last char of the function name
  const charBefore = c[idx - 1];
  // Function names end with 'n' (Fn), 'v' (Srv), or '2' 
  if (charBefore === 'n' || charBefore === 'v' || charBefore === '2') {
    c = c.slice(0, idx) + replaceStr + c.slice(idx + searchStr.length);
    count++;
  } else {
    idx++;
  }
}

// Patch 2: Fix closing `} })` -> `})` (remove the extra `} ` before `})`)
// These appear at the end of the function call: `} })` -> `})`
idx = 0;
while ((idx = c.indexOf('} })', idx)) >= 0) {
  // Only fix if preceded by a closing pattern, like `;` or start of line with whitespace
  // Look back to see if there was a `{ data: {` that we removed (now just `{` + content + `})`)
  // The leftover `} })` happens because original was `{ data: { ... } })`
  // After removing `data: `, we get `{ { ... } })` which after first fix becomes `{ ... } })`
  // Wait no, let me think more carefully...
  // Original: `Fn({ data: { ... } })` 
  // After removing `data: `: `Fn({ { ... } })` - wait, that's wrong
  // Let me re-check my fix...
  
  // Original: `toggleTaskFn({ data: { id, done } })`
  // My fix replaces `({ data: {` with `({`
  // Result: `toggleTaskFn({ id, done } })`
  // The issue: now there's an extra } before the closing )
  // Original closing: ` } })` 
  // After fix: ` } })` still there, but the opening now has only `({`
  // So the result becomes: `toggleTaskFn({ id, done } })` 
  // Which has an extra `}` before `)`
  
  // Wait, I need to be more careful. Let me trace through:
  // Original: `toggleTaskFn({ data: { id, done } })`
  //  - `Fn(` opens the function call
  //  - `{` opens the outer object
  //  - `data: {` opens the inner object  
  //  - `id, done` is the content
  //  - `}` closes the inner object
  //  - `}` closes the outer object  
  //  - `)` closes the function call
  //
  // My fix replaces `({ data: {` with `({`, so:
  // - `Fn({` opens the function call and the object together
  // - `id, done` is the content
  // - `}` closes the object
  // - `}` closes... nothing? This is an extra `}`
  // - `)` closes the function call
  //
  // Wait, the original has TWO `}` at the end: `} })`
  // The first `}` closes the inner `{ ... }` (the data object)
  // The second `}` closes the outer `{ ... }` (the data: wrapper)
  // After removing `data: `, we only have ONE opening `{`, so we only need ONE closing `}`
  // So we need to remove the FIRST `} ` from `} })`
  
  // So `} })` becomes `})`
  c = c.slice(0, idx) + '})' + c.slice(idx + 4);
  count++;
  idx++;
}

fs.writeFileSync(filePath, c, "utf8");
console.log(`Fixed ${count} patterns in index.tsx`);
