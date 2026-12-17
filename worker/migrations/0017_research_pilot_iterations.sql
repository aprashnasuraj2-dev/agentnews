CREATE TABLE IF NOT EXISTS research_pilot_steps(
 run_id TEXT NOT NULL,seq INTEGER NOT NULL,kind TEXT NOT NULL,section TEXT NOT NULL,
 memo TEXT NOT NULL,body TEXT NOT NULL,next_evidence TEXT NOT NULL,model TEXT NOT NULL,
 usage_json TEXT NOT NULL,saved_at INTEGER NOT NULL,PRIMARY KEY(run_id,seq)
);
CREATE TABLE IF NOT EXISTS research_pilot_evidence(
 run_id TEXT NOT NULL,code TEXT NOT NULL,payload_json TEXT NOT NULL,saved_at INTEGER NOT NULL,
 PRIMARY KEY(run_id,code)
);
