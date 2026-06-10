const fs = require("fs");
const content = fs.readFileSync("src/routes/index.tsx", "utf8");

let result = content;
let changes = [];

// 1. Remove misplaced emergency fund pencil from bills section (line ~1868)
// This is the Pencil that references setEditingEmergency but is NOT in emergency.map
const misplacedEmergPencil = `<Pencil
                              className="h-3.5 w-3.5 cursor-pointer text-muted-foreground hover:text-ambient"
                              onClick={() => { setEditingEmergency({ id: e.id, kind: e.kind, holderLabel: e.holder, amount: e.amount, target: e.target, whereHeld: e.whereHeld, withdrawDays: e.withdrawDays, claimDate: e.claimDate, policyNumber: e.policyNumber, note: e.note }); setSavingsDialogOpen(true); }}
                            />
                            <DeleteButton`;

const replacementPlainBtn = `<DeleteButton`;

if (result.includes(misplacedEmergPencil)) {
  result = result.replace(misplacedEmergPencil, replacementPlainBtn);
  changes.push("Removed misplaced emergency fund pencil from bills");
}

// 2. Remove duplicate EMI pencil (keep only one)
// Find the pattern: Pencil EMI + DeleteButton and check if it appears twice
const emiPencilPattern = `<Pencil
                                className="h-3.5 w-3.5 cursor-pointer text-muted-foreground hover:text-ambient"
                                onClick={() => { setEditingEmi({ id: e.id, title: e.title, monthly: e.monthly, remainingMonths: e.remaining, nextDue: e.nextDue, ownerLabel: e.owner, frequency: e.frequency }); setEmiDialogOpen(true); }}
                              />
                              <DeleteButton onConfirm={() => removeEmi(e.id)} label="Delete" />`;

// Count occurrences
const matches = result.match(new RegExp(emiPencilPattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'));
if (matches && matches.length > 1) {
  // Keep only the LAST occurrence (remove the first one)
  const firstIdx = result.indexOf(emiPencilPattern);
  const nextIdx = result.indexOf(emiPencilPattern, firstIdx + 1);
  if (nextIdx > 0) {
    // Remove the first occurrence (replace with just the DeleteButton part)
    const firstBlock = result.substring(firstIdx, firstIdx + emiPencilPattern.length);
    const justDeleteBtn = `                              <DeleteButton onConfirm={() => removeEmi(e.id)} label="Delete" />`;
    result = result.replace(firstBlock, justDeleteBtn);
    changes.push("Removed duplicate EMI pencil");
  }
}

// 3. Add emergency fund pencil in the correct place
// Find the DeleteButton with label="Delete emergency fund"
const emergDeletePattern = `<DeleteButton
                              onConfirm={() => removeEmergency(e.id)}
                              label="Delete emergency fund"
                            />`;

const pencilEmergBlock = `<Pencil
                              className="h-3.5 w-3.5 cursor-pointer text-muted-foreground hover:text-ambient"
                              onClick={() => { setEditingEmergency({ id: e.id, kind: e.kind, holderLabel: e.holder, amount: e.amount, target: e.target, whereHeld: e.whereHeld, withdrawDays: e.withdrawDays, claimDate: e.claimDate, policyNumber: e.policyNumber, note: e.note }); setSavingsDialogOpen(true); }}
                            />
                            <DeleteButton
                              onConfirm={() => removeEmergency(e.id)}
                              label="Delete emergency fund"
                            />`;

if (result.includes(emergDeletePattern)) {
  result = result.replace(emergDeletePattern, pencilEmergBlock);
  changes.push("Added pencil before emergency fund delete button");
}

fs.writeFileSync("src/routes/index.tsx", result, "utf8");
console.log(changes.join("\n"));
