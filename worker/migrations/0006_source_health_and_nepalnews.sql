CREATE TABLE IF NOT EXISTS source_health (
  source_id TEXT PRIMARY KEY REFERENCES sources(id) ON DELETE CASCADE,
  consecutive_failures INTEGER NOT NULL DEFAULT 0,
  next_attempt_at INTEGER,
  last_status INTEGER,
  last_error TEXT,
  last_success_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_source_health_next ON source_health(next_attempt_at);
UPDATE sources SET enabled=0 WHERE id='republica';
INSERT OR IGNORE INTO sources
(id,name,kind,feed_url,homepage_url,language,enabled,trust_level,fetch_interval_min)
VALUES
('nepal-news-en','Nepal News','rss','https://english.nepalnews.com/feed','https://english.nepalnews.com','en',1,80,10);
