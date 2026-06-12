import { useState, useEffect } from "react";
import { format } from "date-fns";
import { CalendarIcon, Pencil, Trash2 } from "lucide-react";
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
import { ConfirmDelete } from "@/components/ConfirmDelete";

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
  editData,
  onDelete,
  myName,
  partnerName,
  cur = "$",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onAdd: (e: NewEmi & { id?: string }) => void;
  editData?: EmiEditData | null;
  onDelete?: (id: string) => void;
  myName: string;
  partnerName: string;
  cur?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [monthly, setMonthly] = useState("");
  const [remaining, setRemaining] = useState("12");
  const [owner, setOwner] = useState(myName);
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [frequency, setFrequency] = useState<Frequency>("monthly");

  useEffect(() => {
    if (open) {
      setEditing(false);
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
    onAdd({
      ...(editData ? { id: editData.id } : {}),
      ...data,
    });
    onOpenChange(false);
  };

  const owners = [myName, partnerName, "Both"];
  const frequencies = Object.entries(FREQUENCY_LABELS) as [Frequency, string][];
  const frequencyLabel = FREQUENCY_LABELS[frequency] ?? frequency;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editData ? (editing ? "Edit recurring payment" : "Recurring payment details") : "Add recurring payment"}</DialogTitle>
        </DialogHeader>

        {editData && !editing ? (
          /* Read-only detail view */
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-background/35 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-panel-foreground">{editData.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{editData.frequency === "monthly" ? "Monthly" : frequencyLabel} · {editData.ownerLabel}</p>
                </div>
                <span className="text-lg font-semibold tabular-nums text-ambient">{cur}{editData.monthly.toFixed(2)}</span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-md bg-background/40 p-2">
                  <span className="text-muted-foreground">Frequency</span>
                  <p className="font-semibold tabular-nums text-panel-foreground">{FREQUENCY_LABELS[editData.frequency] ?? editData.frequency}</p>
                </div>
                <div className="rounded-md bg-background/40 p-2">
                  <span className="text-muted-foreground">Months left</span>
                  <p className="font-semibold tabular-nums text-panel-foreground">{editData.remainingMonths}</p>
                </div>
                <div className="rounded-md bg-background/40 p-2">
                  <span className="text-muted-foreground">Next due</span>
                  <p className="font-semibold tabular-nums text-panel-foreground">{editData.nextDue ?? "Not set"}</p>
                </div>
              </div>
            </div>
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
                  title={`Delete "${editData.title}"?`}
                  description="This will remove this recurring payment and all its records."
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
                    {date && !isNaN(date.getTime()) ? format(date, "PP") : "Pick date"}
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
        )}

        <DialogFooter>
          <div className="flex gap-2 w-full justify-end">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              {editData && !editing ? "Close" : "Cancel"}
            </Button>
            {(editData && editing) || !editData ? (
              <Button onClick={submit} disabled={!title.trim() || !monthly || Number(monthly) <= 0}>
                {editData ? "Save changes" : "Add"}
              </Button>
            ) : null}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
