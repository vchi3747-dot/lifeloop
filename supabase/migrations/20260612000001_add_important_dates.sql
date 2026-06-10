-- Important Dates for couples: anniversaries, birthdays, celebrations, etc.
CREATE TABLE IF NOT EXISTS important_dates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  date DATE NOT NULL,
  category TEXT NOT NULL DEFAULT 'Custom',
  notes TEXT DEFAULT '',
  reminder_schedule INTEGER DEFAULT 7, -- days before: 0 (same day), 1, 3, 7, 14, 30
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  active BOOLEAN DEFAULT TRUE
);

ALTER TABLE important_dates ENABLE ROW LEVEL SECURITY;

-- Users can read important dates in their couple
CREATE POLICY "Users can read couple important dates"
  ON important_dates FOR SELECT
  USING (couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid()));

-- Users can insert important dates in their couple
CREATE POLICY "Users can insert important dates"
  ON important_dates FOR INSERT
  WITH CHECK (couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid()));

-- Users can update important dates in their couple
CREATE POLICY "Users can update important dates"
  ON important_dates FOR UPDATE
  USING (couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid()));

-- Users can delete important dates in their couple
CREATE POLICY "Users can delete important dates"
  ON important_dates FOR DELETE
  USING (couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid()));
