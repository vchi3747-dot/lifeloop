# Plan: Couple Onboarding, Pairing & Backend

## 1. Backend foundation (Lovable Cloud)

Enable Lovable Cloud (Postgres + Auth + Storage). Real phone OTP needs a paid SMS provider, so we keep the **mock phone login** for now but back it with real Cloud accounts using `phone@couple.local` style email-shim accounts (swap to real SMS OTP later with one config change). All data moves from `localStorage` into Postgres so both partners see the same dashboard from their own phones.

### Tables

- `profiles` — `id (uuid = auth.uid)`, `phone`, `name`, `dob`, `gender`, `relationship_status` (`married` | `unmarried`), `partner_label` (`spouse` | `girlfriend` | `boyfriend`), `avatar_url`, `onboarded_at`, `couple_id (fk)`
- `couples` — `id`, `created_by`, `invite_code` (short, unique), `invite_expires_at`, `status` (`pending` | `active`), `created_at`
- `couple_members` — `couple_id`, `user_id`, `role` (`initiator` | `partner`), `joined_at` (unique on `couple_id,user_id`; max 2 per couple enforced via trigger)
- Domain tables, all scoped by `couple_id` + `created_by`:
  `events`, `tasks`, `wishlist_items`, `notes`, `vault_items`, `expenses`, `bills`, `budgets`, `emergency_funds`, `emis`, `notifications`
  Every row: `id`, `couple_id`, `created_by (uuid)`, `created_at`, `updated_by`, `updated_at`.

### RLS

- `profiles`: user can select/update own row; partner can select rows where `couple_id` matches.
- `couples` / `couple_members`: visible only to members.
- Domain tables: `USING (couple_id = current_user_couple_id())` via a `SECURITY DEFINER` helper `current_user_couple_id()` (avoids recursive RLS on `couple_members`).
- Insert policies force `created_by = auth.uid()` and `couple_id = current_user_couple_id()` — attribution cannot be faked.

### Attribution

Every write goes through a server fn that stamps `created_by` / `updated_by = auth.uid()`. UI shows an avatar/initial chip ("Added by Sarah · 2h ago") on each card by joining the row's `created_by` to `profiles`.

## 2. Onboarding flow

```text
/login (phone + OTP)
   │  new user?
   ▼
/onboarding/profile      name, dob, gender, status (married/unmarried)
   ▼
/onboarding/partner      partner_label auto-set (spouse/gf/bf) from status+gender,
                         editable; enter partner name (placeholder until they join)
   ▼
/onboarding/couple       choose: [Create couple] → generates 6-char invite code + QR
                                 [Join couple]   → enter partner's code
   ▼
/onboarding/lock         set 6-digit PIN + optional WebAuthn biometric
   ▼
/  (dashboard, gated until couple.status = 'active')
```

A pathless `_onboarded` layout route redirects to the next missing step until profile + couple + lock are all complete.

## 3. How the partner joins from their own phone

1. User A finishes onboarding → app shows **invite code + QR + share button** ("Share with your partner").
2. User B installs/opens app on their phone → phone login → onboarding profile → **Join couple** → enters code (or scans QR).
3. Server fn `joinCouple({ code })` validates code, not expired, couple has < 2 members, then inserts into `couple_members` and sets `profiles.couple_id`. Marks couple `active`.
4. Both dashboards now read the same `couple_id` rows in realtime (Supabase realtime channel on domain tables → invalidate React Query).

## 4. Dashboard changes

- Header shows both avatars + names (from `profiles` joined via `couple_members`).
- Every list item gets a small "by {name} · {relative time}" line; edited items show "edited by {name}".
- Notifications table records actions (`{actor, action, entity, entity_id}`) so the notifications popover becomes a real activity feed across both partners.
- Settings → Couple section: show invite code (if pending), partner info, "Leave couple" (soft, requires PIN).

## 5. Migration from current localStorage state

On first login after this change, if `localStorage` has data and the user has no `couple_id` yet, offer "Import my local data" → bulk insert into Postgres tagged with `created_by = me`. Then clear local copies.

## 6. Technical details

- **Server fns** (`src/lib/*.functions.ts`) for every mutation, gated by `requireSupabaseAuth`; admin client only used in a couple-creation trigger if needed.
- **Realtime**: subscribe per couple_id; on event invalidate the relevant React Query keys.
- **Invite codes**: 6 chars base32, 7-day expiry, single-use; rate-limit generation.
- **Phone shim**: `signUp({ email: \`${phone}@couple.local\`, password: deterministic-from-otp })` keeps the mock OTP UX while giving us a real `auth.uid()`. Swap to `supabase.auth.signInWithOtp({ phone })` later — schema unchanged.
- **App lock** stays client-side (PIN hash + WebAuthn) — independent of Cloud auth.

## 7. Build order

1. Enable Lovable Cloud, create schema + RLS + `current_user_couple_id()` helper.
2. Replace mock login with Cloud phone-shim auth; keep PIN/biometric gate.
3. Onboarding routes (profile → partner → couple → lock) + `_onboarded` guard.
4. Couple invite/join server fns + Settings → Couple panel.
5. Migrate one domain at a time to Postgres (events → tasks → wishlist → notes → vault → money) with attribution chips.
6. Realtime subscriptions + activity-feed notifications.
7. Optional local-data import.

Approve and I'll start with step 1 (enable Cloud + schema).
