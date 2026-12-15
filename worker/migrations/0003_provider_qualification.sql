ALTER TABLE provider_models ADD COLUMN tools_qualified INTEGER NOT NULL DEFAULT 0 CHECK(tools_qualified IN (0,1));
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
