# Abstract Articles · विचार प्रयोग

This is a Nepali-first essay desk, separate from source-linked news. Each essay advances a testable premise using a concrete example, a serious counterargument, and a question the reader can take away. Examples that are invented are explicitly hypothetical. The English edition provides navigation, not a fabricated translation.

- Production opens with two commissioned AI-assisted essays on December 16, 2026 (Nepal time). These are labeled as editorial, never as scheduler-generated; a missing exact model is disclosed rather than guessed.
- From December 17, the day's two idempotent slots first open after the ordinary newsroom dispatcher at approximately 07:25 and 18:25 Nepal time. Catch-up windows use existing scheduled ticks. One article per slot, no copy-padding or headline duplication. If the available free models cannot produce an admissible draft, leave the slot empty.
- Uses the existing free provider routing, queue, retry mechanism and invocation receipts. No new cron, subscription or inference on reader requests; a version binding of `ABSTRACT_ARTICLES_ENABLED=false` pauses only future automatic drafts, if explicitly set.
- Apply D1 migration 0015 before the Worker deployment. The archive and detail are cached separately. The front page carries at most two teasers in the existing public news snapshot, no body or extra browser fetch. Teasers refresh on the next edition build.
- Verify the public archive, both launch-article URLs, Nepal time and provenance, and an empty/invalid slot without running extra inference. Verify the first automated edition only after the scheduled windows open.
