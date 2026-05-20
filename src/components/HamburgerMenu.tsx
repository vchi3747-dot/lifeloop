import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Menu, Lock, Settings as SettingsIcon, Plus, Trash2, MessageCircle, KeyRound, X, Tag, PieChart, UserCircle } from "lucide-react";
import { CategoriesDialog } from "@/components/CategoriesDialog";
import { BudgetPlanDialog } from "@/components/BudgetPlanDialog";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { listVaultItems, createVaultItem, deleteVaultItem } from "@/lib/vault.functions";

type VaultItem = {
  id: string;
  label: string;
  value: string;
  category: string | null;
  created_at: string;
};

export function HamburgerMenu({ coupleId }: { coupleId: string | undefined }) {
  const [open, setOpen] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <button
            type="button"
            aria-label="Open menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-console/70 text-foreground transition-colors hover:border-ambient/45 hover:text-ambient focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <Menu className="h-5 w-5" />
          </button>
        </SheetTrigger>
        <SheetContent side="right" className="w-72 border-border bg-console text-foreground">
          <SheetHeader>
            <SheetTitle className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
              Menu
            </SheetTitle>
          </SheetHeader>
          <nav className="mt-6 flex flex-col gap-1">
            <Link
              to="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-lg border border-border bg-background/40 px-3 py-3 text-sm font-medium transition-colors hover:border-ambient/45 hover:bg-ambient-dim hover:text-ambient"
            >
              <UserCircle className="h-4 w-4" />
              <div className="flex-1">
                <div>Profile</div>
                <div className="text-[0.65rem] font-normal uppercase tracking-[0.2em] text-muted-foreground">Name, partner, dates</div>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setVaultOpen(true);
              }}
              className="flex items-center gap-3 rounded-lg border border-border bg-background/40 px-3 py-3 text-left text-sm font-medium transition-colors hover:border-ambient/45 hover:bg-ambient-dim hover:text-ambient"
            >
              <Lock className="h-4 w-4" />
              <div className="flex-1">
                <div>Vault</div>
                <div className="text-[0.65rem] font-normal uppercase tracking-[0.2em] text-muted-foreground">
                  Shared secrets & saved chats
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => { setOpen(false); setCategoriesOpen(true); }}
              className="flex items-center gap-3 rounded-lg border border-border bg-background/40 px-3 py-3 text-left text-sm font-medium transition-colors hover:border-ambient/45 hover:bg-ambient-dim hover:text-ambient"
            >
              <Tag className="h-4 w-4" />
              <div className="flex-1">
                <div>Expense categories</div>
                <div className="text-[0.65rem] font-normal uppercase tracking-[0.2em] text-muted-foreground">Manage list</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => { setOpen(false); setBudgetOpen(true); }}
              className="flex items-center gap-3 rounded-lg border border-border bg-background/40 px-3 py-3 text-left text-sm font-medium transition-colors hover:border-ambient/45 hover:bg-ambient-dim hover:text-ambient"
            >
              <PieChart className="h-4 w-4" />
              <div className="flex-1">
                <div>Plan budget</div>
                <div className="text-[0.65rem] font-normal uppercase tracking-[0.2em] text-muted-foreground">Monthly & yearly per category</div>
              </div>
            </button>
            <Link
              to="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-lg border border-border bg-background/40 px-3 py-3 text-sm font-medium transition-colors hover:border-ambient/45 hover:bg-ambient-dim hover:text-ambient"
            >
              <SettingsIcon className="h-4 w-4" />
              <div className="flex-1">
                <div>Settings</div>
                <div className="text-[0.65rem] font-normal uppercase tracking-[0.2em] text-muted-foreground">
                  Profile, couple, lock
                </div>
              </div>
            </Link>
          </nav>
        </SheetContent>
      </Sheet>

      <VaultDrawer open={vaultOpen} onOpenChange={setVaultOpen} coupleId={coupleId} />
      <CategoriesDialog open={categoriesOpen} onOpenChange={setCategoriesOpen} coupleId={coupleId} />
      <BudgetPlanDialog open={budgetOpen} onOpenChange={setBudgetOpen} coupleId={coupleId} />
    </>
  );
}

export function VaultDrawer({
  open,
  onOpenChange,
  coupleId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coupleId: string | undefined;
}) {
  const qc = useQueryClient();
  const listFn = useServerFn(listVaultItems);
  const createFn = useServerFn(createVaultItem);
  const deleteFn = useServerFn(deleteVaultItem);

  const { data } = useQuery({
    queryKey: ["vault", coupleId],
    queryFn: () => listFn(),
    enabled: !!coupleId && open,
  });

  const [label, setLabel] = useState("");
  const [value, setValue] = useState("");
  const [category, setCategory] = useState("note");

  const items = (data?.items ?? []) as VaultItem[];

  const add = async () => {
    if (!label.trim() || !value.trim()) return;
    try {
      await createFn({ data: { label: label.trim(), value: value.trim(), category } });
      setLabel("");
      setValue("");
      qc.invalidateQueries({ queryKey: ["vault", coupleId] });
      toast.success("Saved to vault");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    }
  };

  const remove = async (id: string) => {
    try {
      await deleteFn({ data: { id } });
      qc.invalidateQueries({ queryKey: ["vault", coupleId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete");
    }
  };

  const iconFor = (cat: string | null) => {
    if (cat === "chat") return MessageCircle;
    if (cat === "secret") return KeyRound;
    return Lock;
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full border-border bg-console text-foreground sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            <Lock className="h-4 w-4 text-ambient" />
            Vault
          </SheetTitle>
        </SheetHeader>

        <div className="mt-5 space-y-3 rounded-xl border border-border bg-background/40 p-3">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Add to vault
          </p>
          <div className="flex gap-2">
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Label (e.g. Wi‑Fi)"
              className="flex-1 rounded-md border border-border bg-background/60 px-2.5 py-1.5 text-sm outline-none focus:border-ambient focus:ring-2 focus:ring-ring"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-md border border-border bg-background/60 px-2 py-1.5 text-xs uppercase tracking-widest outline-none focus:border-ambient"
            >
              <option value="note">Note</option>
              <option value="secret">Secret</option>
              <option value="chat">Chat</option>
            </select>
          </div>
          <textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Value / details"
            rows={2}
            className="w-full resize-none rounded-md border border-border bg-background/60 px-2.5 py-1.5 text-sm outline-none focus:border-ambient focus:ring-2 focus:ring-ring"
          />
          <button
            type="button"
            onClick={add}
            disabled={!label.trim() || !value.trim()}
            className="inline-flex items-center gap-1.5 rounded-md border border-ambient/35 bg-ambient-dim px-3 py-1.5 text-xs font-semibold text-ambient transition-colors hover:bg-ambient/15 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" /> Save
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-2 overflow-y-auto pr-1" style={{ maxHeight: "calc(100vh - 320px)" }}>
          {items.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
              Nothing in the vault yet. Save passwords, codes, or important chat lines here.
            </p>
          ) : (
            items.map((it) => {
              const Icon = iconFor(it.category);
              return (
                <article key={it.id} className="rounded-lg border border-border bg-background/40 p-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="h-3.5 w-3.5 shrink-0 text-ambient" />
                      <span className="truncate text-sm font-medium">{it.label}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(it.id)}
                      aria-label="Delete vault item"
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="whitespace-pre-wrap break-words text-sm text-panel-foreground">{it.value}</p>
                  <p className="mt-1 text-[0.6rem] uppercase tracking-widest text-muted-foreground">
                    {it.category ?? "note"} · {new Date(it.created_at).toLocaleDateString()}
                  </p>
                </article>
              );
            })
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
