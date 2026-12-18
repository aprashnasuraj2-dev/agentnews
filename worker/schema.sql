PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'rss',
  feed_url TEXT NOT NULL UNIQUE,
  homepage_url TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),
  trust_level INTEGER NOT NULL DEFAULT 70 CHECK(trust_level BETWEEN 0 AND 100),
  fetch_interval_min INTEGER NOT NULL DEFAULT 10,
  etag TEXT,
  last_modified TEXT,
  last_fetched_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS raw_articles (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  url TEXT NOT NULL UNIQUE,
  canonical_url TEXT NOT NULL,
  title TEXT NOT NULL,
  author TEXT,
  published_at INTEGER,
  fetched_at INTEGER NOT NULL,
  snippet TEXT,
  raw_text TEXT,
  content_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','queued','analyzed','ignored','error')),
  cluster_key TEXT
);

CREATE TABLE IF NOT EXISTS headline_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  article_id TEXT NOT NULL REFERENCES raw_articles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  seen_at INTEGER NOT NULL,
  UNIQUE(article_id,title)
);

CREATE TABLE IF NOT EXISTS stories (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  headline_ne TEXT NOT NULL,
  summary_ne TEXT NOT NULL,
  analysis_ne TEXT NOT NULL,
  missing_ne TEXT NOT NULL,
  impact_ne TEXT NOT NULL,
  simple_ne TEXT,
  entities_json TEXT NOT NULL DEFAULT '[]',
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('draft','review','published','corrected','rejected')),
  confidence INTEGER NOT NULL CHECK(confidence BETWEEN 0 AND 100),
  framing_score INTEGER NOT NULL CHECK(framing_score BETWEEN 0 AND 100),
  source_count INTEGER NOT NULL DEFAULT 1,
  published_at INTEGER,
  updated_at INTEGER NOT NULL,
  agent_version TEXT NOT NULL,
  provider TEXT,
  model TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0 CHECK(is_demo IN (0,1))
);

CREATE TABLE IF NOT EXISTS story_sources (
  story_id TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  article_id TEXT NOT NULL REFERENCES raw_articles(id) ON DELETE CASCADE,
  outlet_name TEXT NOT NULL,
  original_headline TEXT NOT NULL,
  headline_ne TEXT,
  url TEXT NOT NULL,
  published_at INTEGER,
  content_hash TEXT NOT NULL,
  PRIMARY KEY(story_id,article_id)
);

CREATE TABLE IF NOT EXISTS story_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  payload_json TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  provider TEXT,
  model TEXT,
  UNIQUE(story_id,version)
);

CREATE TABLE IF NOT EXISTS claims (
  id TEXT PRIMARY KEY,
  story_id TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  text_ne TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('supported','uncertain','disputed','opinion')),
  explanation_ne TEXT NOT NULL,
  evidence_json TEXT NOT NULL DEFAULT '[]',
  confidence INTEGER NOT NULL CHECK(confidence BETWEEN 0 AND 100)
);

CREATE TABLE IF NOT EXISTS poems (
  id TEXT PRIMARY KEY,
  published_date TEXT NOT NULL UNIQUE,
  title_ne TEXT NOT NULL,
  lines_json TEXT NOT NULL,
  theme TEXT NOT NULL,
  mood TEXT NOT NULL,
  inspiration_ne TEXT NOT NULL,
  poet_note_ne TEXT NOT NULL,
  inspired_story_ids_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('draft','published','rejected')),
  created_at INTEGER NOT NULL,
  agent_version TEXT NOT NULL,
  provider TEXT,
  model TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0 CHECK(is_demo IN (0,1))
);

