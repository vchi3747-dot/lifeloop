-- Add subcategory column to expenses table
ALTER TABLE expenses
ADD COLUMN subcategory TEXT;

-- Add subcategory column to budgets table (nullable — NULL means category-level budget)
ALTER TABLE budgets
ADD COLUMN subcategory TEXT;
