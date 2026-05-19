
-- =========== ENUMS ===========
create type public.relationship_status as enum ('married','unmarried');
create type public.partner_label as enum ('spouse','girlfriend','boyfriend','partner');
create type public.gender as enum ('male','female','other','prefer_not_to_say');
create type public.couple_status as enum ('pending','active');
create type public.member_role as enum ('initiator','partner');

-- =========== COUPLES ===========
create table public.couples (
  id uuid primary key default gen_random_uuid(),
  invite_code text unique,
  invite_expires_at timestamptz,
  status public.couple_status not null default 'pending',
  created_by uuid not null,
  created_at timestamptz not null default now()
);

-- =========== PROFILES ===========
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text,
  name text,
  dob date,
  gender public.gender,
  relationship_status public.relationship_status,
  partner_label public.partner_label,
  partner_name text,
  avatar_url text,
  couple_id uuid references public.couples(id) on delete set null,
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========== COUPLE MEMBERS ===========
create table public.couple_members (
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.member_role not null default 'partner',
  joined_at timestamptz not null default now(),
  primary key (couple_id, user_id)
);

-- limit 2 members per couple
create or replace function public.enforce_couple_member_limit()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from public.couple_members where couple_id = new.couple_id) >= 2 then
    raise exception 'Couple already has 2 members';
  end if;
  return new;
end;
$$;

create trigger trg_couple_member_limit
before insert on public.couple_members
for each row execute function public.enforce_couple_member_limit();

-- =========== HELPER: current user's couple ===========
create or replace function public.current_user_couple_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select couple_id from public.profiles where id = auth.uid()
$$;

create or replace function public.is_couple_member(_couple_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.couple_members
    where couple_id = _couple_id and user_id = auth.uid()
  )
$$;

-- =========== AUTO-CREATE PROFILE ON SIGNUP ===========
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, phone)
  values (new.id, new.phone)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- =========== updated_at trigger ===========
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- =========== RLS: profiles ===========
alter table public.profiles enable row level security;

create policy "profiles_select_self_or_partner"
on public.profiles for select to authenticated
using (
  id = auth.uid()
  or (couple_id is not null and couple_id = public.current_user_couple_id())
);

create policy "profiles_update_self"
on public.profiles for update to authenticated
using (id = auth.uid()) with check (id = auth.uid());

create policy "profiles_insert_self"
on public.profiles for insert to authenticated
with check (id = auth.uid());

-- =========== RLS: couples ===========
alter table public.couples enable row level security;

create policy "couples_select_member"
on public.couples for select to authenticated
using (public.is_couple_member(id) or created_by = auth.uid());

create policy "couples_insert_self"
on public.couples for insert to authenticated
with check (created_by = auth.uid());

create policy "couples_update_member"
on public.couples for update to authenticated
using (public.is_couple_member(id)) with check (public.is_couple_member(id));

-- =========== RLS: couple_members ===========
alter table public.couple_members enable row level security;

create policy "members_select_own_couple"
on public.couple_members for select to authenticated
using (
  user_id = auth.uid()
  or couple_id = public.current_user_couple_id()
);

create policy "members_insert_self"
on public.couple_members for insert to authenticated
with check (user_id = auth.uid());

create policy "members_delete_self"
on public.couple_members for delete to authenticated
using (user_id = auth.uid());

-- =========== Shared domain table factory ===========
-- We define each table individually for clarity.

-- common columns: id, couple_id, created_by, created_at, updated_by, updated_at

-- EVENTS
create table public.events (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  title text not null,
  description text,
  event_date timestamptz not null,
  location text,
  created_by uuid not null,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- TASKS
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  title text not null,
  done boolean not null default false,
  assigned_to uuid,
  due_date date,
  created_by uuid not null,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- WISHLIST
create table public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  title text not null,
  url text,
  notes text,
  for_whom uuid,
  price numeric,
  created_by uuid not null,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- NOTES
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  title text,
  body text not null,
  created_by uuid not null,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- VAULT
create table public.vault_items (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  label text not null,
  value text not null,
  category text,
  created_by uuid not null,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- EXPENSES
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  category text not null,
  amount numeric not null,
  paid_by uuid,
  spent_on date not null default current_date,
  notes text,
  created_by uuid not null,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- BILLS
create table public.bills (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  title text not null,
  amount numeric not null,
  due_day int,
  share_a numeric default 0.5,
  share_b numeric default 0.5,
  created_by uuid not null,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- BUDGETS
create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  category text not null,
  planned numeric not null,
  spent numeric not null default 0,
  period text not null default 'monthly',
  created_by uuid not null,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- EMERGENCY FUNDS
create table public.emergency_funds (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  holder uuid,
  amount numeric not null default 0,
  target numeric,
  note text,
  created_by uuid not null,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- EMIS
create table public.emis (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  title text not null,
  monthly numeric not null,
  remaining_months int,
  next_due date,
  owner uuid,
  created_by uuid not null,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- NOTIFICATIONS / ACTIVITY FEED
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  actor_id uuid not null,
  action text not null,
  entity text not null,
  entity_id uuid,
  message text,
  read_by uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

-- =========== Apply updated_at triggers to all shared tables ===========
do $$
declare t text;
begin
  for t in select unnest(array[
    'events','tasks','wishlist_items','notes','vault_items',
    'expenses','bills','budgets','emergency_funds','emis'
  ]) loop
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end$$;

-- =========== RLS for all shared tables (uniform) ===========
do $$
declare t text;
begin
  for t in select unnest(array[
    'events','tasks','wishlist_items','notes','vault_items',
    'expenses','bills','budgets','emergency_funds','emis','notifications'
  ]) loop
    execute format('alter table public.%I enable row level security', t);

    execute format($f$
      create policy "%1$s_select_couple" on public.%1$I
      for select to authenticated
      using (couple_id = public.current_user_couple_id())
    $f$, t);

    execute format($f$
      create policy "%1$s_insert_couple" on public.%1$I
      for insert to authenticated
      with check (
        couple_id = public.current_user_couple_id()
        and %2$s = auth.uid()
      )
    $f$, t, case when t = 'notifications' then 'actor_id' else 'created_by' end);

    if t <> 'notifications' then
      execute format($f$
        create policy "%1$s_update_couple" on public.%1$I
        for update to authenticated
        using (couple_id = public.current_user_couple_id())
        with check (couple_id = public.current_user_couple_id())
      $f$, t);

      execute format($f$
        create policy "%1$s_delete_couple" on public.%1$I
        for delete to authenticated
        using (couple_id = public.current_user_couple_id())
      $f$, t);
    end if;
  end loop;
end$$;

-- =========== Indexes ===========
create index on public.profiles(couple_id);
create index on public.couple_members(user_id);
create index on public.couples(invite_code);
create index on public.events(couple_id, event_date);
create index on public.tasks(couple_id, done);
create index on public.wishlist_items(couple_id);
create index on public.notes(couple_id);
create index on public.vault_items(couple_id);
create index on public.expenses(couple_id, spent_on);
create index on public.bills(couple_id);
create index on public.budgets(couple_id);
create index on public.emergency_funds(couple_id);
create index on public.emis(couple_id);
create index on public.notifications(couple_id, created_at desc);
