-- Drop the database trigger for push notifications.
-- The client-side sendMessage() calls the edge function directly,
-- which is the reliable path. Keeping the DB trigger would create
-- duplicate push notifications if app.settings are ever configured.

DROP TRIGGER IF EXISTS on_message_inserted ON messages;
DROP FUNCTION IF EXISTS trigger_send_chat_push();
