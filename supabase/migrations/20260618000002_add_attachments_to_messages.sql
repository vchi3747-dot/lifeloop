ALTER TABLE messages
  ADD COLUMN IF NOT EXISTS attachment_url TEXT,
  ADD COLUMN IF NOT EXISTS attachment_type TEXT;

-- Create storage bucket for chat attachments
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'chat-attachments',
  'chat-attachments',
  false,
  10485760, -- 10 MB
  ARRAY[
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf',
    'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
) ON CONFLICT (id) DO NOTHING;

-- RLS: select if the file belongs to the user's couple
CREATE POLICY "users_select_own_couple_attachments" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'chat-attachments' AND
    EXISTS (
      SELECT 1 FROM couple_members cm
      WHERE cm.couple_id = (SELECT current_user_couple_id())
    )
  );

-- RLS: insert if user is a member of the couple
CREATE POLICY "users_insert_own_couple_attachments" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'chat-attachments' AND
    (auth.uid() = owner) AND
    EXISTS (
      SELECT 1 FROM couple_members cm
      WHERE cm.couple_id = (SELECT current_user_couple_id())
    )
  );
