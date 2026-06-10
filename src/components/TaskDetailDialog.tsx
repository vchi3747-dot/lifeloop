import { useEffect, useState } from "react";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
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

type TaskDetail = {
  id: string;
  title: string;
  details: string;
  priority: "Low" | "Medium" | "High";
  owner: string;
  dueDate: string | null;
  eta: string | null;
  done: boolean;
};

export function TaskDetailDialog({
  task,
  myName,
  partnerName,
  open,
  onOpenChange,
  onSave,
}: {
  task: TaskDetail | null;
  myName: string;
  partnerName: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSave: (id: string, updates: { title?: string; details?: string | null; priority?: "Low" | "Medium" | "High"; ownerLabel?: string | null; dueDate?: string | null; eta?: string | null }) => Promise<void>;
}) {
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Edit task</DialogTitle></DialogHeader>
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
                    {date ? format(date, "PPP") : "Pick a date"}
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
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={!title.trim() || (hasDue && !date) || saving}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
