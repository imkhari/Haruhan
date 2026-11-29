CREATE TABLE IF NOT EXISTS textbook_unit_progress (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  unit_id TEXT NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, unit_id)
);

CREATE TABLE IF NOT EXISTS textbook_vocab_states (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vocab_id TEXT NOT NULL,
  unit_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('known', 'unknown')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, vocab_id)
);

CREATE INDEX IF NOT EXISTS textbook_vocab_states_user_unit_idx
  ON textbook_vocab_states (user_id, unit_id);

ALTER TABLE review_records
  DROP CONSTRAINT IF EXISTS review_records_item_type_check;

ALTER TABLE review_records
  ADD CONSTRAINT review_records_item_type_check
  CHECK (item_type IN ('lesson', 'vocab', 'textbook_vocab'));
