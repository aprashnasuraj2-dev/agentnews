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