CREATE TABLE IF NOT EXISTS creative_items (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK(kind IN ('satire','fun','cartoon_concept')),
  story_id TEXT REFERENCES stories(id) ON DELETE SET NULL,
  title_ne TEXT NOT NULL,
  body_ne TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'published',
  published_at INTEGER NOT NULL,
  provider TEXT,
  model TEXT,
  agent_version TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS corrections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story_id TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  before_json TEXT,
  after_json TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS agent_runs (
  id TEXT PRIMARY KEY,
  job_type TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('queued','running','succeeded','failed','skipped')),
  source TEXT NOT NULL,
  started_at INTEGER,
  finished_at INTEGER,
  error TEXT,
  provider TEXT,
  model TEXT,
  request_count INTEGER NOT NULL DEFAULT 0,
  story_id TEXT,
  artifact_id TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS agent_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL REFERENCES agent_runs(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  agent TEXT NOT NULL,
  agent_id TEXT,
  stage TEXT NOT NULL,
  message_ne TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  UNIQUE(run_id,seq)
);

CREATE TABLE IF NOT EXISTS provider_usage (
  provider TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  requests INTEGER NOT NULL DEFAULT 0,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  failures INTEGER NOT NULL DEFAULT 0,
  last_status INTEGER,
  last_latency_ms INTEGER,
  PRIMARY KEY(provider,window_start)
);

CREATE TABLE IF NOT EXISTS publication_locks (
  key TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_raw_status_fetched ON raw_articles(status,fetched_at DESC);
CREATE INDEX IF NOT EXISTS idx_raw_source_published ON raw_articles(source_id,published_at DESC);
CREATE INDEX IF NOT EXISTS idx_stories_status_published ON stories(status,published_at DESC);
CREATE INDEX IF NOT EXISTS idx_stories_category_published ON stories(category,published_at DESC);
CREATE INDEX IF NOT EXISTS idx_story_sources_article ON story_sources(article_id);
CREATE INDEX IF NOT EXISTS idx_claims_story ON claims(story_id);
CREATE INDEX IF NOT EXISTS idx_poems_date ON poems(published_date DESC);
CREATE INDEX IF NOT EXISTS idx_events_run_seq ON agent_events(run_id,seq);
CREATE INDEX IF NOT EXISTS idx_runs_started ON agent_runs(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_runs_story ON agent_runs(story_id,started_at DESC);

INSERT OR IGNORE INTO sources
(id,name,kind,feed_url,homepage_url,language,enabled,trust_level,fetch_interval_min)
VALUES
('kathmandu-post','The Kathmandu Post','rss','https://kathmandupost.com/rss','https://kathmandupost.com','en',1,85,10);


-- Inference routing control-plane tables.
CREATE TABLE IF NOT EXISTS provider_models (
  platform TEXT NOT NULL,
  model_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),
  free_eligible INTEGER NOT NULL DEFAULT 0 CHECK(free_eligible IN (0,1)),
  supports_tools INTEGER NOT NULL DEFAULT 0 CHECK(supports_tools IN (0,1)),
  tools_qualified INTEGER NOT NULL DEFAULT 0 CHECK(tools_qualified IN (0,1)),
  context_window INTEGER,
  rpm_limit INTEGER,
  rpd_limit INTEGER,
  tpm_limit INTEGER,
  tpd_limit INTEGER,
  source TEXT NOT NULL DEFAULT 'discovered',
  verification_basis TEXT NOT NULL DEFAULT 'models_only' CHECK(verification_basis IN ('models_only','inference_verified')),
  discovered_at INTEGER NOT NULL,
  last_success_at INTEGER,
  last_failure_at INTEGER,
  failure_count INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  PRIMARY KEY(platform,model_id)
);
CREATE INDEX IF NOT EXISTS idx_provider_models_route ON provider_models(enabled,free_eligible,supports_tools,platform);
CREATE TABLE IF NOT EXISTS provider_catalog_state (
  platform TEXT PRIMARY KEY,
  last_refresh_at INTEGER,
  next_refresh_at INTEGER,
  last_error TEXT
);
CREATE TABLE IF NOT EXISTS provider_cooldowns (
  platform TEXT NOT NULL,
  model_id TEXT NOT NULL,
  expires_at_ms INTEGER NOT NULL,
  source TEXT NOT NULL,
  reason TEXT NOT NULL,
  hit_count INTEGER NOT NULL DEFAULT 1,
  set_at_ms INTEGER NOT NULL,
  PRIMARY KEY(platform,model_id)
);
CREATE INDEX IF NOT EXISTS idx_provider_cooldowns_expiry ON provider_cooldowns(expires_at_ms);


CREATE TABLE IF NOT EXISTS provider_qualifications (
  platform TEXT NOT NULL,
  model_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('passed','refused')),
  chat_ok INTEGER NOT NULL DEFAULT 0 CHECK(chat_ok IN (0,1)),
  tools_ok INTEGER NOT NULL DEFAULT 0 CHECK(tools_ok IN (0,1)),
  calls INTEGER NOT NULL DEFAULT 0,
  qualified_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  error_code TEXT,
  PRIMARY KEY(platform,model_id)
);
CREATE INDEX IF NOT EXISTS idx_provider_qualifications_expiry ON provider_qualifications(expires_at,status);


CREATE TABLE IF NOT EXISTS execution_fences (
  operation_key TEXT PRIMARY KEY,
  run_id TEXT NOT NULL,
  version TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('consumed_or_unknown','completed')),
  claimed_at INTEGER NOT NULL,
  finished_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_execution_fences_state ON execution_fences(state,claimed_at);
CREATE TABLE IF NOT EXISTS execution_receipts (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL UNIQUE,
  operation_key TEXT NOT NULL UNIQUE,
  receipt_pin TEXT NOT NULL UNIQUE,
  previous_receipt_pin TEXT,
  payload_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_execution_receipts_created ON execution_receipts(created_at DESC);


INSERT OR IGNORE INTO sources
(id,name,kind,feed_url,homepage_url,language,enabled,trust_level,fetch_interval_min)
VALUES
('republica','Republica','rss','https://myrepublica.nagariknetwork.com/feeds','https://myrepublica.nagariknetwork.com','en',1,80,10);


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
CREATE TABLE IF NOT EXISTS publication_traces (
  story_id TEXT PRIMARY KEY REFERENCES stories(id),
  events_json TEXT NOT NULL,
  receipt_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_raw_source_publication ON raw_articles(source_id,published_at);
CREATE INDEX IF NOT EXISTS idx_story_sources_article ON story_sources(article_id);
INSERT OR IGNORE INTO sources(id,name,kind,feed_url,homepage_url,language,enabled,trust_level,fetch_interval_min)
VALUES('setopati-ne','सेतोपाटी','rss','https://www.setopati.com/feed','https://www.setopati.com','ne',1,80,10);


-- Accountability: permanent daily records, separate verified outcome evidence.
CREATE TABLE IF NOT EXISTS accountability_daily (
 kind TEXT NOT NULL CHECK(kind IN ('prediction','debate')),
 day TEXT NOT NULL CHECK(length(day)=10),
 state TEXT NOT NULL CHECK(state IN ('running','held','published','failed')),
 story_id TEXT REFERENCES stories(id),
 run_id TEXT,
 payload_json TEXT CHECK(payload_json IS NULL OR json_valid(payload_json)),
 reason TEXT,
 created_at INTEGER NOT NULL,
 published_at INTEGER,
 PRIMARY KEY(kind,day)
);
CREATE INDEX IF NOT EXISTS idx_accountability_public ON accountability_daily(kind,state,day DESC);
CREATE TABLE IF NOT EXISTS prediction_outcomes (
 day TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>=1),
 kind TEXT NOT NULL DEFAULT 'prediction' CHECK(kind='prediction'),
 result TEXT NOT NULL CHECK(result IN ('correct','incorrect','void')),
 method TEXT NOT NULL DEFAULT 'editorial' CHECK(method IN ('editorial','ai_archive_assessed')),
 evidence_url TEXT NOT NULL CHECK(evidence_url LIKE 'https://%'),
 evidence_json TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(evidence_json)),
 explanation_ne TEXT NOT NULL CHECK(length(explanation_ne)>0),
 resolved_at INTEGER NOT NULL,
 PRIMARY KEY(day,revision),
 FOREIGN KEY(kind,day) REFERENCES accountability_daily(kind,day)
);
CREATE VIEW IF NOT EXISTS prediction_outcome_latest AS SELECT p.* FROM prediction_outcomes p WHERE revision=(SELECT MAX(q.revision) FROM prediction_outcomes q WHERE q.day=p.day);
CREATE TRIGGER IF NOT EXISTS prediction_outcomes_admission BEFORE INSERT ON prediction_outcomes
WHEN NOT EXISTS(SELECT 1 FROM accountability_daily WHERE kind='prediction' AND day=NEW.day AND state='published' AND json_extract(payload_json,'$.deadline')<date(NEW.resolved_at,'unixepoch','+5 hours','+45 minutes'))
 OR NEW.revision<>COALESCE((SELECT MAX(revision)+1 FROM prediction_outcomes WHERE day=NEW.day),1)
 OR (NEW.revision>1 AND NEW.method<>'editorial')
BEGIN SELECT RAISE(ABORT,'prediction not published, deadline not reached, or invalid revision'); END;
CREATE TRIGGER IF NOT EXISTS prediction_outcomes_no_update BEFORE UPDATE ON prediction_outcomes BEGIN SELECT RAISE(ABORT,'append-only resolution'); END;
CREATE TRIGGER IF NOT EXISTS prediction_outcomes_no_delete BEFORE DELETE ON prediction_outcomes BEGIN SELECT RAISE(ABORT,'append-only resolution'); END;
CREATE TABLE IF NOT EXISTS prediction_review_checks (day TEXT PRIMARY KEY,checked_at INTEGER NOT NULL);
CREATE TRIGGER IF NOT EXISTS accountability_published_no_update BEFORE UPDATE ON accountability_daily WHEN OLD.state='published' BEGIN SELECT RAISE(ABORT,'published forecast/case immutable'); END;
CREATE TRIGGER IF NOT EXISTS accountability_published_no_delete BEFORE DELETE ON accountability_daily WHEN OLD.state='published' BEGIN SELECT RAISE(ABORT,'published forecast/case immutable'); END;
CREATE TABLE IF NOT EXISTS forgotten_topics (
 story_id TEXT PRIMARY KEY REFERENCES stories(id),
 cluster_key TEXT NOT NULL UNIQUE,
 opened_at INTEGER NOT NULL,
 last_coverage_at INTEGER NOT NULL,
 last_checked_at INTEGER NOT NULL DEFAULT 0,
 latest_url TEXT,
 candidate_url TEXT,
 candidate_at INTEGER,
 candidate_similarity REAL,
 followup_debt INTEGER NOT NULL DEFAULT 0 CHECK(followup_debt BETWEEN 0 AND 100)
);
CREATE INDEX IF NOT EXISTS idx_forgotten_check ON forgotten_topics(last_checked_at,story_id);
CREATE INDEX IF NOT EXISTS idx_forgotten_debt ON forgotten_topics(followup_debt DESC,last_coverage_at);
CREATE INDEX IF NOT EXISTS idx_raw_cluster_publication ON raw_articles(cluster_key,published_at DESC);
CREATE TABLE IF NOT EXISTS accountability_checks(day TEXT PRIMARY KEY,checked_at INTEGER NOT NULL);

-- Durable newsroom work queue: bounded, version-independent, crash-aware.
CREATE TABLE IF NOT EXISTS newsroom_work (
 id TEXT PRIMARY KEY,
 type TEXT NOT NULL,
 payload_json TEXT NOT NULL CHECK(json_valid(payload_json)),
 priority INTEGER NOT NULL DEFAULT 10,
 state TEXT NOT NULL CHECK(state IN ('waiting','leased','done','uncertain','expired','failed')),
 phase TEXT NOT NULL DEFAULT 'before_dispatch' CHECK(phase IN ('before_dispatch','dispatched')),
 created_at INTEGER NOT NULL,
 due_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 lease_until INTEGER,
 lease_token TEXT,
 operation_key TEXT,
 run_id TEXT,
 attempts INTEGER NOT NULL DEFAULT 0,
 reason TEXT,
 updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_newsroom_work_due ON newsroom_work(state,due_at,priority,created_at);
CREATE INDEX IF NOT EXISTS idx_newsroom_work_lease ON newsroom_work(state,lease_until);
CREATE TABLE IF NOT EXISTS forgotten_followups (
 story_id TEXT NOT NULL REFERENCES stories(id),
 url TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('archive_match','discovery_lead')),
 observed_at INTEGER NOT NULL,
 source_date INTEGER,
 PRIMARY KEY(story_id,url,kind)
);
CREATE INDEX IF NOT EXISTS idx_forgotten_followups_story ON forgotten_followups(story_id,observed_at DESC);
CREATE TABLE IF NOT EXISTS forgotten_search_state (
 story_id TEXT PRIMARY KEY REFERENCES stories(id),
 checked_at INTEGER NOT NULL,
 provider TEXT,
 result_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS forgotten_search_runs (
 day TEXT PRIMARY KEY,
 story_id TEXT NOT NULL REFERENCES stories(id),
 claimed_at INTEGER NOT NULL
);

-- A validated output is recoverable without a second provider request.
CREATE TABLE IF NOT EXISTS newsroom_checkpoints (
 work_id TEXT PRIMARY KEY REFERENCES newsroom_work(id) ON DELETE CASCADE,
 operation_key TEXT NOT NULL,
 run_id TEXT NOT NULL,
 payload_json TEXT NOT NULL CHECK(json_valid(payload_json)),
 created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS forgotten_archive_cursor (
 id INTEGER PRIMARY KEY CHECK(id=1),
 before_ts INTEGER NOT NULL,
 before_id TEXT NOT NULL,
 done INTEGER NOT NULL DEFAULT 0 CHECK(done IN (0,1))
);

CREATE TABLE IF NOT EXISTS newsroom_inference_attempts (
 id TEXT PRIMARY KEY,
 work_id TEXT NOT NULL,
 provider TEXT NOT NULL,
 model TEXT NOT NULL,
 purpose TEXT NOT NULL,
 started_at INTEGER NOT NULL,
 finished_at INTEGER,
 status TEXT NOT NULL DEFAULT 'sent',
 estimated_tokens INTEGER NOT NULL,
 actual_tokens INTEGER,
 latency_ms INTEGER
);
CREATE INDEX IF NOT EXISTS newsroom_inference_work ON newsroom_inference_attempts(work_id,started_at);

CREATE TABLE IF NOT EXISTS court_progress (
 case_id TEXT PRIMARY KEY,
 day TEXT NOT NULL CHECK(length(day)=10),
 story_id TEXT REFERENCES stories(id),
 origin TEXT NOT NULL DEFAULT 'newsroom' CHECK(origin IN ('newsroom','qualification')),
 context_json TEXT NOT NULL CHECK(json_valid(context_json)),
 stage INTEGER NOT NULL DEFAULT 0 CHECK(stage BETWEEN 0 AND 4),
 rounds_json TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(rounds_json)),
 trace_json TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(trace_json)),
 updated_at INTEGER NOT NULL
);

-- Candidate public RSS endpoints; transport verified by existing health and backoff.
INSERT OR IGNORE INTO sources(id,name,feed_url,homepage_url,language,enabled,fetch_interval_min) VALUES
('onlinekhabar-ne','अनलाइनखबर','https://www.onlinekhabar.com/feed','https://www.onlinekhabar.com','ne',1,30),
('ratopati-ne','रातोपाटी','https://www.ratopati.com/feed','https://www.ratopati.com','ne',1,30),
('arthasarokar-ne','अर्थ सरोकार','https://arthasarokar.com/feed','https://arthasarokar.com','ne',1,30),
('onlinekhabar-en','OnlineKhabar English','https://english.onlinekhabar.com/feed','https://english.onlinekhabar.com','en',1,30);
UPDATE sources SET fetch_interval_min=30 WHERE enabled=1;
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
  snapshot_at INTEGER,
  editorially_revised INTEGER NOT NULL DEFAULT 0
);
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
