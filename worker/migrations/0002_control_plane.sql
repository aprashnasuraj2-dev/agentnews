CREATE TABLE IF NOT EXISTS provider_models (
  platform TEXT NOT NULL,
  model_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),
  free_eligible INTEGER NOT NULL DEFAULT 0 CHECK(free_eligible IN (0,1)),
  supports_tools INTEGER NOT NULL DEFAULT 0 CHECK(supports_tools IN (0,1)),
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
