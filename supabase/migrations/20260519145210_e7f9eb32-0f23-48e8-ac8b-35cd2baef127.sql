
-- Add search_path to the two functions missing it
create or replace function public.enforce_couple_member_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.couple_members where couple_id = new.couple_id) >= 2 then
    raise exception 'Couple already has 2 members';
  end if;
  return new;
end;
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin new.updated_at = now(); return new; end;
$$;

-- Lock down direct EXECUTE on SECURITY DEFINER functions
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.enforce_couple_member_limit() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;

revoke all on function public.current_user_couple_id() from public, anon;
grant execute on function public.current_user_couple_id() to authenticated;

revoke all on function public.is_couple_member(uuid) from public, anon;
grant execute on function public.is_couple_member(uuid) to authenticated;
