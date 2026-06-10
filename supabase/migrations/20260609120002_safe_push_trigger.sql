-- Update the trigger function to handle errors gracefully.
-- If current_setting() fails or net.http_post() errors out,
-- the message insert still succeeds — the push attempt is just logged.
-- The client-side sendMessage() also calls the edge function directly
-- as the primary reliable path.

CREATE OR REPLACE FUNCTION trigger_send_chat_push()
RETURNS TRIGGER AS $$
BEGIN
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
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'send-chat-push trigger error (non-fatal): %', SQLERRM;
  END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
