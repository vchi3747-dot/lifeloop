import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowDownLeft, ArrowUpRight, Landmark, PiggyBank } from "lucide-react";
import type { EmergencyAccount } from "@/components/EmergencyAccounts";

type Transaction = {
  id: string;
  item_name: string;
  category: string;
  amount: number;
  paid_by_label: string | null;
  notes: string | null;
  spent_on: string;
  is_income: boolean;
  created_at: string;
};

export function EmergencyStatementDialog({
  open,
  onOpenChange,
  account,
  transactions,
  cur,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  account: EmergencyAccount | null;
  transactions: Transaction[];
  cur: string;
}) {
  if (!account) return null;

  // Compute running balance by iterating from oldest to newest
  // is_income reflects the expense system perspective: "Transfer to" (expense, is_income=false) = deposit to account
  // "Withdrawal from" (income, is_income=true) = withdrawal from account
  const sortedTxns = [...transactions].sort(
    (a, b) => new Date(a.spent_on).getTime() - new Date(b.spent_on).getTime()
  );
  let balance = 0;
  const txnsWithBalance = sortedTxns.map((t) => {
    if (t.is_income) {
      balance -= t.amount; // income entry = money leaving emergency account
    } else {
      balance += t.amount; // expense entry = money entering emergency account
    }
    return { ...t, runningBalance: balance };
  });
  // Reverse for display (newest first)
  const displayTxns = [...txnsWithBalance].reverse();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Landmark className="h-5 w-5 text-ambient" />
            <DialogTitle className="text-lg">{account.bank_name}</DialogTitle>
          </div>
        </DialogHeader>

        {/* Account summary */}
        <div className="rounded-lg border border-border bg-background/35 p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[0.6rem] font-semibold uppercase tracking-widest text-muted-foreground">
                Current balance
              </p>
              <p className="text-2xl font-light tabular-nums text-emerald-500">
                {cur}{account.current_balance.toFixed(2)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[0.6rem] uppercase tracking-widest text-muted-foreground">
                Owner
              </p>
              <p className="text-sm font-medium text-panel-foreground">
                {account.owner_label}
              </p>
            </div>
          </div>
          {account.goal_name && (
            <p className="mt-1 text-[0.6rem] text-muted-foreground">
              Goal: {account.goal_name} · {cur}{account.goal_amount.toFixed(0)}
            </p>
          )}
        </div>

        {/* Transaction list */}
        <div className="space-y-1 max-h-80 overflow-y-auto pr-1">
          <p className="text-[0.6rem] font-semibold uppercase tracking-widest text-muted-foreground sticky top-0 bg-panel py-1 z-10">
            Transaction history
          </p>
          {displayTxns.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-6 text-center">
              <PiggyBank className="mx-auto h-8 w-8 text-muted-foreground/50 mb-2" />
              <p className="text-xs text-muted-foreground">
                No transactions yet. Use the Transfer button in Expenses to move money.
              </p>
            </div>
          ) : (
            displayTxns.map((t) => (
              <div
                key={t.id}
                className="rounded-lg border border-border bg-background/35 p-2.5 transition-colors hover:border-ambient/30"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {t.is_income ? (
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                      ) : (
                        <ArrowDownLeft className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      )}
                      <p className="text-sm text-panel-foreground truncate">
                        {t.item_name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-[0.55rem] text-muted-foreground tabular-nums">
                        {new Date(t.spent_on).toLocaleDateString(undefined, {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                      {t.notes && (
                        <p className="text-[0.55rem] text-muted-foreground/60 truncate">
                          · {t.notes}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0">
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        t.is_income
                          ? "text-amber-500"
                          : "text-emerald-500"
                      }`}
                    >
                      {t.is_income ? "+" : "−"}{cur}
                      {t.amount.toFixed(2)}
                    </span>
                    <span className="text-[0.5rem] tabular-nums text-muted-foreground/60">
                      bal {cur}{t.runningBalance.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
