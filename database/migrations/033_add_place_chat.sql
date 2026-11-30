-- Chat bisa dimulai dari halaman detail tempat tanpa harus membuat pesanan.
-- Pesan lama tetap memakai booking_id. Pesan baru dari detail tempat memakai
-- place_id + tenant_id, sehingga pemilik tempat tetap tahu lawan bicaranya.

ALTER TABLE chat_messages ALTER COLUMN booking_id DROP NOT NULL;

ALTER TABLE chat_messages
  ADD COLUMN IF NOT EXISTS place_id INTEGER REFERENCES places(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS tenant_id INTEGER REFERENCES users(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_chat_messages_place
  ON chat_messages (place_id, tenant_id, id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chat_messages_target_check'
  ) THEN
    ALTER TABLE chat_messages
      ADD CONSTRAINT chat_messages_target_check
      CHECK (booking_id IS NOT NULL OR place_id IS NOT NULL);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chat_messages_tenant_check'
  ) THEN
    ALTER TABLE chat_messages
      ADD CONSTRAINT chat_messages_tenant_check
      CHECK (place_id IS NULL OR tenant_id IS NOT NULL);
  END IF;
END $$;
