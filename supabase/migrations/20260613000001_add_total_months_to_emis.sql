-- Add total_months column to emis table for displaying progress (paid X / Y)
-- Backfill existing records so total_months = remaining_months (assumes no payments yet for old records)

alter table public.emis
add column total_months integer not null default 0;

-- Backfill: for existing records, set total_months = remaining_months
-- This is the best guess for the original total
update public.emis set total_months = remaining_months where total_months = 0;
