import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2, Plus } from "lucide-react";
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
import { listCategories, createCategory, deleteCategory } from "@/lib/categories.functions";

export function CategoriesDialog({
  open,
  onOpenChange,
  coupleId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  coupleId?: string;
}) {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["categories", coupleId],
    queryFn: () => listCategories(),
    enabled: open && !!coupleId,
  });
  const [name, setName] = useState("");
  const categories = (data?.categories ?? []) as { id: string; name: string }[];

  const add = async () => {
    const n = name.trim();
    if (!n) return;
    try {
      await createCategory({ name: n });
      setName("");
      qc.invalidateQueries({ queryKey: ["categories", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  const remove = async (id: string) => {
    try {
      await deleteCategory({ id });
      qc.invalidateQueries({ queryKey: ["categories", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Expense categories</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <div className="space-y-1.5">
            <Label>New category</Label>
            <div className="flex gap-2">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Groceries, Utilities"
                onKeyDown={(e) => e.key === "Enter" && add()}
              />
              <Button onClick={add} disabled={!name.trim()}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
            {categories.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-md border border-border bg-background/40 px-3 py-2 text-sm"
              >
                <span>{c.name}</span>
                <button
                  onClick={() => remove(c.id)}
                  aria-label="Delete"
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {categories.length === 0 && (
              <p className="text-center text-xs text-muted-foreground">No categories yet.</p>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
