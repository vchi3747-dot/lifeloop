const fs = require("fs");
const c = fs.readFileSync("src/routes/index.tsx", "utf8");
let result = c;

// 1. Add editing state after emiDialogOpen
const stateMarker = 'const [emiDialogOpen, setEmiDialogOpen] = useState(false);';
const editState = `const [editingEmi, setEditingEmi] = useState(null);
  const [editingEmergency, setEditingEmergency] = useState(null);`;
if (result.includes(stateMarker)) {
  result = result.replace(stateMarker, stateMarker + "\r\n  " + editState);
  console.log("1. Added editing state");
} else {
  console.log("1. Could not find state marker");
}

// 2. Add update handlers after removeEmi
const removeEmiMarker = `  const removeEmi = async (id: string) => {
    try { await deleteEmi({ id }); qc.invalidateQueries({ queryKey: ["emis", coupleId] }); }
    catch (e) { onErr(e, "Failed to delete recurring payment"); }
  };`;
const updateHandlers = `  const updateEmiItem = async (id: string, data: NewEmi) => {
    try {
      await updateEmi({ id, title: data.title, monthly: data.monthly, remainingMonths: data.remainingMonths, nextDue: data.nextDue, ownerLabel: data.ownerLabel, frequency: data.frequency });
      qc.invalidateQueries({ queryKey: ["emis", coupleId] });
      toast.success("Recurring payment updated");
    } catch (e) { onErr(e, "Failed to update recurring payment"); }
  };
  const updateEmergencyItem = async (id: string, data: NewSavings) => {
    try {
      await updateEmergency({ id, kind: data.kind, holderLabel: data.holderLabel, amount: data.amount, target: data.target, whereHeld: data.whereHeld, withdrawDays: data.withdrawDays, claimDate: data.claimDate, policyNumber: data.policyNumber, note: data.note });
      qc.invalidateQueries({ queryKey: ["emergency", coupleId] });
      toast.success("Emergency fund updated");
    } catch (e) { onErr(e, "Failed to update emergency fund"); }
  };`;
if (result.includes(removeEmiMarker)) {
  result = result.replace(removeEmiMarker, removeEmiMarker + "\r\n  " + updateHandlers);
  console.log("2. Added update handlers");
} else {
  console.log("2. Could not find removeEmi marker");
  // Try with \r\n line endings
  const altMarker = removeEmiMarker.replace(/\n/g, "\r\n");
  if (result.includes(altMarker)) {
    result = result.replace(altMarker, altMarker + "\r\n  " + updateHandlers);
    console.log("2. Added update handlers (alt)");
  } else {
    console.log("2. Still could not find");
  }
}

// 3. Add pencil icon next to delete button in emergency fund card
// Find: <DeleteButton... label="Delete emergency fund" />
// Add before: <Pencil className="h-3.5 w-3.5 cursor-pointer text-muted-foreground hover:text-ambient" onClick=...
const emergPencil = `                            <Pencil
                              className="h-3.5 w-3.5 cursor-pointer text-muted-foreground hover:text-ambient"
                              onClick={() => { setEditingEmergency({ id: e.id, kind: e.kind, holderLabel: e.holder, amount: e.amount, target: e.target, whereHeld: e.whereHeld, withdrawDays: e.withdrawDays, claimDate: e.claimDate, policyNumber: e.policyNumber, note: e.note }); setSavingsDialogOpen(true); }}
                            />
                            <DeleteButton`;
const emergDeleteOld = `                            <DeleteButton`;
if (result.includes(emergDeleteOld)) {
  result = result.replace(emergDeleteOld, emergPencil);
  console.log("3. Added pencil to emergency fund card");
} else {
  console.log("3. Could not find emergency delete button");
}

// 4. Add pencil icon next to delete button in EMI card
const emiPencil = `                              <Pencil
                                className="h-3.5 w-3.5 cursor-pointer text-muted-foreground hover:text-ambient"
                                onClick={() => { setEditingEmi({ id: e.id, title: e.title, monthly: e.monthly, remainingMonths: e.remaining, nextDue: e.nextDue, ownerLabel: e.owner, frequency: e.frequency }); setEmiDialogOpen(true); }}
                              />
                              <DeleteButton`;
const emiDeleteOld = `                              <DeleteButton`;
// Need to find the specific DeleteButton in EMI card, not emergency
// The EMI card delete button has label="Delete" while emergency has label="Delete emergency fund"
const emiDeleteWithLabel = `label="Delete"`;
// Let's find the DeleteButton that's in the header grid of EMI card by looking at context
// The EMI card has: <DeleteButton onConfirm={() => removeEmi(e.id)} label="Delete" />
// The emergency card has: <DeleteButton onConfirm={() => removeEmergency(e.id)} label="Delete emergency fund" />
const emiDeleteExact = `                              <DeleteButton
                                onConfirm={() => removeEmi(e.id)}
                                label="Delete"
                              />`;
