const fs = require("fs");
const path = require("path");

const filePath = path.join(__dirname, "..", "src", "routes", "index.tsx");
let c = fs.readFileSync(filePath, "utf8");

// Find the LifePanel opening tag and add partnerId after myId
const oldPattern = '<LifePanel\r\n              myName={myName}\r\n              partnerName={partnerName}\r\n              coupleId={coupleId}\r\n              myId={auth.user?.id}';
const newPattern = '<LifePanel\r\n              myName={myName}\r\n              partnerName={partnerName}\r\n              coupleId={coupleId}\r\n              myId={auth.user?.id}\r\n              partnerId={me?.partner?.id}';

if (c.includes(oldPattern)) {
  c = c.replace(oldPattern, newPattern);
  fs.writeFileSync(filePath, c, "utf8");
  console.log("✓ Added partnerId to LifePanel");
} else {
  // Try LF version
  const oldPatternLF = '<LifePanel\n              myName={myName}\n              partnerName={partnerName}\n              coupleId={coupleId}\n              myId={auth.user?.id}';
  const newPatternLF = '<LifePanel\n              myName={myName}\n              partnerName={partnerName}\n              coupleId={coupleId}\n              myId={auth.user?.id}\n              partnerId={me?.partner?.id}';
  if (c.includes(oldPatternLF)) {
    c = c.replace(oldPatternLF, newPatternLF);
    fs.writeFileSync(filePath, c, "utf8");
    console.log("✓ Added partnerId to LifePanel (LF)");
  } else {
    console.log("✗ Pattern not found in index.tsx");
    // Debug: find LifePanel
    const idx = c.indexOf("<LifePanel");
    if (idx >= 0) {
      console.log("Found LifePanel at", idx, "context:", JSON.stringify(c.slice(idx, idx+250)));
    }
  }
}
