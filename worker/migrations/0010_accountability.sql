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
