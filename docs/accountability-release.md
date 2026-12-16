# Accountability release
Candidate branch: feature/accountability-daily. Apply 0010_accountability.sql before deploying the Worker and Pages routes. Do not publish review-only stories or bypass existing qualifications. Do not deploy or enable paid providers solely for these features.

## Daily schedule and quotas
The existing 18:25 UTC tick (00:10 Kathmandu) queues prediction, debate, and forgotten_check. No additional cron. Each daily content job is fenced by kind + Kathmandu date independent of version. Max one model step and one provider attempt, no tools, per kind per day. Insufficient eligible published stories or qualified route yields held, not fabricated content. At most 2 new inference calls/day and 3 planned queue jobs/day, excluding platform redeliveries. Typical successful day writes four collection snapshots (prediction twice, debate, forgotten); retries/rebuilds add writes. Pages public handler reads KV directly with cache headers, no D1 or model read-path cost. Pages Function and KV request limits still apply to uncached requests.

## Routes
Both /ne and /en expose forgotten, predictions, debate-court, and the Arena links to the court. Editorial content remains Nepali. Jury votes stay on the device; no aggregate poll or personal identifiers are collected.

## Forgotten
Commitment keyword admission, exact archive cluster coverage, oldest-checked rotation of up to 100 topics, small unverified title similarity sample. Debt = min(100,max(0,3*(floor(days since latest matching archived publication)-14))). This is an archive coverage proxy, not evidence that a promise was broken or that the entire media ecosystem stopped reporting. Limited recall across title changes, languages, and archived source retention. The front end shows unverified hints separately.

## Predictions
Permanent D1 records, probability, deadline (1–90 days), objective rule and evidence IDs. One overdue prediction may be assessed within the same daily prediction call using later independently attributed source snippets. Exact excerpt and two-source admission are necessary but not sufficient for factual correctness: AI semantic judgment can err. No outcome from silence. No investment advice. An operator may correct a result by inserting a new editorial revision with evidence and reason; never rewrite the old forecast or prior outcome. Effective outcome uses latest revision. Example parameterized statement (bind a valid existing day, next revision, result, evidence HTTPS URL, explanation and current epoch; use independently verified sources):
```sql
INSERT INTO prediction_outcomes(day,revision,result,method,evidence_url,explanation_ne,resolved_at)
VALUES(?,?,?,'editorial',?,?,?);
```
The nightly prediction snapshot refresh includes effective revisions. UI shows newest 90 daily records; D1 retains all, accuracy uses entire ledger. Historical detail pagination is a later improvement.

## Debate
Two simulated advocates plus judge in one model call; their evidence IDs must be from the selected published story. No fabricated attribution, not an actual court. Separate evidence and weaknesses for both sides. Source admission does not guarantee that model-generated text is accurate. Read original reporting.

## Release gates
Run npm run typecheck, npm run lint, npm test, npm run build and browser/accessibility tests. Confirm D1 migration on staging or backup; confirm Worker qualification, schedule, snapshot rebuild and all three Pages routes, including empty/held states and idempotent redelivery. Review quota metrics and confirm no secret or review-only story leakage before promotion.

## Follow-up Desk retirement

The Follow-up Desk is no longer public or scheduled. Prediction and debate continue independently. Existing historical records are retained; no follow-up searches run.
