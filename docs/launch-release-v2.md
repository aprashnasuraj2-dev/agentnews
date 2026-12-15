# Aalochak launch release v2
- 14 source-linked editorial features; 70 sections. No invented live metrics.
- One daily court case: 5 independent role calls, 8 adversarial turns, each intermediate stage persists. At most 8 dispatched attempts per case and 3 per stage. Different route preferred when available, not guaranteed. Five-minute per-call deadline; existing ten-minute cron pumps next stage.
- The existing Pages project is retained. The same existing Worker serves the static export via asset-first routing on its workers.dev URL. Public API paths use KV only; other public API paths are restricted. This fallback prevents a Pages upload authorization failure from leaving the website inaccessible. No new Worker, database, namespace or cron.
- Feed candidates are health-checked using existing ingestion/backoff, at most two feeds and six items per feed per tick. Same publisher's English/Nepali editions are not independent.
- Sitemap from cached public index; static launch routes; fixture story paths excluded.
- Court workflow adapted from VideoJ SUTRA council's independent role dispatch and admitted-feedback/checkpoint principles; no foreign runtime imported.
