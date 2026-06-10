import { useState, useEffect } from "react";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type NewSavings = {
  kind: "savings" | "insurance";
  holderLabel: string;
  amount: number;
  target: number;
  whereHeld: string;
  withdrawDays?: number;
  claimDate?: string | null;
  policyNumber?: string;
  note: string;
};

export type SavingsEditData = NewSavings & { id: string };

export function AddSavingsDialog({
  open,
  onOpenChange,
  onAdd,
  onUpdate,
  editData,
  myName,
  partnerName,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onAdd: (s: NewSavings) => void;
  onUpdate?: (id: string, s: NewSavings) => void;
  editData?: SavingsEditData | null;
  myName: string;
  partnerName: string;
}) {
  const isEditing = !!editData;
  const [kind, setKind] = useState<"savings" | "insurance">("savings");
  const [holder, setHolder] = useState(myName);
  const [amount, setAmount] = useState("");
  const [target, setTarget] = useState("");
  const [whereHeld, setWhereHeld] = useState("");
  const [withdrawDays, setWithdrawDays] = useState("");
  const [claimDate, setClaimDate] = useState<Date | undefined>(undefined);
  const [policyNumber, setPolicyNumber] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      if (editData) {
        setKind(editData.kind);
        setHolder(editData.holderLabel);
        setAmount(String(editData.amount));
        setTarget(String(editData.target));
        setWhereHeld(editData.whereHeld);
        setWithdrawDays(editData.withdrawDays ? String(editData.withdrawDays) : "");
        setClaimDate(editData.claimDate ? new Date(editData.claimDate) : undefined);
        setPolicyNumber(editData.policyNumber || "");
        setNote(editData.note);
      } else {
        setKind("savings");
        setHolder(myName);
        setAmount("");
        setTarget("");
        setWhereHeld("");
        setWithdrawDays("");
        setClaimDate(undefined);
        setPolicyNumber("");
        setNote("");
      }
    }
  }, [open, editData, myName]);

  const submit = () => {
    const n = Number(amount);
    if (!holder.trim() || n < 0 || !whereHeld.trim()) return;
    const data: NewSavings = {
      kind,
      holderLabel: holder.trim(),
      amount: n,
      target: Number(target) || 0,
      whereHeld: whereHeld.trim(),
      withdrawDays:
        kind === "savings" && withdrawDays ? Math.max(0, parseInt(withdrawDays, 10)) : undefined,
      claimDate: kind === "insurance" && claimDate ? claimDate.toISOString().slice(0, 10) : null,
      policyNumber: kind === "insurance" ? policyNumber.trim() : undefined,
      note: note.trim(),
    };
    if (isEditing && editData && onUpdate) {
      onUpdate(editData.id, data);
    } else {
      onAdd(data);
    }
    onOpenChange(false);
  };

  const holders = [myName, partnerName, "Both"];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit " + (kind === "insurance" ? "insurance" : "savings") : "Add " + (kind === "insurance" ? "insurance" : "savings")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex gap-1 rounded-full border border-border bg-background/40 p-0.5 text-xs">
            {(["savings", "insurance"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`flex-1 rounded-full px-2 py-1 font-semibold uppercase tracking-widest ${kind === k ? "bg-ambient-dim text-ambient" : "text-muted-foreground"}`}
              >
                {k}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Holder</Label>
              <Select value={holder} onValueChange={setHolder}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {holders.map((h) => (
                    <SelectItem key={h} value={h}>
                      {h}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Where held</Label>
              <Input
                value={whereHeld}
                onChange={(e) => setWhereHeld(e.target.value)}
                placeholder="e.g. HDFC Bank / LIC"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Amount</Label>
              <Input
                type="number"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label>{kind === "insurance" ? "Sum assured" : "Target"}</Label>
              <Input
                type="number"
                inputMode="decimal"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          {kind === "savings" && (
            <div className="space-y-1.5">
              <Label>Days to withdraw</Label>
              <Input
                type="number"
                value={withdrawDays}
                onChange={(e) => setWithdrawDays(e.target.value)}
                placeholder="e.g. 1 for savings account, 7 for FD"
              />
            </div>
          )}

          {kind === "insurance" && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Claim / maturity date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn("w-full justify-start text-left font-normal")}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {claimDate ? format(claimDate, "PPP") : "Pick date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={claimDate}
                      onSelect={setClaimDate}
                      initialFocus
                      className="p-3 pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-1.5">
                <Label>Policy number</Label>
                <Input
                  value={policyNumber}
                  onChange={(e) => setPolicyNumber(e.target.value)}
                  placeholder="Optional"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Note</Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional"
              rows={2}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!holder.trim() || !whereHeld.trim()}>
            {isEditing ? "Save" : "Add"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
