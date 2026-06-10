-- Habits shared between couple members
CREATE TABLE IF NOT EXISTS habits (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  completed_dates TEXT[] DEFAULT '{}',
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE habits ENABLE ROW LEVEL SECURITY;

-- Users can read habits in their couple
CREATE POLICY "Users can read couple habits"
  ON habits FOR SELECT
  USING (couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid()));

-- Users can insert habits in their couple
CREATE POLICY "Users can insert habits"
  ON habits FOR INSERT
  WITH CHECK (couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid()));

-- Users can update habits in their couple
CREATE POLICY "Users can update habits"
  ON habits FOR UPDATE
  USING (couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid()));

-- Users can delete habits in their couple
CREATE POLICY "Users can delete habits"
  ON habits FOR DELETE
  USING (couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid()));
