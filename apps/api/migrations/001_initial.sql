CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE,
  password_hash TEXT,
  is_guest BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_credentials_check CHECK (
    (is_guest = TRUE)
    OR (email IS NOT NULL AND password_hash IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at);

CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS lesson_progress_user_completed_idx
  ON lesson_progress (user_id, completed_at ASC);

CREATE TABLE IF NOT EXISTS learning_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  show_romanization BOOLEAN NOT NULL DEFAULT TRUE,
  audio_speed DOUBLE PRECISION NOT NULL DEFAULT 1 CHECK (audio_speed IN (0.8, 1, 1.25)),
  text_scale TEXT NOT NULL DEFAULT 'default' CHECK (text_scale IN ('default', 'large')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
