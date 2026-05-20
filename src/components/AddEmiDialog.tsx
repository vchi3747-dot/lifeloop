import { useState, useEffect } from "react";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type NewEmi = {
  title: string;
  monthly: number;
  remainingMonths: number;
  nextDue: string | null;
  ownerLabel: string;
};

export function AddEmiDialog({
  open, onOpenChange, onAdd, myName, partnerName,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onAdd: (e: NewEmi) => void;
  myName: string;
  partnerName: string;
}) {
  const [title, setTitle] = useState("");
  const [monthly, setMonthly] = useState("");
  const [remaining, setRemaining] = useState("12");
  const [owner, setOwner] = useState(myName);
  const [date, setDate] = useState<Date | undefined>(undefined);

  useEffect(() => {
    if (open) {
      setTitle(""); setMonthly(""); setRemaining("12");
      setOwner(myName); setDate(undefined);
    }
  }, [open, myName]);

  const submit = () => {
    const m = Number(monthly);
    const r = Math.max(0, Math.floor(Number(remaining) || 0));
    if (!title.trim() || !m || m <= 0) return;
    onAdd({
      title: title.trim(),
      monthly: m,
      remainingMonths: r,
      nextDue: date ? date.toISOString().slice(0, 10) : null,
      ownerLabel: owner,
    });
    onOpenChange(false);
  };

  const owners = [myName, partnerName, "Both"];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Add EMI</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Loan title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Home loan" autoFocus maxLength={120} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Monthly amount</Label>
              <Input type="number" inputMode="decimal" value={monthly} onChange={(e) => setMonthly(e.target.value)} placeholder="0" />
            </div>
            <div className="space-y-1.5">
              <Label>Months remaining</Label>
              <Input type="number" value={remaining} onChange={(e) => setRemaining(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Owner</Label>
              <Select value={owner} onValueChange={setOwner}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{owners.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Next due date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "PP") : "Pick date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={date} onSelect={setDate} initialFocus className="p-3 pointer-events-auto" />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={!title.trim() || !monthly || Number(monthly) <= 0}>Add EMI</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
