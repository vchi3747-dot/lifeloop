# Money tab rebuild + top header cleanup

## 1. Top of dashboard — remove clutter
Remove from `src/routes/index.tsx` header:
- "Private protocol active" eyebrow
- Status chips: `Sync / Secure`, `Reminders X due`, `Focus / Us`

Keep: greeting, partner name, hamburger, chat, notifications bell.

## 2. Money tab — Expenses (fully functional)

### Add Expense dialog (popup)
Replace inline "Add" row with an `AddExpenseDialog` that asks for:
- Amount (number, required)
- Category (select from couple's categories)
- Paid by (Me / Partner select)
- Date (defaults to today)
- Notes (optional textarea)

Same pattern as `AddTaskDialog` / `AddReminderDialog`.

### Categories — managed from hamburger
New `expense_categories` table per couple. Hamburger gets a "Manage categories" item opening a dialog where the user can add/rename/delete categories (e.g. Food, Rent, Transport, Health, Entertainment, Shopping, Bills, Travel, Other). Seed 8 sensible defaults on first couple creation.

### Budget planning — managed from hamburger
Reuse existing `budgets` table (already has `category`, `planned`, `period`). Hamburger gets "Plan budget" dialog where, per category, the user sets a **monthly** and/or **yearly** planned amount.

### Expenses view layout
Top of Expenses section:
1. **Current period total** big number — "Spent in May 2026: ₹X"
2. **Progress bar** — spent vs. planned for the period. Color: green <70%, amber 70–100%, red >100%. Shows "₹X of ₹Y planned".
3. **View toggle** — `Month` (default) / `Year`. Switches the total + bar + list filter.
4. **Add expense** button → opens popup.

### Expense list
- Shows expenses for the active period (current month or current year).
- First 8 visible, rest behind "Show more" / scroll.
- Each row: date, category badge, amount, paid-by, notes preview, delete.

### Monthly archive
Past months collapsed into accordions labeled `Jan 2026`, `Feb 2026`, etc. Each accordion shows that month's total and expands to the same 8-visible list.

## 3. Database migration

```sql
-- New: per-couple category catalog
create table public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null,
  name text not null,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  unique (couple_id, name)
);
-- RLS: couple-scoped (same pattern as tasks)

-- expenses: add category_id (keep existing text 'category' for back-compat)
alter table public.expenses add column category_id uuid;
```

Budgets reused as-is.

## 4. Server functions

New `categories.functions.ts`:
- `listCategories`, `createCategory`, `deleteCategory`

Extend `money.functions.ts`:
- `listBudgets`, `upsertBudget`, `deleteBudget` (if missing)
- `listExpenses` already exists — add optional `from`/`to` date filters

## 5. Out of scope (not in this turn)
- Charts beyond the progress bar
- Editing expenses inline (delete + re-add for now)
- Per-partner split logic on expenses (only "paid by" captured)

Ready to implement?