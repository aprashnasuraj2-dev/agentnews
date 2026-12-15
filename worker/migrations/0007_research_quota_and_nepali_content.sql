ALTER TABLE story_sources ADD COLUMN headline_ne TEXT;
CREATE TABLE IF NOT EXISTS research_cache (
  cache_key TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK(kind IN ('search','translation')),
  query TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  provider TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_research_cache_expiry ON research_cache(kind,expires_at);
CREATE TABLE IF NOT EXISTS external_quota_windows (
  kind TEXT NOT NULL,
  window_key TEXT NOT NULL,
  units INTEGER NOT NULL DEFAULT 0,
  requests INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(kind,window_key)
);
CREATE TABLE IF NOT EXISTS external_service_health (
  service TEXT PRIMARY KEY,
  consecutive_failures INTEGER NOT NULL DEFAULT 0,
  next_attempt_at INTEGER,
  last_status INTEGER,
  last_error TEXT,
  last_success_at INTEGER
);
