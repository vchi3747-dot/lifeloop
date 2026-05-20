
create table public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null,
  name text not null,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  unique (couple_id, name)
);

alter table public.expense_categories enable row level security;

create policy "expense_categories_select_couple" on public.expense_categories
  for select to authenticated using (couple_id = current_user_couple_id());
create policy "expense_categories_insert_couple" on public.expense_categories
  for insert to authenticated with check (couple_id = current_user_couple_id() and created_by = auth.uid());
create policy "expense_categories_update_couple" on public.expense_categories
  for update to authenticated using (couple_id = current_user_couple_id()) with check (couple_id = current_user_couple_id());
create policy "expense_categories_delete_couple" on public.expense_categories
  for delete to authenticated using (couple_id = current_user_couple_id());

alter table public.expenses add column if not exists category_id uuid;
