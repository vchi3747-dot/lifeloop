-- Add per-user assignment and per-user completion tracking to habits
ALTER TABLE habits ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE habits ADD COLUMN IF NOT EXISTS completions JSONB DEFAULT '{}'::jsonb NOT NULL;

-- completions will store: { "user-uuid-1": ["2026-06-08", "2026-06-07"], "user-uuid-2": ["2026-06-08"] }
-- assigned_to: NULL = both users, UUID = specific user

-- Migrate existing data: copy completed_dates into completions under created_by key
UPDATE habits SET completions = jsonb_build_object(created_by, COALESCE(completed_dates, '{}')::text[]) WHERE completions = '{}'::jsonb AND COALESCE(completed_dates, '{}') != '{}';
