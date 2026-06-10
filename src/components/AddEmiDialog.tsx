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

export type Frequency = "daily" | "weekly" | "monthly" | "every_2_months" | "every_3_months" | "every_6_months";

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  every_2_months: "Every 2 months",
  every_3_months: "Every 3 months",
  every_6_months: "Every 6 months",
};

export type NewEmi = {
  title: string;
  monthly: number;
  remainingMonths: number;
  nextDue: string | null;
  ownerLabel: string;
  frequency: Frequency;
};

export type EmiEditData = NewEmi & { id: string };

export function AddEmiDialog({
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
  onAdd: (e: NewEmi) => void;
  onUpdate?: (id: string, e: NewEmi) => void;
  editData?: EmiEditData | null;
  myName: string;
  partnerName: string;
}) {
  const isEditing = !!editData;
  const [title, setTitle] = useState("");
  const [monthly, setMonthly] = useState("");
  const [remaining, setRemaining] = useState("12");
  const [owner, setOwner] = useState(myName);
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [frequency, setFrequency] = useState<Frequency>("monthly");

  useEffect(() => {
    if (open) {
      if (editData) {
        setTitle(editData.title);
        setMonthly(String(editData.monthly));
        setRemaining(String(editData.remainingMonths));
        setOwner(editData.ownerLabel);
        setDate(editData.nextDue ? new Date(editData.nextDue) : undefined);
        setFrequency(editData.frequency);
      } else {
        setTitle("");
        setMonthly("");
        setRemaining("12");
        setOwner(myName);
        setDate(undefined);
        setFrequency("monthly");
      }
    }
  }, [open, editData, myName]);

  const submit = () => {
    const m = Number(monthly);
    const r = Math.max(0, Math.floor(Number(remaining) || 0));
    if (!title.trim() || !m || m <= 0) return;
    const data: NewEmi = {
      title: title.trim(),
      monthly: m,
      remainingMonths: r,
      nextDue: date ? date.toISOString().slice(0, 10) : null,
      ownerLabel: owner,
      frequency,
    };
    if (isEditing && editData && onUpdate) {
      onUpdate(editData.id, data);
    } else {
      onAdd(data);
    }
    onOpenChange(false);
  };

  const owners = [myName, partnerName, "Both"];
  const frequencies = Object.entries(FREQUENCY_LABELS) as [Frequency, string][];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit recurring payment" : "Add recurring payment"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Netflix, Home loan"
              autoFocus
              maxLength={120}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Amount per period</Label>
              <Input
                type="number"
                inputMode="decimal"
                value={monthly}
                onChange={(e) => setMonthly(e.target.value)}
                placeholder="0"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Frequency</Label>
              <Select value={frequency} onValueChange={(v) => setFrequency(v as Frequency)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {frequencies.map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Number of payments</Label>
              <Input
                type="number"
                value={remaining}
                onChange={(e) => setRemaining(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Owner</Label>
              <Select value={owner} onValueChange={setOwner}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {owners.map((o) => (
                    <SelectItem key={o} value={o}>
                      {o}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Next due date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !date && "text-muted-foreground",
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, "PP") : "Pick date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={setDate}
                  initialFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!title.trim() || !monthly || Number(monthly) <= 0}>
            {isEditing ? "Save" : "Add"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
