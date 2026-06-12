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

type WishDetail = {
  id: string;
  title: string;
  details: string;
  priority: "Low" | "Medium" | "High";
  dueDate: string | null;
  isProduct: boolean;
  financesArranged: boolean;
  price: number;
  saved: number;
  done: boolean;
  addedBy?: string;
};

const PRIORITY_COLORS: Record<string, string> = {
  High: "border-destructive/45 text-destructive",
  Medium: "border-ambient/45 text-ambient",
  Low: "border-border text-muted-foreground",
};

export function WishDetailDialog({
  wish,
  open,
  onOpenChange,
  onSave,
  onDelete,
  cur = "$",
}: {
  wish: WishDetail | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSave: (id: string, updates: {
    title?: string;
    details?: string | null;
    priority?: "Low" | "Medium" | "High";
    dueDate?: string | null;
    isProduct?: boolean;
    financesArranged?: boolean;
    price?: number;
    saved?: number;
  }) => Promise<void>;
  onDelete?: (id: string) => void;
  cur?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [priority, setPriority] = useState<"Low" | "Medium" | "High">("Medium");
  const [hasDue, setHasDue] = useState(false);
  const [date, setDate] = useState<Date | undefined>();
  const [isProduct, setIsProduct] = useState(false);
  const [financesArranged, setFinancesArranged] = useState(false);
  const [price, setPrice] = useState("");
  const [saved, setSaved] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (wish && open) {
      setEditing(false);
      setTitle(wish.title);
      setDetails(wish.details ?? "");
      setPriority(wish.priority);
      if (wish.dueDate) {
        setHasDue(true);
        setDate(new Date(wish.dueDate + "T00:00:00"));
      } else {
        setHasDue(false);
        setDate(undefined);
      }
      setIsProduct(wish.isProduct);
      setFinancesArranged(wish.financesArranged);
      setPrice(String(wish.price));
      setSaved(String(wish.saved));
    }
  }, [wish, open]);

  if (!wish) return null;

  const submit = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSave(wish.id, {
        title: title.trim(),
        details: details.trim() || null,
        priority,
        dueDate: hasDue && date ? format(date, "yyyy-MM-dd") : null,
        isProduct,
        financesArranged: isProduct ? financesArranged : true,
        price: isProduct ? Number(price) || 0 : 0,
        saved: isProduct && !financesArranged ? Number(saved) || 0 : 0,
      });
      onOpenChange(false);
    } catch (e) {
      // Error handled by caller
    } finally {
      setSaving(false);
    }
  };

  const dueDateStr = date && !isNaN(date.getTime()) ? format(date, "PPP") : null;
  const pct = wish.isProduct && !wish.financesArranged && wish.price > 0
    ? Math.min(100, Math.round((wish.saved / wish.price) * 100))
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit wishlist item" : "Wishlist details"}</DialogTitle>
        </DialogHeader>

        {!editing ? (
          /* Read-only detail view */
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-background/35 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-panel-foreground">{wish.title}</p>
                  {wish.details && <p className="text-xs text-muted-foreground mt-0.5">{wish.details}</p>}
                </div>
                <span className={`rounded-full border px-2 py-0.5 text-[0.6rem] uppercase tracking-widest shrink-0 ${PRIORITY_COLORS[wish.priority] ?? "border-border text-muted-foreground"}`}>
                  {wish.priority}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                {dueDateStr && (
                  <span className="rounded-md bg-background/40 px-2 py-1 text-muted-foreground">
                    Due {dueDateStr}
                  </span>
                )}
                <span className="rounded-md bg-background/40 px-2 py-1 text-muted-foreground">
                  {wish.done ? "Fulfilled ✓" : "Active"}
                </span>
              </div>
              {wish.isProduct && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Product · {cur}{wish.price}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[0.55rem] uppercase tracking-widest ${wish.financesArranged ? "border-ambient/45 bg-ambient-dim text-ambient" : "border-border text-muted-foreground"}`}>
                      {wish.financesArranged ? "Arranged" : "Not arranged"}
                    </span>
                  </div>
                  {!wish.financesArranged && wish.price > 0 && (
                    <>
                      <div className="h-2 overflow-hidden rounded-full bg-background">
                        <div className="h-full rounded-full bg-ambient shadow-glow" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-[0.65rem] text-muted-foreground tabular-nums">
                        {cur}{wish.saved} saved · {pct}%
                      </p>
                    </>
                  )}
                </div>
              )}
              {wish.addedBy && (
                <p className="mt-2 text-right text-[0.6rem] text-muted-foreground">
                  Added by {wish.addedBy}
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
                  onConfirm={() => { onDelete(wish.id); onOpenChange(false); }}
                  title={`Delete "${wish.title}"?`}
                  description="This will remove this wishlist item and cannot be undone."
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
            <div className="space-y-1.5"><Label>Details</Label><Textarea value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Optional notes" rows={2} /></div>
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

            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <Label htmlFor="wish-has-due" className="cursor-pointer">Has due date?</Label>
              <Switch id="wish-has-due" checked={hasDue} onCheckedChange={setHasDue} />
            </div>
            {hasDue && (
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
            )}

            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <Label htmlFor="wish-is-product" className="cursor-pointer">This is a product</Label>
              <Switch id="wish-is-product" checked={isProduct} onCheckedChange={setIsProduct} />
            </div>

            {isProduct && (
              <>
                <div className="space-y-1.5"><Label>Price</Label><Input type="number" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" /></div>
                <div className="flex items-center justify-between rounded-md border border-border p-3">
                  <Label htmlFor="wish-fin" className="cursor-pointer">Finances arranged?</Label>
                  <Switch id="wish-fin" checked={financesArranged} onCheckedChange={setFinancesArranged} />
                </div>
                {!financesArranged && (
                  <div className="space-y-1.5"><Label>Saved so far</Label><Input type="number" inputMode="decimal" value={saved} onChange={(e) => setSaved(e.target.value)} placeholder="0" /></div>
                )}
              </>
            )}

            <div className="text-xs text-muted-foreground">
              Status: {wish.done ? "Fulfilled" : "Active"}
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
