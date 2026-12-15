CREATE TABLE IF NOT EXISTS publication_traces (
  story_id TEXT PRIMARY KEY REFERENCES stories(id),
  events_json TEXT NOT NULL,
  receipt_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_raw_source_publication ON raw_articles(source_id,published_at);
CREATE INDEX IF NOT EXISTS idx_story_sources_article ON story_sources(article_id);
INSERT OR IGNORE INTO sources(id,name,kind,feed_url,homepage_url,language,enabled,trust_level,fetch_interval_min)
VALUES('setopati-ne','सेतोपाटी','rss','https://www.setopati.com/feed','https://www.setopati.com','ne',1,80,10);
