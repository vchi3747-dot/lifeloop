-- Trigger to invoke the send-chat-push edge function when a new message is inserted.
-- Uses pg_net (Supabase extension) to make an HTTP POST to the edge function.

-- Enable pg_net if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE OR REPLACE FUNCTION trigger_send_chat_push()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM net.http_post(
    url := current_setting('app.settings.supabase_url') || '/functions/v1/send-chat-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.supabase_service_role_key')
    ),
    body := jsonb_build_object(
      'record', jsonb_build_object(
        'id', NEW.id,
        'couple_id', NEW.couple_id,
        'sender_id', NEW.sender_id,
        'body', NEW.body,
        'created_at', NEW.created_at
      )
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_message_inserted ON messages;

-- Create trigger on messages table
CREATE TRIGGER on_message_inserted
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION trigger_send_chat_push();
