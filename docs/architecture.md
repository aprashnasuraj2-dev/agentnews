# Architecture and release boundary
- Locale-prefixed App Router pages, a shared editorial shell and CSS-variable themes.
- Domain data is deterministic and fictional. Query and adapter contracts live in lib/api. Some static edition components import authored fixtures directly; migrating those consumers to the HTTP adapter is required before live data is introduced.
- Canvas 2D uses fixed-step playback and deterministic timeline-derived agent states, packets and particles. The drawing and UI controllers are separate. No server inference.
- SVG cartoons use separate pencil, outline and color layers with dated metadata and watermarked downloads.
- Browser persistence is local and versioned. Speech synthesis depends on an installed matching-language device voice.
- Service worker caches public navigation and immutable assets; it does not cache RSC requests or API requests. No analytics or personal server-side storage.
- No real publisher ratings, live market data, actual news, independent verification or subscription delivery are claimed.
- TypeScript/JavaScript are used for the browser, CSS and SVG for layout/art, and shell/YAML for quality tooling. A separate Rust/WASM engine would add build and download complexity before profiling demonstrates a need.
- CSP currently permits inline scripts and styles for Next.js compatibility; it is not a strict nonce-based CSP. Reassess before enabling external data or public indexing.
