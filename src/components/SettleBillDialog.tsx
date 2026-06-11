import { useState, useEffect } from "react";
import { format } from "date-fns";
import { CalendarIcon, ArrowRight, ArrowLeftRight } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type NewSettlement = {
  fromLabel: string;
  toLabel: string;
  amount: number;
  settledOn: string;
  note: string;
};

export type SettlementEditData = NewSettlement & { id: string };

export function SettleBillDialog({
  open, onOpenChange, onAdd, myName, partnerName, suggestedFrom, suggestedTo, suggestedAmount, editData, onDelete,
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
}) {
  const [fromLabel, setFromLabel] = useState(myName);
  const [toLabel, setToLabel] = useState(partnerName);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState<Date>(new Date());

  useEffect(() => {
    if (open) {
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
        <DialogHeader><DialogTitle>{editData ? "Edit settlement" : "Settle up"}</DialogTitle></DialogHeader>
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
            <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={submit} disabled={!amount || Number(amount) <= 0 || fromLabel === toLabel}>{editData ? "Save changes" : "Record settlement"}</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
