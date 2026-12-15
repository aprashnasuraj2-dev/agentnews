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
