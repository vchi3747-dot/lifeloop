import { useState, useEffect } from "react";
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

export type NewDate = {
  title: string;
  date: string;
  category: string;
  notes: string;
  reminderSchedule: number;
};

export type DateEditData = NewDate & { id: string };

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
  editData,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onAdd: (d: NewDate & { id?: string }) => void;
  editData?: DateEditData | null;
}) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [category, setCategory] = useState("Relationship");
  const [notes, setNotes] = useState("");
  const [reminderSchedule, setReminderSchedule] = useState(7);
  const [customCategory, setCustomCategory] = useState("");

  useEffect(() => {
    if (open) {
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editData ? "Edit date" : "Add important date"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Anniversary"
              autoFocus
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
        <DialogFooter className="mt-4 flex gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>
            {editData ? "Save changes" : "Save date"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
