# AalochakBot production backend

Production canonical origin: **https://aalochak-ai.pages.dev**.

## Runtime
- `agentnews` Cloudflare Worker: public read API, scheduled producer and Queue consumer.
- D1 `aalochak-content`: immutable/versioned editorial output, source references, short RSS snippets, claims, poems and agent run/event records.
- Queue `aalochak-jobs`: persistent ingestion/editorial jobs; `aalochak-deadletter` receives exhausted retries.
- SQLite Durable Object `RateGovernor`: cross-isolate request-window enforcement.
- R2 is intentionally optional in code until R2 is enabled on the account; generated media metadata stays decoupled from story publication.

## Inference routing
The free-only router discovers current provider models instead of assuming a model remains available. NVIDIA is first during minutes 00–39 of each Nepal-time hour and is atomically capped at 40 requests/minute by the Durable Object. Groq is fallback; minutes 40–59 prefer Groq. Kilo uses the canonical keyless gateway and only zero-priced/free catalog rows, with a 200 requests/hour provider pool. Dormant provider definitions may be added only from verified adapters and remain unusable without credentials.

This is a ceiling and routing preference, not synthetic traffic generation. The system never burns inference solely to keep a key active and never falls back to a paid Kilo model.

## Content pipeline
`scheduled → Queue tick → RSS ingest → article reference → analysis → D1 publication`.

Raw full-page scraping is not part of the ingestion path. The first enabled source is The Kathmandu Post's public RSS endpoint. The DB stores source URL, outlet, headline, short feed snippet, timestamps and a hash. New sources can be registered only after their public feed/terms are verified.

Stories are written as original Nepali analysis. The LLM is explicitly instructed not to reproduce article prose and to lower confidence when only one source exists. Each publication carries provider/model metadata and immutable version 1.

At Nepal midnight, the Queue attempts one poem publication. A database UNIQUE constraint on `published_date` plus a publication lock prevents duplicates. The poem prompt forbids reproducing or closely imitating copyrighted poems or a named poet's signature style.

## Public endpoints
- `GET /api/health`
- `GET /api/stories?category=&limit=&before=`
- `GET /api/stories/:id-or-slug`
- `GET /api/poem/today`
- `GET /api/poem/archive?theme=&page=`
- `GET /api/poem/:id`
- `GET /api/fun`
- `GET /api/agents/events`

There is deliberately no unauthenticated HTTP write/admin endpoint. Publication is driven by Cron/Queues, protecting inference credits and editorial state from random visitors.

## Retention
Daily cleanup blanks `raw_text` after 14 days (the current RSS ingestion never fills it) and deletes completed agent runs older than 30 days in bounded 500-row batches. Story/source hashes, URLs, short metadata, analyses and poem records are retained.

## Current infrastructure caveats
The account's R2 service must be enabled before an `R2_BUCKET` binding/lifecycle rule can be provisioned. The public frontend hostname is the free Pages domain `aalochak-ai.pages.dev`; Pages is service-bound to the private `agentnews` Worker for `/api/*`.


## Control plane
Provider model catalogs are refreshed as metadata only on a six-hour TTL; catalog refresh never sends a synthetic inference prompt. A model begins as `models_only` and becomes `inference_verified` only after serving real editorial work. Route admission accounts for provider RPM/hour pools, per-model learned RPM/RPD/TPM/TPD limits, concurrency, in-flight leases and cooldowns. 429 bodies may tighten an unknown/looser limit; learned ceilings are never raised automatically. Agent executions have hard model-call, tool-call, total-call, step, context, output and wall-time ceilings. Tool use is disabled until explicitly enabled after qualification.

Reader traffic never invokes an LLM. GET APIs are cached ahead of D1; publication is a D1 write and requires no frontend rebuild or Worker redeploy.

Route qualification is separate from catalog discovery. It is manual/internal only: an exact provider/model is pinned, one tiny chat call is attempted, and only metadata-declared tool candidates may receive one forced no-side-effect tool probe. The qualification path permits at most two calls, has no retry and no fallback, and expires after seven days. `tools_qualified=1` is required before the agent runtime can select a tool-capable route.


## Duplicate dispatch and receipts
Every model-producing job claims a permanent logical invocation fence before provider contact. A retry cannot repeat an already consumed or outcome-unknown invocation. Successful news, poem and satire jobs write a hash-linked execution receipt containing only safe metadata: task plan, provider/model identity, call counts, source content hashes and publication decision. Prompts, article prose, generated prose and credentials are deliberately excluded. The deterministic task plan records which stages are model-backed versus policy/admission stages so the UI must not misrepresent five logical newsroom stages as five independent model calls.


## Source admission and inference conservation
Only HTTPS feed URLs on the source's own site/subdomain are fetched. Full-page scraping is not used. The verified Republica public `/feeds` feed joins The Kathmandu Post as a second source. Headlines are clustered deterministically over a 48-hour/60-row bounded window using token overlap; at least three significant shared tokens and a weighted Jaccard/containment score of 0.46 are required. Common wire bylines (RSS Nepal, Reuters, AP, AFP) collapse to one independence key, so two outlets carrying the same wire copy do not count as two independent sources. Single-source items remain metadata-only `new` rows and consume **zero LLM calls**; only independently matched clusters are queued for analysis.


## Newsroom tools
After exact route qualification, analysis agents may use at most three local, read-only D1 tools: `related_coverage`, `headline_history`, and `source_context`. They expose bounded metadata/snippets only. They cannot browse arbitrary URLs, mutate content, access credentials, or publish. The same execution budget still caps model calls, tool calls, total calls, steps, context, output and wall time.


## Source health
Feed sources have a separate health record. Consecutive fetch failures back off at 5 minutes, 15 minutes, 1 hour, then 6 hours; success resets the counter. Scheduled collection respects each source's `fetch_interval_min` and the health backoff. Republica's public feed returned HTTP 403 from the Cloudflare Worker and is therefore disabled rather than hammered repeatedly. Nepal News' first-party English `/feed` endpoint is enabled as the second source.
