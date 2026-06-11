import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export type NewBill = {
  title: string;
  amount: number;
  shareA: number; // %
  shareB: number; // %
  paidBy: string;
  notes?: string;
};

type SplitMode = "5050" | "percent" | "amount";

export type BillEditData = NewBill & { id: string };

export function AddBillDialog({
  open,
  onOpenChange,
  onAdd,
  myName,
  partnerName,
  editData,
  onDelete,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onAdd: (b: NewBill & { id?: string }) => void;
  myName: string;
  partnerName: string;
  editData?: BillEditData | null;
  onDelete?: (id: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState(myName);
  const [mode, setMode] = useState<SplitMode>("5050");
  const [pctA, setPctA] = useState("50");
  const [pctB, setPctB] = useState("50");
  const [amtA, setAmtA] = useState("");
  const [amtB, setAmtB] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (open) {
      if (editData) {
        setTitle(editData.title);
        setAmount(String(editData.amount));
        setPaidBy(editData.paidBy);
        setMode("5050");
        setPctA(String(editData.shareA));
        setPctB(String(editData.shareB));
        setAmtA("");
        setAmtB("");
        setNotes(editData.notes ?? "");
      } else {
        setTitle("");
        setAmount("");
        setPaidBy(myName);
        setMode("5050");
        setPctA("50");
        setPctB("50");
        setAmtA("");
        setAmtB("");
        setNotes("");
      }
    }
  }, [open, myName, editData]);

  const total = Number(amount) || 0;

  // Auto-mirror entries
  const onPctA = (v: string) => {
    setPctA(v);
    const n = Number(v);
    if (Number.isFinite(n)) setPctB(String(Math.max(0, Math.min(100, 100 - n))));
  };
  const onPctB = (v: string) => {
    setPctB(v);
    const n = Number(v);
    if (Number.isFinite(n)) setPctA(String(Math.max(0, Math.min(100, 100 - n))));
  };
  const onAmtA = (v: string) => {
    setAmtA(v);
    const n = Number(v);
    if (Number.isFinite(n) && total > 0) setAmtB(String(Math.max(0, total - n).toFixed(2)));
  };
  const onAmtB = (v: string) => {
    setAmtB(v);
    const n = Number(v);
    if (Number.isFinite(n) && total > 0) setAmtA(String(Math.max(0, total - n).toFixed(2)));
  };

  const computedShares = (): { a: number; b: number } | null => {
    if (mode === "5050") return { a: 50, b: 50 };
    if (mode === "percent") {
      const a = Number(pctA),
        b = Number(pctB);
      if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
      if (Math.round(a + b) !== 100) return null;
      return { a, b };
    }
    // amount mode
    if (total <= 0) return null;
    const a = Number(amtA),
      b = Number(amtB);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    if (Math.abs(a + b - total) > 0.01) return null;
    return { a: (a / total) * 100, b: (b / total) * 100 };
  };

  const submit = () => {
    const n = Number(amount);
    const shares = computedShares();
    if (!title.trim() || !n || n <= 0 || !shares) return;
    onAdd({
      ...(editData ? { id: editData.id } : {}),
      title: title.trim(),
      amount: n,
      shareA: shares.a,
      shareB: shares.b,
      paidBy,
      notes: notes.trim() || undefined,
    });
    onOpenChange(false);
  };

  const paidOptions = [myName, partnerName];
  const shares = computedShares();
  const valid = !!title.trim() && total > 0 && !!shares;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>            <DialogTitle>{editData ? "Edit bill" : "Add bill"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Electricity"
              autoFocus
              maxLength={120}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Total amount</Label>
            <Input
              type="number"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Paid by</Label>
            <div className="inline-flex items-center gap-1 rounded-full border border-border bg-background/40 p-0.5 text-xs">
              {paidOptions.map((o) => {
                const active = paidBy === o;
                return (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setPaidBy(o)}
                    className={`rounded-full px-3 py-1 font-semibold uppercase tracking-widest transition-colors ${
                      active
                        ? "border-ambient/45 bg-ambient-dim text-ambient"
                        : "text-muted-foreground hover:text-ambient"
                    }`}
                  >
                    {o}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Notes (optional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Shared evenly as discussed"
              rows={2}
              maxLength={500}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Split</Label>
            <div className="flex gap-1 rounded-full border border-border bg-background/40 p-0.5 text-xs">
              {(
                [
                  { id: "5050", label: "50 / 50" },
                  { id: "percent", label: "Percent" },
                  { id: "amount", label: "Amount" },
                ] as { id: SplitMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`flex-1 rounded-full px-2 py-1 font-semibold uppercase tracking-widest ${mode === m.id ? "bg-ambient-dim text-ambient" : "text-muted-foreground"}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {mode === "percent" && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{myName} %</Label>
                <Input type="number" value={pctA} onChange={(e) => onPctA(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{partnerName} %</Label>
                <Input type="number" value={pctB} onChange={(e) => onPctB(e.target.value)} />
              </div>
            </div>
          )}
          {mode === "amount" && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{myName} pays</Label>
                <Input
                  type="number"
                  value={amtA}
                  onChange={(e) => onAmtA(e.target.value)}
                  placeholder="0"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{partnerName} pays</Label>
                <Input
                  type="number"
                  value={amtB}
                  onChange={(e) => onAmtB(e.target.value)}
                  placeholder="0"
                />
              </div>
            </div>
          )}

          {shares && total > 0 && (
            <p className="text-[0.7rem] text-muted-foreground tabular-nums">
              {myName} {((total * shares.a) / 100).toFixed(2)} · {partnerName}{" "}
              {((total * shares.b) / 100).toFixed(2)}
            </p>
          )}
          {!shares && total > 0 && mode !== "5050" && (
            <p className="text-[0.7rem] text-destructive">
              Shares must sum to {mode === "percent" ? "100%" : total.toFixed(2)}.
            </p>
          )}
        </div>
        <DialogFooter className="flex items-center justify-between sm:justify-between">
          <div>
            {editData && onDelete && (
              <Button
                variant="ghost"
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={() => {
                  onDelete(editData.id);
                  onOpenChange(false);
                }}
              >
                Delete
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={!valid}>
              {editData ? "Save changes" : "Add bill"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
