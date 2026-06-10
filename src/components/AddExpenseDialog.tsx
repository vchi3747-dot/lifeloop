import { useState, useEffect } from "react";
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

export type NewExpense = {
  id?: string;
  itemName: string;
  amount: number;
  category: string;
  subcategory?: string;
  paidBy: string;
  notes: string;
  spentOn: string;
  isIncome?: boolean;
};

export const INCOME_CATEGORIES = ["Salary", "Freelance", "Business", "Investments", "Gifts", "Other"];

export function AddExpenseDialog({
  open,
  onOpenChange,
  onAdd,
  myName,
  partnerName,
  categories,
  subcategories = [],
  defaultIsIncome = false,
  editData,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onAdd: (e: NewExpense) => void;
  myName: string;
  partnerName: string;
  categories: string[];
  subcategories: string[];
  defaultIsIncome?: boolean;
  editData?: NewExpense | null;
}) {
  const [itemName, setItemName] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(categories[0] ?? "Other");
  const [subcategory, setSubcategory] = useState("");
  const [paidBy, setPaidBy] = useState(myName);
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState<Date>(new Date());
  const [isIncome, setIsIncome] = useState(defaultIsIncome);
  const isEditing = !!editData;

  useEffect(() => {
    if (open) {
      if (editData) {
        setItemName(editData.itemName);
        setAmount(String(editData.amount));
        setCategory(editData.category);
        setSubcategory(editData.subcategory ?? "");
        setPaidBy(editData.paidBy);
        setNotes(editData.notes);
        setDate(new Date(editData.spentOn));
        setIsIncome(!!editData.isIncome);
      } else {
        setItemName("");
        setAmount("");
        setCategory(defaultIsIncome ? INCOME_CATEGORIES[0] : (categories[0] ?? "Other"));
        setSubcategory("");
        setPaidBy(myName);
        setNotes("");
        setDate(new Date());
        setIsIncome(defaultIsIncome);
      }
    }
  }, [open, categories, myName, defaultIsIncome, editData]);

  const currentCategories = isIncome ? INCOME_CATEGORIES : categories;

  // Sync category when switching between income/expense
  const handleIsIncomeChange = (v: boolean) => {
    setIsIncome(v);
    if (!editData) {
      setCategory(v ? INCOME_CATEGORIES[0] : (categories[0] ?? "Other"));
    }
  };

  const submit = () => {
    const n = Number(amount);
    if (!itemName.trim() || !n || n <= 0 || !category) return;
    onAdd({
      ...(editData?.id ? { id: editData.id } : {}),
      itemName: itemName.trim(),
      amount: n,
      category,
      subcategory: subcategory.trim() || undefined,
      paidBy,
      notes: notes.trim(),
      spentOn: date.toISOString().slice(0, 10),
      isIncome,
    });
    onOpenChange(false);
  };

  const paidOptions = [myName, partnerName];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? (isIncome ? "Edit income" : "Edit expense") : (isIncome ? "Add income" : "Add expense")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="inline-flex items-center gap-1 rounded-full border border-border bg-background/40 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => handleIsIncomeChange(false)}
              className={`rounded-full px-3 py-1 font-semibold uppercase tracking-widest transition-colors ${
                !isIncome
                  ? "bg-destructive-dim text-destructive border border-destructive/30"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => handleIsIncomeChange(true)}
              className={`rounded-full px-3 py-1 font-semibold uppercase tracking-widest transition-colors ${
                isIncome
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Income
            </button>
          </div>
          <div className="space-y-1.5">
            <Label>{isIncome ? "Source" : "Item"}</Label>
            <Input
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder={isIncome ? "e.g. Salary, Freelance" : "e.g. Groceries at More"}
              autoFocus
              maxLength={80}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Amount</Label>
              <Input
                type="number"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn("w-full justify-start text-left font-normal")}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(date, "PPP")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(d) => d && setDate(d)}
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{isIncome ? "Income category" : "Category"}</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {currentCategories.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {!isIncome && (
              <div className="space-y-1.5">
                <Label>Subcategory</Label>
                <Input
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  placeholder={subcategories.length > 0 ? `e.g. ${subcategories.slice(0, 3).join(", ")}...` : "e.g. Groceries, Utilities, etc."}
                  maxLength={120}
                />
                {subcategories.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {subcategories.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSubcategory(s)}
                        className={`rounded-full border px-2 py-0.5 text-[0.6rem] font-medium transition-colors ${
                          subcategory === s
                            ? "border-ambient/45 bg-ambient-dim text-ambient"
                            : "border-border text-muted-foreground hover:border-ambient/35 hover:text-ambient"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{isIncome ? "Received by" : "Paid by"}</Label>
              <div className="inline-flex items-center gap-1 rounded-full border border-border bg-background/40 p-0.5 text-xs">
                {paidOptions.map((o) => {
                  const active = paidBy === o;
                  return (
                    <button
                      key={o}
                      type="button"
                      onClick={() => setPaidBy(o)}
                      className={`rounded-full px-3 py-1 font-semibold uppercase tracking-widest transition-colors ${
                        active
                          ? "border-ambient/45 bg-ambient-dim text-ambient"
                          : "text-muted-foreground hover:text-ambient"
                      }`}
                    >
                      {o}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes"
              rows={2}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!itemName.trim() || !amount || Number(amount) <= 0}>
            {isEditing ? "Save changes" : (isIncome ? "Add income" : "Add expense")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
