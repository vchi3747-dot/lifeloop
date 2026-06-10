-- Add frequency column to emis table for recurring payment periods
-- Options: daily, weekly, monthly, every_2_months, every_3_months, every_6_months
-- Default 'monthly' for backward compatibility with existing records

alter table public.emis
add column frequency text not null default 'monthly';
