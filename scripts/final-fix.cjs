const fs = require("fs");
const c = fs.readFileSync("src/routes/index.tsx", "utf8");
let r = c;

// 1. Remove misplaced Pencil from bills section
// Look for: Pencil with setEditingEmergency followed by removeBill
const markerA = '<Pencil\n                              className="h-3.5 w-3.5 cursor-pointer text-muted-foreground hover:text-ambient"\n                              onClick={() => { setEditingEmergency({ id: e.id, kind: e.kind, holderLabel: e.holder, amount: e.amount, target: e.target, whereHeld: e.whereHeld, withdrawDays: e.withdrawDays, claimDate: e.claimDate, policyNumber: e.policyNumber, note: e.note }); setSavingsDialogOpen(true); }}\n                            />\n                            <DeleteButton\n                                    onConfirm={() => removeBill(b.id)}\n                                    label="Delete bill"\n                                  />';
const markerB = '<DeleteButton\n                                    onConfirm={() => removeBill(b.id)}\n                                    label="Delete bill"\n                                  />';

if (r.includes(markerA)) {
  r = r.replace(markerA, markerB);
  console.log("1. Removed misplaced pencil from bills");
} else {
  console.log("1. Could not find misplaced pencil");
}

// 2. Add emergency fund pencil before Delete emergency fund
const markerC = '<DeleteButton\n                              onConfirm={() => removeEmergency(e.id)}\n                              label="Delete emergency fund"\n                            />';
const pencilBlock = '<Pencil\n                              className="h-3.5 w-3.5 cursor-pointer text-muted-foreground hover:text-ambient"\n                              onClick={() => { setEditingEmergency({ id: e.id, kind: e.kind, holderLabel: e.holder, amount: e.amount, target: e.target, whereHeld: e.whereHeld, withdrawDays: e.withdrawDays, claimDate: e.claimDate, policyNumber: e.policyNumber, note: e.note }); setSavingsDialogOpen(true); }}\n                            />\n                            <DeleteButton\n                              onConfirm={() => removeEmergency(e.id)}\n                              label="Delete emergency fund"\n                            />';

// Check if pencil already exists
const idxC = r.indexOf(markerC);
if (idxC > -1) {
  const before = r.substring(Math.max(0, idxC - 100), idxC);
  if (before.includes("Pencil")) {
    console.log("2. Emergency fund pencil already exists");
  } else {
    r = r.replace(markerC, pencilBlock);
    console.log("2. Added emergency fund pencil");
  }
} else {
  console.log("2. Could not find emergency delete button");
}

// 3. Type the editing state properly: useState<EmiEditData | null>(null) and useState<SavingsEditData | null>(null)
// Instead of useState(null)
const emiStateOld = 'const [editingEmi, setEditingEmi] = useState(null);';
const emiStateNew = 'const [editingEmi, setEditingEmi] = useState<EmiEditData | null>(null);';
const emerStateOld = 'const [editingEmergency, setEditingEmergency] = useState(null);';
const emerStateNew = 'const [editingEmergency, setEditingEmergency] = useState<SavingsEditData | null>(null);';

if (r.includes(emiStateOld)) {
  r = r.replace(emiStateOld, emiStateNew);
  console.log("3. Typed editingEmi state");
}
if (r.includes(emerStateOld)) {
  r = r.replace(emerStateOld, emerStateNew);
  console.log("4. Typed editingEmergency state");
}

fs.writeFileSync("src/routes/index.tsx", r, "utf8");
console.log("Done");
