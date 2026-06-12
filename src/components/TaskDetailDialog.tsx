import { useEffect, useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, Pencil, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { ConfirmDelete } from "@/components/ConfirmDelete";

type TaskDetail = {
  id: string;
  title: string;
  details: string;
  priority: "Low" | "Medium" | "High";
  owner: string;
  dueDate: string | null;
  eta: string | null;
  done: boolean;
  addedBy?: string;
};

const PRIORITY_COLORS: Record<string, string> = {
  High: "border-destructive/45 text-destructive",
  Medium: "border-ambient/45 text-ambient",
  Low: "border-border text-muted-foreground",
};

export function TaskDetailDialog({
  task,
  myName,
  partnerName,
  open,
  onOpenChange,
  onSave,
  onDelete,
}: {
  task: TaskDetail | null;
  myName: string;
  partnerName: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSave: (id: string, updates: { title?: string; details?: string | null; priority?: "Low" | "Medium" | "High"; ownerLabel?: string | null; dueDate?: string | null; eta?: string | null }) => Promise<void>;
  onDelete?: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [owner, setOwner] = useState("");
  const [priority, setPriority] = useState<"Low" | "Medium" | "High">("Medium");
  const [hasDue, setHasDue] = useState(false);
  const [date, setDate] = useState<Date | undefined>();
  const [eta, setEta] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (task && open) {
      setEditing(false);
      setTitle(task.title);
      setDetails(task.details ?? "");
      setOwner(task.owner);
      setPriority(task.priority);
      if (task.dueDate) {
        setHasDue(true);
        setDate(new Date(task.dueDate + "T00:00:00"));
      } else {
        setHasDue(false);
        setDate(undefined);
      }
      setEta(task.eta ?? "");
    }
  }, [task, open]);

  if (!task) return null;

  const submit = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSave(task.id, {
        title: title.trim(),
        details: details.trim() || null,
        priority,
        ownerLabel: owner,
        dueDate: hasDue && date ? format(date, "yyyy-MM-dd") : null,
        eta: eta.trim() || null,
      });
      onOpenChange(false);
    } catch (e) {
      // Error handled by caller
    } finally {
      setSaving(false);
    }
  };

  const ownerOptions = [myName, partnerName, "Both"];
  const dueDateStr = date && !isNaN(date.getTime()) ? format(date, "PPP") : null;
  const diff = date && !isNaN(date.getTime())
    ? Math.round((date.getTime() - new Date().setHours(0,0,0,0)) / 86400000)
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit task" : "Task details"}</DialogTitle>
        </DialogHeader>

        {!editing ? (
          /* Read-only detail view */
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-background/35 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-panel-foreground">{task.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Owner: {task.owner}</p>
                </div>
                <span className={`rounded-full border px-2 py-0.5 text-[0.6rem] uppercase tracking-widest shrink-0 ${PRIORITY_COLORS[task.priority] ?? "border-border text-muted-foreground"}`}>
                  {task.priority}
                </span>
              </div>
              {task.details && (
                <p className="mt-2 text-xs text-muted-foreground">{task.details}</p>
              )}
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                {dueDateStr && (
                  <span className="rounded-md bg-background/40 px-2 py-1 text-muted-foreground">
                    Due {dueDateStr}
                    {diff !== null && (
                      <> · {diff === 0 ? "today" : diff === 1 ? "tomorrow" : diff < 0 ? `${Math.abs(diff)} day(s) overdue` : `${diff} days left`}</>
                    )}
                  </span>
                )}
                {task.eta && (
                  <span className="rounded-md bg-background/40 px-2 py-1 text-muted-foreground">
                    ETA: {task.eta}
                  </span>
                )}
              </div>
              <p className="mt-2 text-[0.65rem] text-muted-foreground">
                Status: {task.done ? "Completed" : "Active"}
              </p>
              {task.addedBy && (
                <p className="mt-2 text-right text-[0.6rem] text-muted-foreground">
                  Added by {task.addedBy}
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
                  onConfirm={() => { onDelete(task.id); onOpenChange(false); }}
                  title={`Delete "${task.title}"?`}
                  description="This will remove this task and cannot be undone."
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
            <div className="space-y-1.5"><Label>Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus /></div>
            <div className="space-y-1.5"><Label>Details</Label><Textarea value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Optional notes" rows={3} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Owner</Label>
                <Select value={owner} onValueChange={setOwner}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ownerOptions.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={priority} onValueChange={(v) => setPriority(v as "Low" | "Medium" | "High")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Low">Low</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <Label htmlFor="task-has-due" className="cursor-pointer">Has due date?</Label>
              <Switch id="task-has-due" checked={hasDue} onCheckedChange={setHasDue} />
            </div>
            {hasDue && (
              <div className="space-y-1.5">
                <Label>Due date</Label>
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
            )}
            <div className="space-y-1.5">
              <Label>ETA</Label>
              <Input value={eta} onChange={(e) => setEta(e.target.value)} placeholder="e.g. 2 hours, 3 days" />
            </div>
            <div className="text-xs text-muted-foreground">
              Status: {task.done ? "Completed" : "Active"}
            </div>
          </div>
        )}

        <DialogFooter>
          <div className="flex gap-2 w-full justify-end">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              {!editing ? "Close" : "Cancel"}
            </Button>
            {editing && (
              <Button onClick={submit} disabled={!title.trim() || (hasDue && !date) || saving}>
                {saving ? "Saving..." : "Save changes"}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
