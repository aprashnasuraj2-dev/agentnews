ALTER TABLE stories ADD COLUMN simple_ne TEXT;
ALTER TABLE stories ADD COLUMN entities_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE agent_runs ADD COLUMN story_id TEXT;
ALTER TABLE agent_runs ADD COLUMN artifact_id TEXT;
ALTER TABLE agent_events ADD COLUMN agent_id TEXT;
CREATE INDEX IF NOT EXISTS idx_agent_runs_story ON agent_runs(story_id,started_at DESC);
UPDATE stories SET simple_ne=summary_ne WHERE simple_ne IS NULL;