if (result.includes(emiDeleteExact)) {
  result = result.replace(emiDeleteExact, emiPencil + `\r\n                              <DeleteButton
                                onConfirm={() => removeEmi(e.id)}
                                label="Delete"
                              />`);
  console.log("4. Added pencil to EMI card");
} else {
  console.log("4. Could not find EMI delete button");
  // Try alt version
  const altEmiDelete = emiDeleteExact.replace(/\n/g, "\r\n");
  if (result.includes(altEmiDelete)) {
    result = result.replace(altEmiDelete, emiPencil + `\r\n                              <DeleteButton onConfirm={() => removeEmi(e.id)} label="Delete" />`);
    console.log("4. Added pencil to EMI card (alt)");
  } else {
    console.log("4. Could not find EMI delete button either");
  }
}

// 5. Update AddSavingsDialog usage with new props
const savingsDialogOld = `      <AddSavingsDialog
        open={savingsDialogOpen}
        onOpenChange={setSavingsDialogOpen}
        onAdd={addEmergency}
        myName={myName}
        partnerName={partnerName}
      />`;
const savingsDialogNew = `      <AddSavingsDialog
        open={savingsDialogOpen}
        onOpenChange={(v) => { setSavingsDialogOpen(v); if (!v) setEditingEmergency(null); }}
        onAdd={addEmergency}
        onUpdate={updateEmergencyItem}
        editData={editingEmergency}
        myName={myName}
        partnerName={partnerName}
      />`;
if (result.includes(savingsDialogOld)) {
  result = result.replace(savingsDialogOld, savingsDialogNew);
  console.log("5. Updated AddSavingsDialog props");
} else {
  console.log("5. Could not find AddSavingsDialog usage");
  // Try with CRLF
  const altSavings = savingsDialogOld.replace(/\n/g, "\r\n");
  if (result.includes(altSavings)) {
    result = result.replace(altSavings, savingsDialogNew.replace(/\n/g, "\r\n"));
    console.log("5. Updated AddSavingsDialog props (alt)");
  } else {
    console.log("5. Could not find AddSavingsDialog usage either");
  }
}

// 6. Update AddEmiDialog usage with new props
const emiDialogOld = `      <AddEmiDialog
        open={emiDialogOpen}
        onOpenChange={setEmiDialogOpen}
        onAdd={addEmi}
        myName={myName}
        partnerName={partnerName}
      />`;
const emiDialogNew = `      <AddEmiDialog
        open={emiDialogOpen}
        onOpenChange={(v) => { setEmiDialogOpen(v); if (!v) setEditingEmi(null); }}
        onAdd={addEmi}
        onUpdate={updateEmiItem}
        editData={editingEmi}
        myName={myName}
        partnerName={partnerName}
      />`;
if (result.includes(emiDialogOld)) {
  result = result.replace(emiDialogOld, emiDialogNew);
  console.log("6. Updated AddEmiDialog props");
} else {
  console.log("6. Could not find AddEmiDialog usage");
  const altEmi = emiDialogOld.replace(/\n/g, "\r\n");
  if (result.includes(altEmi)) {
    result = result.replace(altEmi, emiDialogNew.replace(/\n/g, "\r\n"));
    console.log("6. Updated AddEmiDialog props (alt)");
  } else {
    console.log("6. Could not find AddEmiDialog usage either");
  }
}

// 7. Update imports to include Pencil and the edit data types
const importLine = 'import { Pencil } from "lucide-react";';
if (!result.includes('import { Pencil } from "lucide-react"')) {
  // Add Pencil import if not already there
  const importMarker = 'import { LayoutDashboard, ListChecks, AlarmClock, Heart, CalendarDays, Bell, Check, X, Wallet, MessageCircle, Trash2, ChevronDown, Flame } from "lucide-react";';
  if (result.includes(importMarker)) {
    result = result.replace(importMarker, importMarker.replace("}", ", Pencil }"));
    console.log("7. Added Pencil to lucide-react import");
  }
}

// 8. Update AddEmiDialog import to include EmiEditData
const emiImportOld = 'import { AddEmiDialog, FREQUENCY_LABELS, type NewEmi } from "@/components/AddEmiDialog";';
const emiImportNew = 'import { AddEmiDialog, FREQUENCY_LABELS, type NewEmi, type EmiEditData } from "@/components/AddEmiDialog";';
if (result.includes(emiImportOld)) {
  result = result.replace(emiImportOld, emiImportNew);
  console.log("8. Updated AddEmiDialog import");
}

// 9. Update AddSavingsDialog import to include SavingsEditData
const savingsImportOld = 'import { AddSavingsDialog, type NewSavings } from "@/components/AddSavingsDialog";';
const savingsImportNew = 'import { AddSavingsDialog, type NewSavings, type SavingsEditData } from "@/components/AddSavingsDialog";';
if (result.includes(savingsImportOld)) {
  result = result.replace(savingsImportOld, savingsImportNew);
  console.log("9. Updated AddSavingsDialog import");
}

fs.writeFileSync("src/routes/index.tsx", result, "utf8");
console.log("Done");
