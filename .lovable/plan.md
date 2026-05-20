# Money tab — major overhaul

Big scope, multi-area. Confirming the plan before touching code.

## 1. Expenses

- **Add item-name field** (e.g. "Groceries") to the Add Expense dialog. Stored in a new `item_name` column on `expenses`. Required, max 80 chars.
- **List row redesign:** primary text becomes `item_name` (fallback: category). Right side shows amount + a chevron toggle that expands to reveal: category, paid by, notes, date, and delete.
- **Expenditure progress bar:**
  - Add a vertical "today" marker positioned by `dayOfMonth / daysInMonth` (or `dayOfYear / 365` in Year view).
  - If `spent% > today%` → fill turns red (over-pace). Otherwise green/amber as today.
  - Caption below: `Spent X · Pace Y% · Today Z%`.

## 2. Bills (split tracker)

- **Header summary:** computes net balance between the two partners. Shows `Sarah owes Adam ₹X` (or `All settled`).
- **Add Bill popup:** amount, title, due day, **split mode** = `50/50 | Percent | Amount`. When mode is Percent or Amount, editing one side auto-fills the other from the total. Validates the two halves sum to total / 100%.
- **Paid by** field on the bill (who fronted the money) — needed to compute who owes whom.
- **Settle Up button** in the bills header → popup: amount, from → to, date, note. Creates a `bill_settlements` row that offsets the running balance.
- **Schema:**
  - `bills`: add `paid_by_label TEXT` (default 'Both').
  - new table `bill_settlements` (couple_id, from_label, to_label, amount, settled_on, note).

## 3. Emergency Funds → rename section to **Savings & Insurance**

- **Schema additions on `emergency_funds`:**
  - `kind` (`'savings' | 'insurance'`)
  - `where_held` TEXT (bank / institution)
  - `withdraw_days` INT (days to liquidate)
  - `claim_date` DATE (insurance maturity / claim date, nullable)
  - `policy_number` TEXT (insurance only, nullable)
- **Popup Add form** with conditional fields (insurance shows claim_date + policy_number; savings shows withdraw_days).
- **List rendering:** shows holder, where_held, amount, days-to-withdraw / claim date. Grouped by kind (Savings / Insurance) using accordions.

## 4. Validation pass on all Money "Add" buttons

- Verify each opens its dialog, disables submit until required fields valid, shows toast on success/failure, and invalidates the relevant query.
- Affected: Add Expense, Add Bill, Plan Budget, Manage Categories, Add Savings/Insurance, Add EMI.

## 5. Large-list handling

- Reuse existing 8-visible + "Show more" + monthly-archive accordion pattern for expenses.
- Apply same "first 8 + Show all" pattern to bills, savings, EMIs.

## Out of scope

- Bill recurrence/reminders, partial percent settlements that span >2 partners, multi-currency conversion, charts beyond the progress bar.

## Files

- Migration: `expenses.item_name`, `bills.paid_by_label`, new `bill_settlements`, `emergency_funds` (kind/where_held/withdraw_days/claim_date/policy_number).
- `src/lib/money.functions.ts` — extend schemas/handlers; add settlements CRUD.
- `src/components/AddExpenseDialog.tsx` — item name field.
- `src/components/AddBillDialog.tsx` *(new)*, `src/components/SettleBillDialog.tsx` *(new)*.
- `src/components/AddSavingsDialog.tsx` *(new)* replacing inline emergency UI.
- `src/routes/index.tsx` — Money tab rewrite for expenses list, bills header+settlements, savings/insurance section.

Approve to proceed.