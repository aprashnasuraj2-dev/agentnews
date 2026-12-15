# AalochakBot | आलोचकBot
News, with a second opinion. खबर, दोस्रो दृष्टिकोणसहित।

A Nepali-first editorial newsroom frontend. All stories, outlet identities, market values and agent activity are fictional DEMO DATA. No live news ingestion or inference.

## Development
Node.js 22 recommended.
```sh
npm install
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
```
Open http://localhost:3000. No credentials required.

## Architecture
Next.js App Router, strict TypeScript, CSS tokens, Tailwind, Canvas simulation and a replaceable data adapter. See docs/implementation-log.md for verification and release boundaries. Dependency installation, lockfile and full production qualification must be confirmed in a network-enabled environment.
