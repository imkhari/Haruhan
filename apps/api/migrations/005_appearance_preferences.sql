ALTER TABLE learning_preferences
  ADD COLUMN IF NOT EXISTS theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark', 'system')),
  ADD COLUMN IF NOT EXISTS accent_color TEXT NOT NULL DEFAULT 'cyan' CHECK (accent_color IN ('cyan', 'blue', 'green', 'purple', 'pink', 'orange', 'red')),
  ADD COLUMN IF NOT EXISTS interface_font TEXT NOT NULL DEFAULT 'noto' CHECK (interface_font IN ('noto', 'itim', 'baloo'));
