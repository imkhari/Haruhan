CREATE SEQUENCE IF NOT EXISTS study_activity_order_seq;
CREATE TABLE IF NOT EXISTS study_checkpoints (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  module TEXT NOT NULL CHECK (module IN ('hangeul', 'textbook')),
  lesson_id TEXT NOT NULL,
  payload JSONB NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  mutation_id UUID NOT NULL,
  activity_order BIGINT NOT NULL DEFAULT nextval('study_activity_order_seq'),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, module, lesson_id)
);
CREATE INDEX IF NOT EXISTS study_checkpoints_latest_idx ON study_checkpoints (user_id, activity_order DESC);
CREATE TABLE IF NOT EXISTS grammar_views (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  unit_id TEXT NOT NULL,
  point_id TEXT NOT NULL,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, unit_id, point_id)
);
