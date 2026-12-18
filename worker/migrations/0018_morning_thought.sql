CREATE TABLE IF NOT EXISTS morning_thoughts (
  day TEXT PRIMARY KEY,
  state TEXT NOT NULL CHECK(state IN ('writing','failed','ready','published')),
  attempts INTEGER NOT NULL DEFAULT 1 CHECK(attempts BETWEEN 1 AND 2),
  title_ne TEXT,
  thought_ne TEXT,
  question_ne TEXT,
  provider TEXT,
  model TEXT,
  published_at INTEGER,
  snapshot_at INTEGER
);
