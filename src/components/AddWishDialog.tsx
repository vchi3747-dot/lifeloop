import { useState } from "react";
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

export type NewWish = {
  title: string;
  details: string;
  priority: "Low" | "Medium" | "High";
  dueDate: string | null;
  isProduct: boolean;
  financesArranged: boolean;
  price: number;
  saved: number;
};

export function AddWishDialog({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onAdd: (w: NewWish) => void;
}) {
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [priority, setPriority] = useState<"Low" | "Medium" | "High">("Medium");
  const [hasDue, setHasDue] = useState(false);
  const [date, setDate] = useState<Date | undefined>();
  const [isProduct, setIsProduct] = useState(false);
  const [financesArranged, setFinancesArranged] = useState(false);
  const [price, setPrice] = useState("");
  const [saved, setSaved] = useState("");

  const reset = () => {
    setTitle("");
    setDetails("");
    setPriority("Medium");
    setHasDue(false);
    setDate(undefined);
    setIsProduct(false);
    setFinancesArranged(false);
    setPrice("");
    setSaved("");
  };

  const submit = () => {
    if (!title.trim()) return;
    onAdd({
      title: title.trim(),
      details: details.trim(),
      priority,
      dueDate: hasDue && date ? format(date, "yyyy-MM-dd") : null,
      isProduct,
      financesArranged: isProduct ? financesArranged : true,
      price: isProduct ? Number(price) || 0 : 0,
      saved: isProduct && !financesArranged ? Number(saved) || 0 : 0,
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
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New wishlist item</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Oak dining chairs"
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label>Details</Label>
            <Textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Optional notes"
              rows={2}
            />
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

          <div className="flex items-center justify-between rounded-md border border-border p-3">
            <Label htmlFor="wish-has-due" className="cursor-pointer">
              Has due date?
            </Label>
            <Switch id="wish-has-due" checked={hasDue} onCheckedChange={setHasDue} />
          </div>
          {hasDue && (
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
          )}

          <div className="flex items-center justify-between rounded-md border border-border p-3">
            <Label htmlFor="wish-is-product" className="cursor-pointer">
              This is a product
            </Label>
            <Switch id="wish-is-product" checked={isProduct} onCheckedChange={setIsProduct} />
          </div>

          {isProduct && (
            <>
              <div className="space-y-1.5">
                <Label>Price</Label>
                <Input
                  type="number"
                  inputMode="decimal"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0"
                />
              </div>
              <div className="flex items-center justify-between rounded-md border border-border p-3">
                <Label htmlFor="wish-fin" className="cursor-pointer">
                  Finances arranged?
                </Label>
                <Switch
                  id="wish-fin"
                  checked={financesArranged}
                  onCheckedChange={setFinancesArranged}
                />
              </div>
              {!financesArranged && (
                <div className="space-y-1.5">
                  <Label>Saved so far</Label>
                  <Input
                    type="number"
                    inputMode="decimal"
                    value={saved}
                    onChange={(e) => setSaved(e.target.value)}
                    placeholder="0"
                  />
                </div>
              )}
            </>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!title.trim() || (hasDue && !date)}>
            Add wish
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
