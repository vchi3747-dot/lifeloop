-- Store FCM device tokens per user
CREATE TABLE IF NOT EXISTS fcm_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  platform TEXT DEFAULT 'android',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, token)
);

-- Enable RLS
ALTER TABLE fcm_tokens ENABLE ROW LEVEL SECURITY;

-- Users can manage their own tokens
CREATE POLICY "Users can insert their own tokens"
  ON fcm_tokens FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can read their own tokens"
  ON fcm_tokens FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own tokens"
  ON fcm_tokens FOR DELETE
  USING (auth.uid() = user_id);

-- Function to save/update FCM token
CREATE OR REPLACE FUNCTION save_fcm_token(p_token TEXT, p_platform TEXT DEFAULT 'android')
RETURNS VOID AS $$
BEGIN
  INSERT INTO fcm_tokens (user_id, token, platform, updated_at)
  VALUES (auth.uid(), p_token, p_platform, now())
  ON CONFLICT (user_id, token)
  DO UPDATE SET updated_at = now(), platform = p_platform;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to delete FCM token (for logout)
CREATE OR REPLACE FUNCTION delete_fcm_token(p_token TEXT)
RETURNS VOID AS $$
BEGIN
  DELETE FROM fcm_tokens WHERE user_id = auth.uid() AND token = p_token;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
