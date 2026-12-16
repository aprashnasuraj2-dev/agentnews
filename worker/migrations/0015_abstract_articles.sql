-- Two durable editorial essay slots per Nepal civil day. No change to the news schema.
CREATE TABLE IF NOT EXISTS abstract_articles (
  id TEXT PRIMARY KEY,
  published_date TEXT NOT NULL,
  slot INTEGER NOT NULL CHECK (slot IN (1,2)),
  title_ne TEXT NOT NULL,
  dek_ne TEXT NOT NULL,
  theme_ne TEXT NOT NULL,
  paragraphs_json TEXT NOT NULL CHECK (json_valid(paragraphs_json) AND json_type(paragraphs_json)='array'),
  question_ne TEXT NOT NULL,
  byline_ne TEXT NOT NULL,
  provenance TEXT NOT NULL CHECK (provenance IN ('agent','editorial')),
  published_at INTEGER NOT NULL,
  provider TEXT,
  model TEXT,
  agent_version TEXT,
  UNIQUE(published_date,slot)
);
CREATE INDEX IF NOT EXISTS abstract_public_edition
  ON abstract_articles(published_date DESC,slot DESC);
