-- Add ETA (estimated time) to tasks
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS eta TEXT DEFAULT '';
