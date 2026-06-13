import { useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowRight, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import type { EmergencyAccount } from "@/components/EmergencyAccounts";

type TransferMode = "toEmergency" | "fromEmergency";

export function TransferDialog({
  open,
  onOpenChange,
  emergencyAccounts,
  cur,
  myName,
  onTransfer,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  emergencyAccounts: EmergencyAccount[];
  cur: string;
  myName: string;
  onTransfer: (data: {
    mode: TransferMode;
    amount: number;
    emergencyAccountId: string;
    note?: string;
  }) => void;
}) {
  const [mode, setMode] = useState<TransferMode>("toEmergency");
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const selectedAcc = emergencyAccounts.find((a) => a.id === selectedAccountId);

  const reset = () => {
    setMode("toEmergency");
    setSelectedAccountId("");
    setAmount("");
    setNote("");
  };

  const submit = () => {
    const n = Number(amount);
    if (!n || n <= 0 || !selectedAccountId) return;
    onTransfer({
      mode,
      amount: n,
      emergencyAccountId: selectedAccountId,
      note: note.trim() || undefined,
    });
    reset();
    onOpenChange(false);
  };

  const handleOpenChange = (v: boolean) => {
    if (!v) reset();
    onOpenChange(v);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Transfer funds</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Direction toggle */}
          <div className="inline-flex items-center gap-1 rounded-full border border-border bg-background/40 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode("toEmergency")}
              className={`rounded-full px-3 py-1 font-semibold uppercase tracking-widest transition-colors flex items-center gap-1 ${
                mode === "toEmergency"
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <ArrowDownLeft className="h-3 w-3" />
              To Emergency
            </button>
            <button
              type="button"
              onClick={() => setMode("fromEmergency")}
              className={`rounded-full px-3 py-1 font-semibold uppercase tracking-widest transition-colors flex items-center gap-1 ${
                mode === "fromEmergency"
                  ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <ArrowUpRight className="h-3 w-3" />
              From Emergency
            </button>
          </div>

          {/* Direction description */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {mode === "toEmergency" ? (
              <>
                <span className="font-semibold text-panel-foreground">Expenses</span>
                <ArrowRight className="h-4 w-4 text-emerald-500" />
                <span className="font-semibold text-emerald-500">Emergency Account</span>
              </>
            ) : (
              <>
                <span className="font-semibold text-amber-500">Emergency Account</span>
                <ArrowRight className="h-4 w-4 text-amber-500" />
                <span className="font-semibold text-panel-foreground">Expenses</span>
              </>
            )}
          </div>

          {/* Emergency account selector */}
          <div className="space-y-1.5">
            <Label>Emergency account</Label>
            <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
              <SelectTrigger>
                <SelectValue placeholder="Select account…" />
              </SelectTrigger>
              <SelectContent>
                {emergencyAccounts.length === 0 ? (
                  <SelectItem value="__none__" disabled>
                    No accounts yet
                  </SelectItem>
                ) : (
                  emergencyAccounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.bank_name} · {cur}{acc.current_balance.toFixed(0)}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Selected account balance preview */}
          {selectedAcc && (
            <div className="rounded-lg border border-border bg-background/35 p-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Current balance</span>
                <span className="font-semibold tabular-nums text-ambient">
                  {cur}{selectedAcc.current_balance.toFixed(2)}
                </span>
              </div>
              {mode === "fromEmergency" && Number(amount) > 0 && (
                <div className="flex items-center justify-between text-xs mt-1">
                  <span className="text-muted-foreground">New balance</span>
                  <span className="font-semibold tabular-nums text-destructive">
                    {cur}{Math.max(0, selectedAcc.current_balance - Number(amount)).toFixed(2)}
                  </span>
                </div>
              )}
              {mode === "toEmergency" && Number(amount) > 0 && (
                <div className="flex items-center justify-between text-xs mt-1">
                  <span className="text-muted-foreground">New balance</span>
                  <span className="font-semibold tabular-nums text-emerald-500">
                    {cur}{(selectedAcc.current_balance + Number(amount)).toFixed(2)}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Amount */}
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

          {/* Note */}
          <div className="space-y-1.5">
            <Label>Note (optional)</Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                mode === "toEmergency"
                  ? "e.g. Monthly savings deposit"
                  : "e.g. Emergency expense"
              }
              rows={2}
            />
          </div>

          {/* Info text */}
          <p className="text-[0.65rem] text-muted-foreground">
            {mode === "toEmergency"
              ? "This will record an expense and add the amount to the emergency account."
              : "This will record an income entry and deduct the amount from the emergency account."}
          </p>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={
              !selectedAccountId || !amount || Number(amount) <= 0 ||
              (mode === "fromEmergency" && selectedAcc && Number(amount) > selectedAcc.current_balance)
            }
            className={
              mode === "toEmergency"
                ? "bg-emerald-600 hover:bg-emerald-700"
                : "bg-amber-600 hover:bg-amber-700"
            }
          >
            {mode === "toEmergency" ? "Transfer to Emergency" : "Withdraw from Emergency"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
