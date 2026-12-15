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
