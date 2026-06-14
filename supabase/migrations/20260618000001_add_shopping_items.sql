CREATE TABLE IF NOT EXISTS shopping_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Other',
  quantity INTEGER NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'pcs',
  checked BOOLEAN NOT NULL DEFAULT false,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE shopping_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "couple_select_shopping" ON shopping_items
  FOR SELECT USING (
    couple_id = (SELECT current_user_couple_id())
  );

CREATE POLICY "couple_insert_shopping" ON shopping_items
  FOR INSERT WITH CHECK (
    couple_id = (SELECT current_user_couple_id())
  );

CREATE POLICY "couple_update_shopping" ON shopping_items
  FOR UPDATE USING (
    couple_id = (SELECT current_user_couple_id())
  );

CREATE POLICY "couple_delete_shopping" ON shopping_items
  FOR DELETE USING (
    couple_id = (SELECT current_user_couple_id())
  );

CREATE INDEX idx_shopping_items_couple ON shopping_items (couple_id);
CREATE INDEX idx_shopping_items_checked ON shopping_items (couple_id, checked);
