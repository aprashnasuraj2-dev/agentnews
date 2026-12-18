CREATE TABLE IF NOT EXISTS news_editorial_pilot (
  story_id TEXT PRIMARY KEY,
  slot INTEGER NOT NULL UNIQUE CHECK(slot BETWEEN 1 AND 5),
  state TEXT NOT NULL CHECK(state IN ('started','approved','rewritten','brief','held','failed')),
  run_id TEXT NOT NULL,
  input_version INTEGER NOT NULL,
  finished_at INTEGER,
  published_version INTEGER,
  snapshot_at INTEGER,
  review_calls INTEGER NOT NULL DEFAULT 0 CHECK(review_calls BETWEEN 0 AND 1),
  detail_json TEXT
);
