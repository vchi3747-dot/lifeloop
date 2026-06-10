const fs = require("fs");
const lines = fs.readFileSync("src/routes/index.tsx", "utf8").split("\r\n");

let inserted = false;
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  // Look for the line with removeEmergency and DeleteButton
  if (line.includes("removeEmergency(e.id)") && line.includes("DeleteButton")) {
    // Check if the previous line already has a Pencil
    if (i > 0 && lines[i - 1].includes("Pencil")) {
      console.log("Pencil already exists at line", i);
    } else {
      // Insert Pencil lines before this DeleteButton
      const pencilLines = [
        '                              <Pencil',
        '                                className="h-3.5 w-3.5 cursor-pointer text-muted-foreground hover:text-ambient"',
        '                                onClick={() => { setEditingEmergency({ id: e.id, kind: e.kind, holderLabel: e.holder, amount: e.amount, target: e.target, whereHeld: e.whereHeld, withdrawDays: e.withdrawDays, claimDate: e.claimDate, policyNumber: e.policyNumber, note: e.note }); setSavingsDialogOpen(true); }}',
        '                              />',
      ];
      lines.splice(i, 0, ...pencilLines);
      inserted = true;
      console.log("Added emergency fund pencil at line", i + 1);
      break;
    }
  }
}

if (inserted) {
  fs.writeFileSync("src/routes/index.tsx", lines.join("\r\n"), "utf8");
} else {
  console.log("Could not find emergency fund delete button");
}
