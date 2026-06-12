import { useState, useEffect } from "react";
import { format } from "date-fns";
import { Pencil, Trash2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDelete } from "@/components/ConfirmDelete";

export type NewDate = {
  title: string;
  date: string;
  category: string;
  notes: string;
  reminderSchedule: number;
};

export type DateEditData = NewDate & { id: string };

const REMINDER_LABELS: Record<number, string> = {
  30: "30 days before",
  14: "14 days before",
  7: "7 days before",
  3: "3 days before",
  1: "1 day before",
  0: "Same day",
};

const REMINDER_OPTIONS = [
  { value: 30, label: "30 Days Before" },
  { value: 14, label: "14 Days Before" },
  { value: 7, label: "7 Days Before" },
  { value: 3, label: "3 Days Before" },
  { value: 1, label: "1 Day Before" },
  { value: 0, label: "Same Day" },
];

const CATEGORIES = ["Relationship", "Birthday", "Family", "Celebration", "Custom"];

export function AddDateDialog({
  open,
  onOpenChange,
  onAdd,
  onDelete,
  editData,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onAdd: (d: NewDate & { id?: string }) => void;
  onDelete?: (id: string) => void;
  editData?: DateEditData | null;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [category, setCategory] = useState("Relationship");
  const [notes, setNotes] = useState("");
  const [reminderSchedule, setReminderSchedule] = useState(7);
  const [customCategory, setCustomCategory] = useState("");

  useEffect(() => {
    if (open) {
      setEditing(false);
      if (editData) {
        setTitle(editData.title);
        setDate(editData.date);
        const isCustom = !["Relationship", "Birthday", "Family", "Celebration"].includes(editData.category);
        setCategory(isCustom ? "Custom" : editData.category);
        setCustomCategory(isCustom ? editData.category : "");
        setNotes(editData.notes);
        setReminderSchedule(editData.reminderSchedule);
      } else {
        setTitle("");
        setDate("");
        setCategory("Relationship");
        setCustomCategory("");
        setNotes("");
        setReminderSchedule(7);
      }
    }
  }, [open, editData]);

  const handleSubmit = () => {
    const finalCategory = category === "Custom" ? customCategory.trim() : category;
    if (!title.trim() || !date || !finalCategory) return;
    onAdd({
      ...(editData ? { id: editData.id } : {}),
      title: title.trim(),
      date,
      category: finalCategory,
      notes: notes.trim(),
      reminderSchedule,
    });
    onOpenChange(false);
  };

  const reminderLabel = REMINDER_LABELS[editData?.reminderSchedule ?? 7] ?? `${editData?.reminderSchedule ?? 7} days before`;

  const displayCategory = editData?.category ?? category;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editData ? (editing ? "Edit date" : "Date details") : "Add important date"}</DialogTitle>
        </DialogHeader>

        {editData && !editing ? (
          /* Read-only detail view */
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-background/35 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-panel-foreground">{editData.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{displayCategory}</p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                <span className="rounded-md bg-background/40 px-2 py-1 text-muted-foreground">
                  {format(new Date(editData.date + "T00:00:00"), "PPP")}
                </span>
                <span className="rounded-md bg-background/40 px-2 py-1 text-muted-foreground">
                  Reminder: {reminderLabel}
                </span>
              </div>
            </div>
            {editData.notes && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">Notes</p>
                <p className="text-sm text-panel-foreground">{editData.notes}</p>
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
                  title={`Delete "${editData.title}"?`}
                  description="This will remove this date and cannot be undone."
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
                placeholder="e.g. Anniversary"
                autoFocus={!editData || editing}
                maxLength={120}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-background/40 p-1 text-xs">
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-lg px-3 py-1.5 font-semibold uppercase tracking-widest transition-colors ${
                        active
                          ? "bg-ambient-dim text-ambient border border-ambient/45"
                          : "text-muted-foreground hover:text-ambient border border-transparent"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              {category === "Custom" && (
                <Input
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="e.g. Moving Day"
                  className="mt-2"
                />
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Reminder schedule</Label>
              <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-background/40 p-1 text-xs">
                {REMINDER_OPTIONS.map((opt) => {
                  const active = reminderSchedule === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setReminderSchedule(opt.value)}
                      className={`rounded-lg px-3 py-1.5 font-semibold uppercase tracking-widest transition-colors ${
                        active
                          ? "bg-ambient-dim text-ambient border border-ambient/45"
                          : "text-muted-foreground hover:text-ambient border border-transparent"
                      }`}
                    >
                      {opt.label}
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
                placeholder="Any special plans or details..."
                rows={2}
              />
            </div>
          </div>
        )}

        <DialogFooter>
          <div className="flex gap-2 w-full justify-end">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              {editData && !editing ? "Close" : "Cancel"}
            </Button>
            {(editData && editing) || !editData ? (
              <Button onClick={handleSubmit} disabled={!title.trim() || !date || (category === "Custom" && !customCategory.trim())}>
                {editData ? "Save changes" : "Save date"}
              </Button>
            ) : null}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
