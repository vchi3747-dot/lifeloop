import { useEffect, useState } from "react";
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

export type NewReminder = {
  title: string;
  dueDate: string;
  leadDays: number;
};

export function AddReminderDialog({
  open,
  onOpenChange,
  onAdd,
  initialDate,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onAdd: (r: NewReminder) => void;
  initialDate?: Date | null;
}) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState<Date | undefined>();
  const [leadDays, setLeadDays] = useState<string>("1");

  useEffect(() => {
    if (open && initialDate) setDate(initialDate);
  }, [open, initialDate]);

  const reset = () => {
    setTitle("");
    setDate(undefined);
    setLeadDays("1");
  };
  const submit = () => {
    if (!title.trim() || !date) return;
    onAdd({
      title: title.trim(),
      dueDate: format(date, "yyyy-MM-dd"),
      leadDays: Number(leadDays) || 1,
    });
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New reminder</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>What to remember</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Pay credit card"
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label>Date</Label>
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
                  {date && !isNaN(date.getTime()) ? format(date, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={setDate}
                  disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
          </div>
          <div className="space-y-1.5">
            <Label>Alert me</Label>
            <Select value={leadDays} onValueChange={setLeadDays}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">On the day</SelectItem>
                <SelectItem value="1">1 day before</SelectItem>
                <SelectItem value="3">3 days before</SelectItem>
                <SelectItem value="7">1 week before</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!title.trim() || !date}>
            Add reminder
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
