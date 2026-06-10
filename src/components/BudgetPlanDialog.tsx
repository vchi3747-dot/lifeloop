import { useState, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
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
import { listCategories } from "@/lib/categories.functions";
import { listBudgets, upsertBudget } from "@/lib/money.functions";

export function BudgetPlanDialog({
  open,
  onOpenChange,
  coupleId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  coupleId?: string;
}) {
  const qc = useQueryClient();
  const { data: catsData } = useQuery({
    queryKey: ["categories", coupleId],
    queryFn: () => listCategories(),
    enabled: open && !!coupleId,
  });
  const { data: budgetsData } = useQuery({
    queryKey: ["budgets", coupleId],
    queryFn: () => listBudgets(),
    enabled: open && !!coupleId,
  });
  const categories = (catsData?.categories ?? []) as { id: string; name: string }[];
  const budgets = (budgetsData?.budgets ?? []) as {
    category: string;
    subcategory: string | null;
    planned: number;
    period: string;
  }[];

  const planMap = useMemo(() => {
    const m: Record<string, { monthly: string; yearly: string }> = {};
    for (const c of categories) m[c.name] = { monthly: "", yearly: "" };
    for (const b of budgets) {
      if (!m[b.category]) m[b.category] = { monthly: "", yearly: "" };
      if (b.period === "yearly") m[b.category].yearly = String(b.planned || "");
      else m[b.category].monthly = String(b.planned || "");
    }
    return m;
  }, [categories, budgets]);

  const [values, setValues] = useState<Record<string, { monthly: string; yearly: string }>>({});
  useEffect(() => {
    if (open) setValues(planMap);
  }, [open, planMap]);

  const setVal = (cat: string, period: "monthly" | "yearly", v: string) => {
    setValues((prev) => ({
      ...prev,
      [cat]: { ...(prev[cat] ?? { monthly: "", yearly: "" }), [period]: v },
    }));
  };

  const save = async () => {
    try {
      const ops: Promise<unknown>[] = [];
      for (const c of categories) {
        const v = values[c.name] ?? { monthly: "", yearly: "" };
        const m = Number(v.monthly) || 0;
        const y = Number(v.yearly) || 0;
        ops.push(upsertBudget({ category: c.name, period: "monthly", planned: m }));
        ops.push(upsertBudget({ category: c.name, period: "yearly", planned: y }));
      }
      await Promise.all(ops);
      qc.invalidateQueries({ queryKey: ["budgets", coupleId] });
      toast.success("Budget plan saved");
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[100dvh] w-screen max-w-none flex-col gap-4 rounded-none p-5 sm:h-[90vh] sm:w-[min(720px,95vw)] sm:rounded-lg sm:p-6">
        <DialogHeader>
          <DialogTitle>Plan budget by category</DialogTitle>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <div className="grid grid-cols-[1fr_120px_120px] gap-2 px-1 text-xs uppercase tracking-widest text-muted-foreground">
            <span>Category</span>
            <span>Monthly</span>
            <span>Yearly</span>
          </div>
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
            {categories.map((c) => (
              <div
                key={c.id}
                className="grid grid-cols-[1fr_120px_120px] items-center gap-2 rounded-md border border-border bg-background/40 px-3 py-2"
              >
                <Label className="text-sm font-normal">{c.name}</Label>
                <Input
                  type="number"
                  value={values[c.name]?.monthly ?? ""}
                  onChange={(e) => setVal(c.name, "monthly", e.target.value)}
                  placeholder="0"
                />
                <Input
                  type="number"
                  value={values[c.name]?.yearly ?? ""}
                  onChange={(e) => setVal(c.name, "yearly", e.target.value)}
                  placeholder="0"
                />
              </div>
            ))}
            {categories.length === 0 && (
              <p className="text-center text-xs text-muted-foreground">Add categories first.</p>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} disabled={categories.length === 0}>
            Save plan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
