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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type BudgetEditData = {
  id: string;
  category: string;
  subcategory: string | null;
  planned: number;
  spent: number;
  period: string;
  isSubcategory: boolean;
};

export function BudgetEditDialog({
  open,
  onOpenChange,
  editData,
  onSave,
  onDelete,
  categories = [],
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editData: BudgetEditData | null;
  onSave: (data: { id: string; category?: string; subcategory?: string; planned?: number; spent?: number }) => void;
  onDelete?: (id: string) => void;
  categories?: string[];
}) {
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [planned, setPlanned] = useState("");
  const [spent, setSpent] = useState("");
  const [period, setPeriod] = useState("monthly");

  useEffect(() => {
    if (open && editData) {
      setCategory(editData.category);
      setSubcategory(editData.subcategory ?? "");
      setPlanned(String(editData.planned));
      setSpent(String(editData.spent));
      setPeriod(editData.period === "yearly" ? "yearly" : "monthly");
    }
  }, [open, editData]);

  if (!editData) return null;

  const isSub = !!editData.isSubcategory;

  const handleSave = () => {
    const patch: { id: string; category?: string; subcategory?: string; planned?: number; spent?: number } = {
      id: editData.id,
      category: category.trim(),
      planned: Number(planned) || 0,
      spent: Number(spent) || 0,
    };
    if (isSub && subcategory.trim()) {
      patch.subcategory = subcategory.trim();
    }
    onSave(patch);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isSub ? "Edit subcategory budget" : "Edit category budget"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {isSub ? (
            <>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Input value={category} disabled className="text-sm text-muted-foreground" />
              </div>
              <div className="space-y-1.5">
                <Label>Subcategory</Label>
                <Input
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  placeholder="Subcategory name"
                  maxLength={120}
                  autoFocus
                />
              </div>
            </>
          ) : (
            <div className="space-y-1.5">
              <Label>Category</Label>
              {categories.length > 0 ? (
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Category name"
                  maxLength={120}
                  autoFocus
                />
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Planned amount</Label>
              <Input
                type="number"
                inputMode="decimal"
                value={planned}
                onChange={(e) => setPlanned(e.target.value)}
                placeholder="0"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Spent amount</Label>
              <Input
                type="number"
                inputMode="decimal"
                value={spent}
                onChange={(e) => setSpent(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Period</Label>
            <Select value={period} onValueChange={setPeriod} disabled>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="yearly">Yearly</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter className="flex items-center justify-between sm:justify-between">
          <div>
            {onDelete && (
              <Button
                variant="ghost"
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={() => {
                  onDelete(editData.id);
                  onOpenChange(false);
                }}
              >
                Delete
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave}>Save changes</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
