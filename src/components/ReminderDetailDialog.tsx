import { useEffect, useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, Pencil, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { ConfirmDelete } from "@/components/ConfirmDelete";

type ReminderDetail = {
  id: string;
  title: string;
  dueDate: string;
  leadDays: number;
  done: boolean;
  addedBy?: string;
};

const LEAD_LABELS: Record<number, string> = {
  0: "On the day",
  1: "1 day before",
  3: "3 days before",
  7: "1 week before",
};

export function ReminderDetailDialog({
  reminder,
  open,
  onOpenChange,
  onSave,
  onDelete,
}: {
  reminder: ReminderDetail | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSave: (id: string, updates: { title?: string; dueDate?: string; leadDays?: number }) => Promise<void>;
  onDelete?: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState<Date | undefined>();
  const [leadDays, setLeadDays] = useState("1");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (reminder && open) {
      setEditing(false);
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

  const dueDateStr = date && !isNaN(date.getTime()) ? format(date, "PPP") : null;
  const diff = date && !isNaN(date.getTime())
    ? Math.round((date.getTime() - new Date().setHours(0,0,0,0)) / 86400000)
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit reminder" : "Reminder details"}</DialogTitle>
        </DialogHeader>

        {!editing ? (
          /* Read-only detail view */
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-background/35 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-panel-foreground">{reminder.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {dueDateStr ?? "No date set"}
                    {diff !== null && ` · ${diff === 0 ? "Today" : diff < 0 ? `${Math.abs(diff)} day(s) ago` : `${diff} days left`}`}
                  </p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                <span className="rounded-md bg-background/40 px-2 py-1 text-muted-foreground">
                  Alert: {LEAD_LABELS[reminder.leadDays] ?? `${reminder.leadDays} days before`}
                </span>
                <span className="rounded-md bg-background/40 px-2 py-1 text-muted-foreground">
                  {reminder.done ? "Completed ✓" : "Active"}
                </span>
              </div>
              {reminder.addedBy && (
                <p className="mt-2 text-right text-[0.6rem] text-muted-foreground">
                  Added by {reminder.addedBy}
                </p>
              )}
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
                  onConfirm={() => { onDelete(reminder.id); onOpenChange(false); }}
                  title={`Delete "${reminder.title}"?`}
                  description="This will remove this reminder and cannot be undone."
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
          /* Edit form */
          <div className="space-y-3">
            <div className="space-y-1.5"><Label>What to remember</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus /></div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date && !isNaN(date.getTime()) ? format(date, "PPP") : "Pick a date"}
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
        )}

        <DialogFooter>
          <div className="flex gap-2 w-full justify-end">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              {!editing ? "Close" : "Cancel"}
            </Button>
            {editing && (
              <Button onClick={submit} disabled={!title.trim() || !date || saving}>
                {saving ? "Saving..." : "Save changes"}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
