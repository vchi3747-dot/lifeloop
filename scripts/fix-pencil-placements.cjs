const fs = require("fs");
const content = fs.readFileSync("src/routes/index.tsx", "utf8");

const lines = content.split(/\r?\n/);
let result = [];

let i = 0;
while (i < lines.length) {
  const line = lines[i];

  // Remove misplaced pencil from bills section - the one that references setEditingEmergency
  // but is NOT before "Delete emergency fund" label
  if (line.includes('<Pencil') && line.includes('setEditingEmergency')) {
    const nextLine = lines[i + 1] || "";
    // Check if the NEXT DeleteButton is for emergency fund
    const nextNonEmptyIdx = i + 2;
    let isEmergency = false;
    for (let j = i; j < Math.min(i + 10, lines.length); j++) {
      if (lines[j].includes('Delete emergency fund')) {
        isEmergency = true;
        break;
      }
    }
    if (!isEmergency) {
      // This pencil is misplaced (in bills section) - skip it
      // The Pencil block spans about 5 lines including the /> closing
      // Skip lines until we find "/>" and the following DeleteButton
      console.log("Removing misplaced Pencil at line", i + 1);
      let endIdx = i;
      while (endIdx < lines.length && !lines[endIdx].includes("/>")) {
        endIdx++;
      }
      // After "/>", skip the DeleteButton that follows
      if (endIdx + 1 < lines.length && lines[endIdx + 1].includes('<DeleteButton')) {
        let deleteEnd = endIdx + 1;
        while (deleteEnd < lines.length && !lines[deleteEnd].includes("/>")) {
          deleteEnd++;
        }
        console.log("  Skips lines", i + 1, "to", deleteEnd + 1);
        i = deleteEnd + 1;
        continue;
      }
      i = endIdx + 1;
      continue;
    }
  }

  // Add pencil before emergency fund delete button
  if (line.includes('onConfirm={() => removeEmergency(e.id)}') && 
      line.includes('label="Delete emergency fund"') &&
      !content.includes('<Pencil') + content.indexOf('>').toString()) {
    // Check if pencil already exists before this
    const prevLine = lines[i - 1] || "";
    if (!prevLine.includes('Pencil')) {
      console.log("Adding Pencil before emergency delete at line", i + 1);
      result.push('                            <Pencil');
      result.push('                              className="h-3.5 w-3.5 cursor-pointer text-muted-foreground hover:text-ambient"');
      result.push('                              onClick={() => { setEditingEmergency({ id: e.id, kind: e.kind, holderLabel: e.holder, amount: e.amount, target: e.target, whereHeld: e.whereHeld, withdrawDays: e.withdrawDays, claimDate: e.claimDate, policyNumber: e.policyNumber, note: e.note }); setSavingsDialogOpen(true); }}');
      result.push('                            />');
    }
  }

  // Add pencil before EMI delete button  
  if (line.includes('onConfirm={() => removeEmi(e.id)}') && 
      line.includes('label="Delete"')) {
    // Check if pencil already exists
    const prevLine = lines[i - 1] || "";
    if (!prevLine.includes('Pencil')) {
      console.log("Adding Pencil before EMI delete at line", i + 1);
      result.push('                              <Pencil');
      result.push('                                className="h-3.5 w-3.5 cursor-pointer text-muted-foreground hover:text-ambient"');
      result.push('                                onClick={() => { setEditingEmi({ id: e.id, title: e.title, monthly: e.monthly, remainingMonths: e.remaining, nextDue: e.nextDue, ownerLabel: e.owner, frequency: e.frequency }); setEmiDialogOpen(true); }}');
      result.push('                              />');
    }
  }

  result.push(line);
  i++;
}

fs.writeFileSync("src/routes/index.tsx", result.join("\r\n"), "utf8");
console.log("Done. Wrote", result.length, "lines");
