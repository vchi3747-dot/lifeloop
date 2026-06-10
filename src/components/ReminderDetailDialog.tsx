import { useEffect, useState } from "react";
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

type ReminderDetail = {
  id: string;
  title: string;
  dueDate: string;
  leadDays: number;
  done: boolean;
};

export function ReminderDetailDialog({
  reminder,
  open,
  onOpenChange,
  onSave,
}: {
  reminder: ReminderDetail | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSave: (id: string, updates: { title?: string; dueDate?: string; leadDays?: number }) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState<Date | undefined>();
  const [leadDays, setLeadDays] = useState("1");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (reminder && open) {
      setTitle(reminder.title);
      setDate(new Date(reminder.dueDate + "T00:00:00"));
      setLeadDays(String(reminder.leadDays));
    }
  }, [reminder, open]);

  if (!reminder) return null;

  const submit = async () => {
    if (!title.trim() || !date) return;
    setSaving(true);
    try {
      await onSave(reminder.id, {
        title: title.trim(),
        dueDate: format(date, "yyyy-MM-dd"),
        leadDays: Number(leadDays) || 1,
      });
      onOpenChange(false);
    } catch (e) {
      // Error handled by caller
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Edit reminder</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5"><Label>What to remember</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus /></div>
          <div className="space-y-1.5">
            <Label>Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={date} onSelect={setDate} initialFocus className={cn("p-3 pointer-events-auto")} />
              </PopoverContent>
            </Popover>
          </div>
          <div className="space-y-1.5">
            <Label>Alert me</Label>
            <Select value={leadDays} onValueChange={setLeadDays}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="0">On the day</SelectItem>
                <SelectItem value="1">1 day before</SelectItem>
                <SelectItem value="3">3 days before</SelectItem>
                <SelectItem value="7">1 week before</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="text-xs text-muted-foreground">
            Status: {reminder.done ? "Completed" : "Active"}
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={!title.trim() || !date || saving}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
