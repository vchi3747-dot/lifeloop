ALTER TABLE couples
  ADD COLUMN encryption_salt text,
  ADD COLUMN encrypted_key text;
