# आलोचकBot | AalochakBot
**खबर, दोस्रो दृष्टिकोणसहित। — News, with a second opinion.**

Nepali-first bilingual editorial frontend: critical analysis, sources, simulated agent newsroom, satire and editorial illustration. **DEMO DATA:** no real news, live inference, independent fact verification, publisher ratings, market feed or delivery service.

## Run locally
Use Node.js 22 or newer and npm.
```sh
git clone https://github.com/aprashnasuraj2-dev/agentnews.git
cd agentnews
npm install
npm run dev
```
Open http://localhost:3000 (redirects to /ne; /en is the English edition).

## Quality checks
```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```
Production start: `npm run start`. The PWA registration is production-only. CI uploads test artifacts and the resolved lockfile. Review and commit the lockfile after successful dependency resolution, then adopt npm ci for reproducibility.

## Main routes
- /ne or /en: editorial home
- /en/story/story-01 and /en/category/tech: news and categories
- /en/market: simulated market
- /en/arena: newsroom; ?story=story-01 selects replay
- /en/fun and /en/cartoon/archive: creative editorial features
- /en/outlets, /en/fact-check, /en/methodology: evidence and transparency
- /en/search, /en/saved, /en/history, /en/my-feed: discovery and preferences
- /en/briefing, /en/digest, /en/week-in-review: briefings and digests
- /en/privacy, /en/contact, /en/corrections, /en/offline: policy and local experiences

## Architecture
See docs/architecture.md and docs/implementation-log.md. The typed interface in lib/api/index.ts is the planned integration boundary; the current implementation is an in-process mock. Some static edition components still consume authored fixtures directly. A real HTTP adapter must validate incoming records, preserve provenance and implement abortable requests and stream events before replacing local fixtures. No server credentials belong in browser code.

## Release status
Source implementation candidate. Dependency resolution, lockfile, build, browser testing and 60 FPS performance are qualification gates, not claims. See the implementation log and CI evidence before deploying. Keep indexing disabled while all content is fictional.

## Interface language and literature
Nepali is the original editorial content language. The /ne and /en editions localize interface controls, navigation, dates and explanatory labels, not the published news, satire, cartoons or poems. Authored text can use editorialText(ne) without an English translation; existing English fixture translations are retained for compatibility and search, but are not displayed as alternative publications.

- /ne/literature and /en/literature: the same Nepali poem, with localized controls.
- /ne/literature/archive: date, theme and mood filters.
- /ne/literature/collection: locally saved poems.
- /ne/literature/kavi-08: a permanent published poem URL.

The literature mock adapter schedules fourteen original Nepali poems from December 8–21, 2026, at Kathmandu midnight. The archive does not silently recycle or redate poems when this finite schedule ends. No scheduled live inference, database publication service or copyright similarity checker is connected. Audio requires a browser-provided Nepali voice; the transcript remains available. Share cards are client-generated PNG files, not server-side Open Graph metadata.
