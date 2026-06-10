-- Add a notes/description column to the bills table for recording additional details
ALTER TABLE public.bills ADD COLUMN notes text;
