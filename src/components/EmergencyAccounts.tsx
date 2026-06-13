import { useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Pencil, Trash2, Plus, ArrowUpRight, ArrowDownLeft, Landmark, PiggyBank } from "lucide-react";
import { ConfirmDelete } from "@/components/ConfirmDelete";

export type EmergencyAccount = {
  id: string;
  owner_label: string;
  bank_name: string;
  account_id: string | null;
  goal_name: string | null;
  goal_amount: number;
  current_balance: number;
  details: string | null;
  created_at: string;
};

type AccountDraft = {
  ownerLabel: string;
  bankName: string;
  accountId: string;
  goalName: string;
  goalAmount: string;
  currentBalance: string;
  details: string;
};

const emptyDraft = (myName: string): AccountDraft => ({
  ownerLabel: myName,
  bankName: "",
  accountId: "",
  goalName: "",
  goalAmount: "0",
  currentBalance: "0",
  details: "",
});

export function EmergencyAccounts({
  accounts,
  cur,
  myName,
  partnerName,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
  onAddFunds,
  onTakeFunds,
  onViewStatement,
}: {
  accounts: EmergencyAccount[];
  cur: string;
  myName: string;
  partnerName: string;
  onAddAccount: (a: {
    ownerLabel: string;
    bankName: string;
    accountId?: string;
    goalName?: string;
    goalAmount?: number;
    currentBalance?: number;
    details?: string;
  }) => void;
  onUpdateAccount: (a: {
    id: string;
    ownerLabel?: string;
    bankName?: string;
    accountId?: string;
    goalName?: string;
    goalAmount?: number;
    currentBalance?: number;
    details?: string;
  }) => void;
  onDeleteAccount: (id: string) => void;
  onAddFunds: (accountId: string, amount: number, note?: string) => void;
  onTakeFunds: (accountId: string, amount: number, note?: string) => void;
  onViewStatement?: (account: EmergencyAccount) => void;
}) {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [fundsDialogOpen, setFundsDialogOpen] = useState(false);
  const [fundsMode, setFundsMode] = useState<"add" | "take">("add");
  const [selectedAccount, setSelectedAccount] = useState<EmergencyAccount | null>(null);
  const [fundsAmount, setFundsAmount] = useState("");
  const [fundsNote, setFundsNote] = useState("");
  const [draft, setDraft] = useState<AccountDraft>(emptyDraft(myName));

  const totalBalance = accounts.reduce((s, a) => s + a.current_balance, 0);
  const totalGoal = accounts.reduce((s, a) => s + a.goal_amount, 0);
  const overallPct = totalGoal > 0 ? Math.min(100, Math.round((totalBalance / totalGoal) * 100)) : 0;

  const openFundsDialog = (account: EmergencyAccount, mode: "add" | "take") => {
    setSelectedAccount(account);
    setFundsMode(mode);
    setFundsAmount("");
    setFundsNote("");
    setFundsDialogOpen(true);
  };

  const openEditDialog = (account: EmergencyAccount) => {
    setSelectedAccount(account);
    setDraft({
      ownerLabel: account.owner_label,
      bankName: account.bank_name,
      accountId: account.account_id ?? "",
      goalName: account.goal_name ?? "",
      goalAmount: String(account.goal_amount),
      currentBalance: String(account.current_balance),
      details: account.details ?? "",
    });
    setEditDialogOpen(true);
  };

  const submitFunds = () => {
    if (!selectedAccount || !fundsAmount || Number(fundsAmount) <= 0) return;
    const amount = Number(fundsAmount);
    const note = fundsNote.trim() || undefined;
    if (fundsMode === "add") {
      onAddFunds(selectedAccount.id, amount, note);
    } else {
      onTakeFunds(selectedAccount.id, amount, note);
    }
    setFundsDialogOpen(false);
  };

  const submitAdd = () => {
    if (!draft.bankName.trim()) return;
    onAddAccount({
      ownerLabel: draft.ownerLabel,
      bankName: draft.bankName.trim(),
      accountId: draft.accountId.trim() || undefined,
      goalName: draft.goalName.trim() || undefined,
      goalAmount: Number(draft.goalAmount) || 0,
      currentBalance: Number(draft.currentBalance) || 0,
      details: draft.details.trim() || undefined,
    });
    setAddDialogOpen(false);
  };

  const submitEdit = () => {
    if (!selectedAccount || !draft.bankName.trim()) return;
    onUpdateAccount({
      id: selectedAccount.id,
      ownerLabel: draft.ownerLabel,
      bankName: draft.bankName.trim(),
      accountId: draft.accountId.trim() || undefined,
      goalName: draft.goalName.trim() || undefined,
      goalAmount: Number(draft.goalAmount) || 0,
      currentBalance: Number(draft.currentBalance) || 0,
      details: draft.details.trim() || undefined,
    });
    setEditDialogOpen(false);
  };

  const owners = [myName, partnerName, "Both"];

  return (
    <div className="rounded-xl border border-border bg-background/30 px-3 py-2">
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PiggyBank className="h-4 w-4 text-ambient" />
          <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Emergency funds</h3>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { setDraft(emptyDraft(myName)); setAddDialogOpen(true); }}
            className="rounded-md border border-ambient/35 bg-ambient-dim px-2.5 py-1 text-xs font-semibold text-ambient hover:bg-ambient/15 flex items-center gap-1"
          >
            <Plus className="h-3 w-3" />
            Add account
          </button>
        </div>
      </div>

      {/* Overall summary */}
      {accounts.length > 0 && (
        <div className="mb-3 rounded-lg border border-border bg-background/35 p-3">
          <div className="flex items-center justify-between mb-1">
            <div>
              <p className="text-[0.6rem] font-semibold uppercase tracking-widest text-muted-foreground">Total saved</p>
              <p className="text-xl font-light tabular-nums text-emerald-500">{cur}{totalBalance.toFixed(0)}</p>
            </div>
            {totalGoal > 0 && (
              <div className="text-right">
                <p className="text-[0.6rem] uppercase tracking-widest text-muted-foreground">Goal</p>
                <p className="text-base font-semibold tabular-nums text-ambient">{cur}{totalGoal.toFixed(0)}</p>
              </div>
            )}
          </div>
          {totalGoal > 0 && (
            <>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-background">
                <div className="h-full rounded-full bg-emerald-500 shadow-glow" style={{ width: `${overallPct}%` }} />
              </div>
              <p className="mt-1 text-[0.65rem] text-muted-foreground tabular-nums">
                {overallPct}% of goal · {cur}{Math.max(0, totalGoal - totalBalance)} to go
              </p>
            </>
          )}
        </div>
      )}

      {/* Accounts grid */}
      {accounts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-6 text-center">
          <PiggyBank className="mx-auto h-8 w-8 text-muted-foreground/50 mb-2" />
          <p className="text-xs text-muted-foreground">
            No emergency accounts yet. Tap "Add account" to start tracking your emergency fund.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((acc) => {
            const pct = acc.goal_amount > 0 ? Math.min(100, Math.round((acc.current_balance / acc.goal_amount) * 100)) : 0;
            const overGoal = acc.goal_amount > 0 && acc.current_balance >= acc.goal_amount;
            return (
              <div
                key={acc.id}
                className="rounded-lg border border-border bg-background/35 p-3 transition-colors hover:border-ambient/30 cursor-pointer"
                onClick={() => onViewStatement?.(acc)}
              >
                {/* Account header */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <Landmark className="h-3.5 w-3.5 shrink-0 text-ambient/70" />
                      <p className="text-sm font-semibold text-panel-foreground truncate">{acc.bank_name}</p>
                    </div>
                    <p className="text-[0.6rem] text-muted-foreground mt-0.5 truncate">{acc.owner_label}</p>
                    {acc.account_id && (
                      <p className="text-[0.55rem] text-muted-foreground/60 font-mono truncate">ID: {acc.account_id}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditDialog(acc)}
                      className="rounded p-0.5 text-muted-foreground hover:text-ambient transition-colors"
                      aria-label="Edit account"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <ConfirmDelete
                      onConfirm={() => onDeleteAccount(acc.id)}
                      title={`Delete "${acc.bank_name}"?`}
                      description="This will remove this emergency account and its records."
                      trigger={
                        <button
                          type="button"
                          className="rounded p-0.5 text-muted-foreground hover:text-destructive transition-colors"
                          aria-label="Delete account"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      }
                    />
                  </div>
                </div>

                {/* Balance */}
                <div className="text-center py-2">
                  <p className={`text-2xl font-light tabular-nums ${overGoal ? "text-emerald-500" : "text-ambient"}`}>
                    {cur}{acc.current_balance.toFixed(0)}
                  </p>
                  {acc.goal_name && (
                    <p className="text-[0.6rem] text-muted-foreground mt-0.5 truncate">{acc.goal_name}</p>
                  )}
                </div>

                {/* Goal progress */}
                {acc.goal_amount > 0 && (
                  <div className="mb-2">
                    <div className="flex items-center justify-between text-[0.55rem] text-muted-foreground mb-0.5">
                      <span>{pct}% of {cur}{acc.goal_amount.toFixed(0)}</span>
                      {overGoal && <span className="text-emerald-500 font-semibold">✓ Goal met</span>}
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-background">
                      <div
                        className={`h-full rounded-full ${overGoal ? "bg-emerald-500" : "bg-ambient"}`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Details */}
                {acc.details && (
                  <p className="text-[0.6rem] text-muted-foreground/70 mb-2 line-clamp-2">{acc.details}</p>
                )}

                {/* Actions */}
                <div className="flex gap-1.5 mt-2">
                  <button
                    type="button"
                    onClick={() => openFundsDialog(acc, "add")}
                    className="flex-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[0.6rem] font-semibold uppercase tracking-widest text-emerald-500 hover:bg-emerald-500/20 flex items-center justify-center gap-1"
                  >
                    <ArrowDownLeft className="h-3 w-3" />
                    Add funds
                  </button>
                  <button
                    type="button"
                    onClick={() => openFundsDialog(acc, "take")}
                    disabled={acc.current_balance <= 0}
                    className="flex-1 rounded-md border border-destructive/30 bg-destructive/10 px-2 py-1 text-[0.6rem] font-semibold uppercase tracking-widest text-destructive hover:bg-destructive/20 flex items-center justify-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ArrowUpRight className="h-3 w-3" />
                    Take out
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Account Dialog */}
      <AccountFormDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        title="Add emergency account"
        draft={draft}
        setDraft={setDraft}
        onSave={submitAdd}
        owners={owners}
        cur={cur}
      />

      {/* Edit Account Dialog */}
      {selectedAccount && (
        <AccountFormDialog
          open={editDialogOpen}
          onOpenChange={(v) => { setEditDialogOpen(v); if (!v) setSelectedAccount(null); }}
          title="Edit emergency account"
          draft={draft}
          setDraft={setDraft}
          onSave={submitEdit}
          owners={owners}
          cur={cur}
          isEdit
        />
      )}

      {/* Add/Take Funds Dialog */}
      <Dialog open={fundsDialogOpen} onOpenChange={setFundsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {fundsMode === "add" ? "Add funds to" : "Take funds from"}{" "}
              {selectedAccount?.bank_name ?? "account"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="rounded-lg border border-border bg-background/35 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Current balance</span>
                <span className="text-base font-semibold tabular-nums text-ambient">
                  {cur}{(selectedAccount?.current_balance ?? 0).toFixed(2)}
                </span>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Amount</Label>
              <Input
                type="number"
                inputMode="decimal"
                value={fundsAmount}
                onChange={(e) => setFundsAmount(e.target.value)}
                placeholder="0"
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label>Note (optional)</Label>
              <Textarea
                value={fundsNote}
                onChange={(e) => setFundsNote(e.target.value)}
                placeholder="e.g. Monthly savings deposit"
                rows={2}
              />
            </div>
            {fundsMode === "take" && selectedAccount && (
              <p className="text-xs text-destructive/80">
                New balance: {cur}{Math.max(0, (selectedAccount.current_balance - (Number(fundsAmount) || 0))).toFixed(2)}
              </p>
            )}
            {fundsMode === "add" && selectedAccount && (
              <p className="text-xs text-emerald-500/80">
                New balance: {cur}{((selectedAccount.current_balance + (Number(fundsAmount) || 0))).toFixed(2)}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setFundsDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={submitFunds}
              disabled={!fundsAmount || Number(fundsAmount) <= 0 || (fundsMode === "take" && Number(fundsAmount) > (selectedAccount?.current_balance ?? 0))}
              className={fundsMode === "add" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-destructive hover:bg-destructive/80"}
            >
              {fundsMode === "add" ? "Add funds" : "Take out"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AccountFormDialog({
  open,
  onOpenChange,
  title,
  draft,
  setDraft,
  onSave,
  owners,
  cur,
  isEdit = false,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  draft: AccountDraft;
  setDraft: (d: AccountDraft) => void;
  onSave: () => void;
  owners: string[];
  cur: string;
  isEdit?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Bank / Account name</Label>
              <Input
                value={draft.bankName}
                onChange={(e) => setDraft({ ...draft, bankName: e.target.value })}
                placeholder="e.g. HDFC Savings"
                autoFocus
                maxLength={120}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Owner</Label>
              <Select
                value={draft.ownerLabel}
                onValueChange={(v) => setDraft({ ...draft, ownerLabel: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {owners.map((o) => (
                    <SelectItem key={o} value={o}>{o}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Account ID (optional)</Label>
            <Input
              value={draft.accountId}
              onChange={(e) => setDraft({ ...draft, accountId: e.target.value })}
              placeholder="e.g. last 4 digits"
              maxLength={60}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Goal name (optional)</Label>
              <Input
                value={draft.goalName}
                onChange={(e) => setDraft({ ...draft, goalName: e.target.value })}
                placeholder="e.g. 6-month corpus"
                maxLength={200}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Goal amount ({cur})</Label>
              <Input
                type="number"
                inputMode="decimal"
                value={draft.goalAmount}
                onChange={(e) => setDraft({ ...draft, goalAmount: e.target.value })}
                placeholder="0"
              />
            </div>
          </div>
          {!isEdit && (
            <div className="space-y-1.5">
              <Label>Starting balance ({cur})</Label>
              <Input
                type="number"
                inputMode="decimal"
                value={draft.currentBalance}
                onChange={(e) => setDraft({ ...draft, currentBalance: e.target.value })}
                placeholder="0"
              />
            </div>
          )}
          <div className="space-y-1.5">
            <Label>Details (optional)</Label>
            <Textarea
              value={draft.details}
              onChange={(e) => setDraft({ ...draft, details: e.target.value })}
              placeholder="Any notes about this account"
              rows={2}
              maxLength={500}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={onSave} disabled={!draft.bankName.trim()}>
            {isEdit ? "Save changes" : "Add account"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
