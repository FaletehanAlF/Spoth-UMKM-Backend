-- "Bersihkan chat" hanya menyembunyikan percakapan untuk user yang menekan tombol.
-- Pesan tetap terkirim ke lawan bicara. `deleted_at` tetap khusus hapus pesan sendiri.
-- `chat_clear_markers.cleared_at` per user + kontak membatasi pesan lama yang muncul
-- untuk user itu saja; pasangan lawan bicara tidak tersentuh.

CREATE TABLE IF NOT EXISTS chat_clear_markers (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contact_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cleared_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, contact_id),
  CHECK (user_id <> contact_id)
);

CREATE INDEX IF NOT EXISTS idx_chat_clear_markers_user
  ON chat_clear_markers (user_id, contact_id);
