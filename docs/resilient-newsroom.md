# Resilient newsroom release candidate

This combined branch contains the earlier accountability and Google free backup implementations plus adversarial court, historical dossiers and durable work. It is a candidate, not a production deployment.

## Reader experience
- Debate Court publishes an eight-turn Nepali transcript: opening for/against, cross-examination in both directions with direct answers, then closing rebuttals. It demands steelmanning, explicit concessions, and a judge who distinguishes evidence, assumptions and values; no invented quotes, personal attacks or false equivalence. One successful daily generation, one response with all roles, no model call per turn. Reader jury remains local, and the court page no longer leads with run counters.
- Forgotten Stories is a sourced dossier: original report and questions, coverage chronology, dates and unverified discovery leads. Debt is only a prioritization heuristic. Neither archive silence nor a matching headline establishes fulfillment, breach or wrongdoing. Nightly 100-topic rotation, up to 40 historical stories per backfill pass and one optional quota-governed discovery search. Permanent evidence links; not exhaustive web coverage.
- Prediction Ledger retains scoring, append-only outcomes and original forecasts.

## Long-horizon recovery
The existing scheduled ticks persist jobs in D1 and lease at most one due work item per tick (about six per hour plus existing extra ticks). Five daily jobs use Nepal-date IDs, analysis uses article ID and the existing cluster fence. Hourly reconciliation inserts missed daily slots and up to three recently queued articles. No new Cron. Daily debate/prediction/satire slots expire at Kathmandu midnight; poems have a two-day backfill grace after the scheduled day; analysis expires after seven days. A 10-minute work lease prevents duplicate queue dispatch. Old poetry and satire fences are honored.

- No qualified route, exhausted admission or explicit HTTP 429: wait, with bounded 15-minute to six-hour backoff and at most 16 work attempts within the publication window. An attempt may be a pre-dispatch check, not a model call. Rejected requests are accounted conservatively. This permits a fresh admission after quota returns, not a second successful daily generation.
- Worker interruption before dispatch: release only the matching job/run's unconsumed-or-unknown fence, recover its lease, and resume.
- Validated prediction/court result: checkpoint the artifact and provenance before publishing; reuse the same receipt identity, no additional inference on replay. The unique immutable daily record is the publication fence.
- Uncertain dispatch (network loss, timeout, crash after sending before validation) or invalid/truncated output: do not blindly call again; quarantine and let other queued work and later daily slots proceed. There is no guaranteed exactly-once provider execution without upstream idempotency. Other job types do not yet checkpoint generated prose.
- Snapshot reads continue through the existing public KV adapter. Cached previous content remains available while new work waits. Deep health exposes work counts without private payloads.

## Resource envelope
No new Cron, DO, D1 database, namespace or paid provider. The existing 150 scheduled invocations/day can now emit at most one additional durable-work queue message each; ingestion and other existing queue traffic are separate. Nightly follow-up uses bounded queries and one optional external search (not a new inference call). D1 work/checkpoint operations add quota consumption; measure real rows read/written, Queue invocations and KV writes before promotion. Google project/individual model caps and protected reserve are retained. GOOGLE_FREE_PROJECT_CONFIRMED stays false until the billing-disabled free project is confirmed in AI Studio. Actual Google inference is not yet verified.

## Release gates
1. Review the unified candidate and run full CI (TypeScript, lint, unit and SQL tests, build, browser/accessibility). Existing Pages project has no production deployment.
2. Back up D1. On staging apply migrations 0010_accountability.sql then 0011_resilient_newsroom.sql (or verify existing migration history). Do not rerun incompatible old migrations.
3. Test duplicate queue messages, restart before dispatch, explicit 429, recovery of a validated checkpoint, crash after dispatch, midnight expiry, Google quota reset, and cache rebuild. No production inference probe until free-tier confirmation.
4. Deploy Worker preserving bindings/secrets/DO state and existing schedule. Build and deploy actual Pages artifacts with PUBLIC_CACHE/BACKEND bindings, verify all six language routes, source links and cache reads.
5. Monitor actual usage; promote only when qualification passes. Earlier PRs #1 and #2 are included in this candidate's source; do not deploy them separately on top of it.
