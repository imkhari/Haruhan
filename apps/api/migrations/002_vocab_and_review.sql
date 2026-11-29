CREATE TABLE IF NOT EXISTS vocab_progress (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vocab_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  learned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, vocab_id)
);

CREATE INDEX IF NOT EXISTS vocab_progress_user_learned_idx
  ON vocab_progress (user_id, learned_at ASC);

CREATE TABLE IF NOT EXISTS review_records (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('lesson', 'vocab')),
  item_id TEXT NOT NULL,
  correct_streak INTEGER NOT NULL DEFAULT 0 CHECK (correct_streak >= 0),
  last_reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  next_review_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, item_type, item_id)
);

CREATE INDEX IF NOT EXISTS review_records_user_due_idx
  ON review_records (user_id, next_review_at ASC);
