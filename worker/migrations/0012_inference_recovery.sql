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
