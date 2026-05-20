
This is a large pass touching every tab. Breaking it into clear chunks so nothing slips.

## 1. Bills tab
- Remove "due date / due day" from Bill add dialog and from bill row display. Drop the field from the UI; keep the DB column (harmless) so we don't need a migration.
- When net balance == 0 AND no unsettled bills, show a friendly empty state: "All square. No bills pending — go enjoy a coffee together ☕"
- Each bill row gets an Edit (pencil) and Delete (trash) button.

## 2. EMIs tab
- Replace the inline default-insert "Add" button with a proper popup (`AddEmiDialog`): title, monthly amount, remaining months, next due date (date picker), owner (You / Partner / Both).
- "Paid this term" button on each EMI row → decrements `remaining_months` by 1 and advances `next_due` by 1 month.
- Edit + Delete buttons per row.
- Reminder logic: if `next_due` is within 5 days, surface it in the top "Reminders" badge count and show a red dot on the EMI row. (Uses existing reminders count area — no push notifications, just visual.)

## 3. Universal Edit + Delete
Every list item in every tab gets an inline Edit (opens the same Add dialog pre-filled) and Delete (with confirm). Covers: Tasks, Wishes, Reminders, Expenses, Bills, Budgets, Savings/Insurance, EMIs, Vault.
- Each Add*Dialog gets an optional `initial` prop and an `editingId` prop. When `editingId` is set, the dialog title becomes "Edit …" and submit calls the update fn instead of create.

## 4. Hamburger → Profile
Add a "Profile" item to the hamburger menu that opens a sheet with editable: name, partner name, partner label, gender, dob, avatar URL. Saves to `profiles` via a new `updateMyProfile` server fn.

## 5. Archive system
- Expenses: already archives by month after current month. Keep.
- Bills: bills with `paid_by_label != 'Both' && fully settled` (net contribution covered) → fold under "Archived bills" accordion at the bottom of the Bills tab.
- EMIs: when `remaining_months == 0` → move under "Completed EMIs" accordion at the bottom.
- Tasks: done tasks already collapse; ensure a "Completed (N)" accordion at the bottom of Tasks.
- Wishes: done wishes → "Achieved wishes" accordion at the bottom.
- Reminders: past + done reminders → "Past reminders" accordion at the bottom.
Each archive accordion shows up to 8 then scrolls.

## 6. App-wide review fixes
- Verify every Add button across tabs actually opens its dialog (Bills, EMI, Savings were the recent breakages — re-test after this pass).
- Confirm RLS-safe updates (all update fns already exist except EMI "paid this term" — uses existing `updateEmi`).
- Empty-state copy for every tab (so blank lists feel intentional, not broken).

## Files

**New**
- `src/components/AddEmiDialog.tsx` — popup for add/edit EMI.
- `src/components/ProfileDialog.tsx` — profile editor sheet.
- `src/lib/profile.functions.ts` — `getMyProfile`, `updateMyProfile` server fns.

**Edited**
- `src/components/AddBillDialog.tsx` — remove due-day field, accept `initial` + `editingId` for edit mode.
- `src/components/AddExpenseDialog.tsx`, `AddSavingsDialog.tsx`, `AddTaskDialog.tsx`, `AddWishDialog.tsx`, `AddReminderDialog.tsx` — add edit-mode props.
- `src/components/HamburgerMenu.tsx` — Profile entry + mount `ProfileDialog`.
- `src/routes/index.tsx` — wire EMI dialog, edit handlers everywhere, archive accordions, empty-state copy, "Paid this term" action.

No DB migration needed.

## Note on scope
This is ~800 lines of edits across ~10 files. I'll ship it as one coherent change and you can call out any specific tab to refine after.
