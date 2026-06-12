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
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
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

export type NewTask = {
  title: string;
  details: string;
  owner: string;
  priority: "Low" | "Medium" | "High";
  dueDate: string | null;
  eta: string | null;
};

export function AddTaskDialog({
  open,
  onOpenChange,
  onAdd,
  myName,
  partnerName,
  initialDate,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onAdd: (t: NewTask) => void;
  myName: string;
  partnerName: string;
  initialDate?: Date | null;
}) {
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [owner, setOwner] = useState<string>(myName);
  const [priority, setPriority] = useState<"Low" | "Medium" | "High">("Medium");
  const [hasDue, setHasDue] = useState(false);
  const [date, setDate] = useState<Date | undefined>();
  const [eta, setEta] = useState("");

  // Prefill when opened with a date from the calendar
  useEffect(() => {
    if (open && initialDate) {
      setHasDue(true);
      setDate(initialDate);
    }
  }, [open, initialDate]);

  const reset = () => {
    setTitle("");
    setDetails("");
    setOwner(myName);
    setPriority("Medium");
    setHasDue(false);
    setDate(undefined);
    setEta("");
  };

  const submit = () => {
    if (!title.trim()) return;
    onAdd({
      title: title.trim(),
      details: details.trim(),
      owner,
      priority,
      dueDate: hasDue && date ? format(date, "yyyy-MM-dd") : null,
      eta: eta.trim() || null,
    });
    reset();
    onOpenChange(false);
  };

  const ownerOptions = [myName, partnerName, "Both"];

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
          <DialogTitle>New task</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Book anniversary dinner"
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label>Details</Label>
            <Textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Optional notes"
              rows={3}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Owner</Label>
              <Select value={owner} onValueChange={setOwner}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ownerOptions.map((o) => (
                    <SelectItem key={o} value={o}>
                      {o}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select
                value={priority}
                onValueChange={(v) => setPriority(v as "Low" | "Medium" | "High")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center justify-between rounded-md border border-border p-3">
            <Label htmlFor="task-has-due" className="cursor-pointer">
              Has due date?
            </Label>
            <Switch id="task-has-due" checked={hasDue} onCheckedChange={setHasDue} />
          </div>
          {hasDue && (
            <div className="space-y-1.5">
              <Label>Due date</Label>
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
          )}
          <div className="space-y-1.5">
            <Label>ETA</Label>
            <Input
              value={eta}
              onChange={(e) => setEta(e.target.value)}
              placeholder="e.g. 2 hours, 3 days"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!title.trim() || (hasDue && !date)}>
            Add task
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
