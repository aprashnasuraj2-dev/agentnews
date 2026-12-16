# Editorial release checks

## What readers should see

- A brief for a short publisher excerpt; an article when the evidence supports developed reporting and analysis.
- What happened in the report, what follows from the evidence in the analysis, and what's still unknown. A single-source brief is reporting attributed to one outlet, not independent confirmation.
- The original Nepal-time publication date and the recorded model. A later editorial correction does not change either of those values.
- Charikot's animated workflow as an illustration. The recorded handoff comes from a published story; no browser timer checks for a newer handoff.
- A local desk with verified official notice links. An empty local news section is preferable to an invented notice or a stale notice advertised as current.

## Release evidence

1. Run typecheck, ESLint, unit tests, the Playwright tests and the static Cloudflare Pages build. Build both the production Worker and the Pages Functions bundle before rollout.
2. Sample the 20 newest active, non-demo stories with `node scripts/audit-public-edition.mjs https://nepaliaiagent.pages.dev`. The audit checks headline/detail identity, model/timestamp consistency, claim-to-source links, and the publication count. It is not a fact-check: review linked primary evidence separately before calling the sample accurate. Treat a missing known model as a finding, not a reason to guess.
3. Spot-check at least one Nepali and one English-shell deep link, a published correction, search with native and Latin aliases, and the local desk's official source links. In each reader, keep the original story identity and display the original reporting language honestly.
4. Count calls from navigation through an idle tab. An offscreen or idle arena does not add polling or inference. Rendering news, rank, language links, and local discovery uses the existing snapshots. Compare the Worker cron schedules and bindings before and after any deployment.
5. Compare the share of sampled coverage with multiple independent evidence sources and the depth of well-sourced articles. Treat 4–6 publishable updates per hour as a target only when evidence and existing provider limits permit. More headlines do not compensate for material errors, copied coverage or missing provenance.

No automated review above initiates inference. Use the existing scheduled editorial slots for post-release evidence instead of forcing new articles.
