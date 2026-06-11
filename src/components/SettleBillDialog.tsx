import { useState, useEffect } from "react";
import { format } from "date-fns";
import { CalendarIcon, ArrowLeftRight, Pencil, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { ConfirmDelete } from "@/components/ConfirmDelete";

export type NewSettlement = {
  fromLabel: string;
  toLabel: string;
  amount: number;
  settledOn: string;
  note: string;
};

export type SettlementEditData = NewSettlement & { id: string };

export function SettleBillDialog({
  open, onOpenChange, onAdd, myName, partnerName, suggestedFrom, suggestedTo, suggestedAmount, editData, onDelete, cur = "$",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onAdd: (s: NewSettlement & { id?: string }) => void;
  myName: string;
  partnerName: string;
  suggestedFrom?: string;
  suggestedTo?: string;
  suggestedAmount?: number;
  editData?: SettlementEditData | null;
  onDelete?: (id: string) => void;
  cur?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [fromLabel, setFromLabel] = useState(myName);
  const [toLabel, setToLabel] = useState(partnerName);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState<Date>(new Date());

  useEffect(() => {
    if (open) {
      setEditing(false);
      if (editData) {
        setFromLabel(editData.fromLabel);
        setToLabel(editData.toLabel);
        setAmount(String(editData.amount));
        setNote(editData.note);
        setDate(new Date(editData.settledOn));
      } else {
        setFromLabel(suggestedFrom ?? myName);
        setToLabel(suggestedTo ?? partnerName);
        setAmount(suggestedAmount && suggestedAmount > 0 ? String(suggestedAmount.toFixed(2)) : "");
        setNote(""); setDate(new Date());
      }
    }
  }, [open, myName, partnerName, suggestedFrom, suggestedTo, suggestedAmount, editData]);

  const submit = () => {
    const n = Number(amount);
    if (!n || n <= 0 || fromLabel === toLabel) return;
    onAdd({
      ...(editData ? { id: editData.id } : {}),
      fromLabel, toLabel,
      amount: n,
      settledOn: date.toISOString().slice(0, 10),
      note: note.trim(),
    });
    onOpenChange(false);
  };

  const people = [myName, partnerName];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{editData ? (editing ? "Edit settlement" : "Settlement details") : "Settle up"}</DialogTitle></DialogHeader>

        {editData && !editing ? (
          /* Read-only detail view */
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-background/35 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground tabular-nums">{format(date, "MMM d, yyyy")}</p>
                <span className="text-lg font-semibold tabular-nums text-ambient">{cur}{Number(amount).toFixed(2)}</span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-sm">
                <span className="rounded-full bg-background/60 px-2.5 py-0.5 font-medium">{fromLabel}</span>
                <span className="text-muted-foreground">→</span>
                <span className="rounded-full bg-background/60 px-2.5 py-0.5 font-medium">{toLabel}</span>
              </div>
            </div>
            {note && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">Note</p>
                <p className="text-sm text-panel-foreground">{note}</p>
              </div>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditing(true)}
                className="flex items-center gap-1.5"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
              {onDelete && (
                <ConfirmDelete
                  onConfirm={() => { onDelete(editData.id); onOpenChange(false); }}
                  title={`Delete settlement?`}
                  description={`Remove the ${cur}${Number(amount).toFixed(2)} settlement from ${fromLabel} to ${toLabel}.`}
                  trigger={
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex items-center gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  }
                />
              )}
            </div>
          </div>
        ) : (
          /* Edit / Add form */
          <div className="space-y-3">
            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
              <div className="space-y-1.5">
                <Label>From</Label>
                <Select value={fromLabel} onValueChange={setFromLabel}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{people.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFromLabel(toLabel);
                  setToLabel(fromLabel);
                }}
                className="mb-2 rounded-md border border-border p-1 text-muted-foreground transition-colors hover:border-ambient/45 hover:text-ambient"
                aria-label="Swap names"
                title="Swap names"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>
              <div className="space-y-1.5">
                <Label>To</Label>
                <Select value={toLabel} onValueChange={setToLabel}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{people.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            {fromLabel === toLabel && (
              <p className="text-[0.7rem] text-destructive">Pick two different people.</p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Amount</Label>
                <Input type="number" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" autoFocus />
              </div>
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {format(date, "PPP")}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} initialFocus className="p-3 pointer-events-auto" />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Note</Label>
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" rows={2} />
            </div>
          </div>
        )}

        <DialogFooter>
          <div className="flex gap-2 w-full justify-end">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              {editData && !editing ? "Close" : "Cancel"}
            </Button>
            {(editData && editing) || !editData ? (
              <Button onClick={submit} disabled={!amount || Number(amount) <= 0 || fromLabel === toLabel}>
                {editData ? "Save changes" : "Record settlement"}
              </Button>
            ) : null}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
