# AalochakBot production backend

Production canonical origin: **https://aalochakagent.dev**.

## Runtime
- `agentnews` Cloudflare Worker: public read API, scheduled producer and Queue consumer.
- D1 `aalochak-content`: immutable/versioned editorial output, source references, short RSS snippets, claims, poems and agent run/event records.
- Queue `aalochak-jobs`: persistent ingestion/editorial jobs; `aalochak-deadletter` receives exhausted retries.
- SQLite Durable Object `RateGovernor`: cross-isolate request-window enforcement.
- R2 is intentionally optional in code until R2 is enabled on the account; generated media metadata stays decoupled from story publication.

## Inference routing
The free-only router discovers current provider models instead of assuming a model remains available. NVIDIA is first during minutes 00–39 of each UTC hour (the minute position is identical in Nepal time), capped at 40 acquisitions/minute by the Durable Object. Groq is fallback. During minutes 40–59 Groq is preferred. Kilo anonymous free models are a final fallback and are selected only when the live catalog marks an endpoint free.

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
The account's R2 service must be enabled before an `R2_BUCKET` binding/lifecycle rule can be provisioned. The production domain zone has been created but remains pending until the registrar delegates `aalochakagent.dev` to the Cloudflare-assigned nameservers.
