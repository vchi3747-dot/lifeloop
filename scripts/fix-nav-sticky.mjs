import { readFileSync, writeFileSync } from "fs";
const path = "D:\\LifeInLoop\\lifeloop\\src\\routes\\index.tsx";
let content = readFileSync(path, "utf8");

// 1. Update parent div classes to include money and life tabs
const parentOld = '<div className={`flex flex-col gap-4 ${activeTab === "chat" ? "flex-1 min-h-0" : ""}`}>';
const parentNew = '<div className={`flex flex-col gap-4 ${activeTab === "chat" || activeTab === "money" || activeTab === "life" ? "flex-1 min-h-0" : ""}`}>';

if (content.includes(parentOld) && !content.includes(parentNew)) {
  content = content.replace(parentOld, parentNew);
  console.log("Updated parent div classes");
} else if (content.includes(parentNew)) {
  console.log("Parent div already updated");
} else {
  console.log("Could not find parent div pattern");
}

// 2. Update money wrapper div
const moneyOld = '<div id="money" className="scroll-mt-28 rise-in flex flex-col gap-4" style={{ animationDelay: "200ms" }}>';
const moneyNew = '<div id="money" className="rise-in flex flex-col min-h-0 overflow-y-auto gap-4" style={{ animationDelay: "200ms" }}>';

if (content.includes(moneyOld)) {
  content = content.replace(moneyOld, moneyNew);
  console.log("Updated money wrapper div");
} else if (content.includes(moneyNew)) {
  console.log("Money wrapper already updated");
} else {
  console.log("Could not find money wrapper pattern");
  // Try without trailing space
  const altOld = '<div id="money" className="scroll-mt-28 rise-in flex flex-col gap-4" style={{ animationDelay: "200ms" }}>';
  if (content.includes(altOld)) {
    content = content.replace(altOld, moneyNew);
    console.log("Updated via alt pattern");
  } else {
    console.log("Still could not find pattern");
  }
}

writeFileSync(path, content, "utf8");
console.log("File saved");
