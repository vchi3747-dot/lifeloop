
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Menu, Lock, Settings as SettingsIcon, Plus, Trash2, MessageCircle, KeyRound, X, Tag, PieChart, UserCircle, Pencil } from "lucide-react";
import { CategoriesDialog } from "@/components/CategoriesDialog";
import { BudgetPlanDialog } from "@/components/BudgetPlanDialog";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { listVaultItems, createVaultItem, deleteVaultItem } from "@/lib/vault.functions";
import { setChatStatus } from "@/lib/couple.functions";

type VaultItem = {
  id: string;
  label: string;
  value: string;
  category: string | null;
  created_at: string;
};

export function HamburgerMenu({ open, onOpenChange, coupleId, myName, myAvatar, myStatus }: { open: boolean; onOpenChange: (v: boolean) => void; coupleId: string | undefined; myName?: string; myAvatar?: string | null; myStatus?: string | null }) {
  const setOpen = onOpenChange;
  const [vaultOpen, setVaultOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [editingStatus, setEditingStatus] = useState(false);
  const [statusDraft, setStatusDraft] = useState(myStatus ?? "");
  const qc = useQueryClient();

  // Sync statusDraft when myStatus changes externally
  useEffect(() => { setStatusDraft(myStatus ?? ""); }, [myStatus]);

  const saveStatus = async (value: string | null) => {
    try {
      await setChatStatus({ status: value });
      setEditingStatus(false);
      qc.invalidateQueries({ queryKey: ["me"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update status");
    }
  };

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
          {/* User profile card with DP + status */}
          {myName && (
            <div className="mt-4 flex flex-col items-center gap-2 border-b border-border pb-4">
              <Avatar className="h-14 w-14 border-2 border-ambient/40 shadow-glow">
                {myAvatar ? (
                  <img src={myAvatar} alt={myName} className="aspect-square h-full w-full rounded-full object-cover" />
                ) : (
                  <AvatarFallback className="bg-ambient-dim text-ambient text-lg font-semibold">
                    {myName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                )}
              </Avatar>
              <p className="text-sm font-semibold text-foreground">{myName}</p>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {editingStatus ? (
                  <>
                    <input
                      autoFocus
                      value={statusDraft}
                      maxLength={60}
                      onChange={(e) => setStatusDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") { e.preventDefault(); saveStatus(statusDraft.trim() || null); }
                        if (e.key === "Escape") { setEditingStatus(false); setStatusDraft(myStatus ?? ""); }
                      }}
                      placeholder="e.g. In a meeting…"
                      className="w-28 rounded-md border border-border bg-background/60 px-2 py-1 text-xs outline-none focus:border-ambient"
                    />
                    <button
                      type="button"
                      onClick={() => saveStatus(statusDraft.trim() || null)}
                      className="rounded-md border border-border px-2 py-1 text-[0.65rem] font-semibold hover:bg-panel-hover"
                    >
                      Save
                    </button>
                  </>
                ) : (
                  <>
                    <span className="italic text-muted-foreground/80">{myStatus || "Add status"}</span>
                    <button
                      type="button"
                      onClick={() => { setEditingStatus(true); setStatusDraft(myStatus ?? ""); }}
                      aria-label="Edit status"
                      className="rounded-md border border-border p-1 hover:bg-panel-hover"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
          <nav className="mt-4 flex flex-col gap-1">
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
  const { data } = useQuery({
    queryKey: ["vault", coupleId],
    queryFn: () => listVaultItems(),
    enabled: !!coupleId && open,
  });

  const [label, setLabel] = useState("");
  const [value, setValue] = useState("");
  const [category, setCategory] = useState("note");

  const items = (data?.items ?? []) as VaultItem[];

  const add = async () => {
    if (!label.trim() || !value.trim()) return;
    try {
      await createVaultItem({ label: label.trim(), value: value.trim(), category });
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
      await deleteVaultItem({ id });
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
