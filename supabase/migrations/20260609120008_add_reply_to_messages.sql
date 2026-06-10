ALTER TABLE messages ADD COLUMN reply_to_id uuid REFERENCES messages(id) ON DELETE SET NULL;

-- Index for efficient lookups of replied-to messages
CREATE INDEX IF NOT EXISTS idx_messages_reply_to ON messages(reply_to_id);
