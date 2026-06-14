import { useState, useMemo, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  ShoppingCart, Plus, Trash2, Apple, Milk, Beef, Package, MoreHorizontal,
  X, CheckCheck, Sparkles, Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  listShoppingItems, createShoppingItem, toggleShoppingItem, deleteShoppingItem, clearCheckedItems,
} from "@/lib/shopping.functions";
import { useCurrencySymbol } from "@/lib/app-store";

const CATEGORIES = [
  { id: "Produce", label: "Produce", icon: Apple },
  { id: "Dairy", label: "Dairy", icon: Milk },
  { id: "Meat", label: "Meat", icon: Beef },
  { id: "Pantry", label: "Pantry", icon: Package },
  { id: "Other", label: "Other", icon: MoreHorizontal },
];

type ShoppingItem = {
  id: string;
  title: string;
  category: string;
  quantity: number;
  unit: string;
  checked: boolean;
  created_by: string;
};

export function ShoppingListPanel({
  coupleId, myId, myName, partnerName, children,
}: {
  coupleId: string | undefined;
  myId: string | undefined;
  myName: string;
  partnerName: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["shopping-items", coupleId],
    queryFn: () => listShoppingItems(),
    enabled: !!coupleId,
  });

  // Realtime sync
  useEffect(() => {
    if (!coupleId) return;
    const ch = supabase
      .channel(`shopping:${coupleId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shopping_items", filter: `couple_id=eq.${coupleId}` },
        () => qc.invalidateQueries({ queryKey: ["shopping-items", coupleId] }),
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [coupleId, qc]);

  const items: ShoppingItem[] = useMemo(() => (data?.items ?? []).map((r: any) => ({
    id: r.id, title: r.title, category: r.category ?? "Other",
    quantity: Number(r.quantity) || 1, unit: r.unit ?? "pcs",
    checked: !!r.checked, created_by: r.created_by,
  })), [data]);

  const unchecked = items.filter((i) => !i.checked);
  const checked = items.filter((i) => i.checked);

  // Group unchecked items by category
  const grouped = useMemo(() => {
    const map = new Map<string, ShoppingItem[]>();
    for (const cat of CATEGORIES) {
      const catItems = unchecked.filter((i) => i.category === cat.id);
      if (catItems.length > 0) map.set(cat.id, catItems);
    }
    return map;
  }, [unchecked]);

  const totalUnchecked = unchecked.length;
  const totalChecked = checked.length;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children ?? (
          <button
            type="button"
            className="flex items-center gap-2 rounded-xl border border-ambient/35 bg-ambient-dim px-4 py-2.5 text-left transition-colors hover:border-ambient/60 hover:bg-ambient/15"
          >
            <ShoppingCart className="h-5 w-5 text-ambient" />
            <span className="text-sm font-semibold text-ambient">
              Shopping list {totalUnchecked > 0 && <span className="ml-1 rounded-full bg-ambient/20 px-1.5 py-0.5 text-xs">{totalUnchecked}</span>}
            </span>
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-ambient" />
            Shopping list
            {totalUnchecked > 0 && (
              <span className="ml-auto rounded-full bg-ambient-dim px-2 py-0.5 text-xs font-semibold text-ambient tabular-nums">
                {totalUnchecked} items
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 py-2">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-ambient" />
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
              <Sparkles className="h-8 w-8 text-ambient opacity-60" />
              <p className="text-sm text-muted-foreground">Shopping list is empty</p>
              <p className="text-xs text-muted-foreground">Add items you need to buy together</p>
            </div>
          ) : (
            <>
              {/* Unchecked items grouped by category */}
              {Array.from(grouped.entries()).map(([catId, catItems]) => {
                const CatIcon = CATEGORIES.find((c) => c.id === catId)?.icon ?? Package;
                return (
                  <div key={catId}>
                    <div className="mb-1.5 flex items-center gap-2 px-1">
                      <CatIcon className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-[0.6rem] font-semibold uppercase tracking-widest text-muted-foreground">
                        {catId}
                      </span>
                      <span className="text-[0.55rem] text-muted-foreground tabular-nums">{catItems.length}</span>
                    </div>
                    <div className="space-y-1">
                      {catItems.map((item) => (
                        <ShoppingItemRow
                          key={item.id}
                          item={item}
                          onToggle={async () => {
                            await toggleShoppingItem({ id: item.id, checked: true });
                            qc.invalidateQueries({ queryKey: ["shopping-items", coupleId] });
                          }}
                          onDelete={async () => {
                            await deleteShoppingItem({ id: item.id });
                            qc.invalidateQueries({ queryKey: ["shopping-items", coupleId] });
                          }}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Checked items */}
              {checked.length > 0 && (
                <div className="pt-2 border-t border-border/50">
                  <div className="mb-1.5 flex items-center justify-between px-1">
                    <span className="text-[0.6rem] font-semibold uppercase tracking-widest text-muted-foreground">
                      Purchased ({checked.length})
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await clearCheckedItems();
                        qc.invalidateQueries({ queryKey: ["shopping-items", coupleId] });
                        toast.success("Checked items cleared");
                      }}
                      className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                    >
                      Clear all
                    </button>
                  </div>
                  <div className="space-y-1 opacity-60">
                    {checked.map((item) => (
                      <ShoppingItemRow
                        key={item.id}
                        item={item}
                        checked
                        onToggle={async () => {
                          await toggleShoppingItem({ id: item.id, checked: false });
                          qc.invalidateQueries({ queryKey: ["shopping-items", coupleId] });
                        }}
                        onDelete={async () => {
                          await deleteShoppingItem({ id: item.id });
                          qc.invalidateQueries({ queryKey: ["shopping-items", coupleId] });
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Add item bar */}
        <AddItemBar
          coupleId={coupleId}
          qc={qc}
        />
      </DialogContent>
    </Dialog>
  );
}

function ShoppingItemRow({
  item, checked: forceChecked, onToggle, onDelete,
}: {
  item: ShoppingItem;
  checked?: boolean;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex items-center gap-2 rounded-lg border border-border bg-background/35 px-2.5 py-2 transition-colors hover:bg-background/50">
      <Checkbox
        checked={forceChecked ?? item.checked}
        onCheckedChange={onToggle}
        className="shrink-0"
        aria-label={item.checked ? "Uncheck item" : "Check item"}
      />
      <div className="flex-1 min-w-0">
        <p className={`text-sm ${item.checked ? "line-through text-muted-foreground" : "text-foreground"}`}>
          {item.title}
        </p>
        <p className="text-[0.65rem] text-muted-foreground tabular-nums">
          {item.quantity}× {item.unit}
        </p>
      </div>
      <button
        type="button"
        onClick={onDelete}
        className="shrink-0 rounded p-1 text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100"
        aria-label="Delete item"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function AddItemBar({ coupleId, qc }: { coupleId: string | undefined; qc: any }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Produce");
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState("pcs");
  const [busy, setBusy] = useState(false);

  const add = async () => {
    const t = title.trim();
    if (!t) return;
    setBusy(true);
    try {
      await createShoppingItem({ title: t, category, quantity, unit });
      setTitle("");
      qc.invalidateQueries({ queryKey: ["shopping-items", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to add item");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-end gap-2 border-t border-border pt-3">
      <div className="flex-1 space-y-1.5">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); add(); } }}
          placeholder="Add item…"
          className="text-sm"
          disabled={busy}
        />
        <div className="flex gap-1.5">
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="h-7 text-[0.65rem] w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c.id} value={c.id} className="text-xs">{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              className="w-10 rounded-md border border-border bg-background/60 px-1.5 py-1 text-xs text-center tabular-nums outline-none focus:border-ambient"
            />
            <input
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-14 rounded-md border border-border bg-background/60 px-1.5 py-1 text-xs outline-none focus:border-ambient"
              placeholder="pcs"
            />
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={add}
        disabled={busy || !title.trim()}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ambient text-ambient-foreground shadow-glow transition hover:brightness-110 disabled:opacity-50"
        aria-label="Add item"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
      </button>
    </div>
  );
}
