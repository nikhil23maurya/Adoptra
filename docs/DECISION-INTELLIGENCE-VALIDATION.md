# Decision Intelligence validation - 2 December 2026

## Scope

An isolated local founder acceptance release on `feature/adoptra-decision-intelligence`, based on fetched main at `2b72be3`. No main modification, remote push, merge, Render deployment or Cyntrova change was performed. Original Adoptra main remains clean at `07df8cc`; existing V2 work is retained.

## Automated verification

- `npm test`: 76 passed, zero failed or skipped. Includes authentication, origin validation, account ownership, uploads, persistence, recovery, research provenance, calibration, job controls, cancellation, seeded simulation fingerprints, append-only budget versions, currency precision, constraints, target semantics and report consistency.
- All 24 original seeded scientific reference runs remain exact. The one-week and full-speed paths share the same kernel, preserve synchronous decisions and reuse the representative exactly once in its matching ensemble.
- `npm run build`: TypeScript and optimized Vite build passed. Existing dependency annotation notices and the approximately 986 kB main bundle warning remain. No dependency or lockfile change was made.
- `scripts/check-client-secrets.ts`: configured backend credentials absent from the frontend build.
- The complete 17-case browser suite was executed. The final controlled run passed all 16 non-live cases. The live visual audit identified responsive defects that were corrected without relaxing its width assertions.
- Final report layout changes passed the decision API integration test and TypeScript verification. The final four business checks passed in the focused rerun. The final live audit passed separately, followed by a passing CampusBite regression after responsive donut sizing. All 17 unique browser cases have passing runs after their identified fixes.

## Required business cases

1. CampusBite: fictional pre-launch meal subscriptions for Delhi NCR students; zero initial customers, unknown audience represented by a disclosed 10,000-person assumption, INR 500,000 marketing budget, 26 weeks, target of 1,000 paying customers. Automated progression, budget amounts, edits, locks, report matching and account persistence passed. Unknown paying conversion stays explicit; the model is not forced to reach the target.
2. Existing business: explicitly synthetic weekly records from `samples/payline-synthetic-weekly.csv`, plus supplied channel campaign fixtures. Historical p/q calibration, 409 starting adopters, bounded response scenarios, Scientific Lab controls and preservation of the prior experiment passed.
3. Insufficient-information startup: no budget, verified audience or historical observations. Missing financial values remain unknown; the app provides adoption scenarios and customer tests. Explicit horizon recalculation creates a new experiment and retains the original. Mobile navigation and persisted scientific display preferences passed.

## Defects corrected during acceptance

- The business action initially created a paused worker and needed a second Run. Business execution now starts automatically; Scientific Lab keeps manual controls.
- Cached geometry could replace current run states. Only geometry is reused, and streamed states remain authoritative.
- Optional campaign spend reformatted on every keystroke and could retain stale values after invalid text. Raw input is retained, per-field validation blocks submission, and blank versus zero is preserved.
- Validation messages changed the campaign field's accessible name. The explicit field label now stays stable.
- Research SVG intrinsic sizing clipped lower topic nodes on laptops. Its flex sizing now keeps the diagram and caption inside the workspace.
- Long returned source citations caused mobile evidence overflow. Finding text wraps, duplicate inline citation syntax is hidden in the concise view, and the authoritative source link and saved research remain available.
- The budget grid inherited the table's minimum width on mobile. Grid children may now shrink, while the table scrolls within its own container.
- Budget PDF headings could be separated from their first paragraph. Pagination keeps them together; the diagram legend uses measured text heights for supported category counts.

One intermediate navigation test failed because a concurrent local rebuild temporarily removed `dist/index.html`. It passed in the subsequent stable-build run. The final tests run against a completed build and restarted server.

## Local artifacts

Artifacts are ignored by Git and available in this worktree:

- `output/decision-intelligence/audit/`: 1366 x 768, 1920 x 1080 and 390 x 844 viewport and full-page screenshots for objective, budget inputs, optional records, active research, reviewed inputs, real computation, dashboard sections, Scientific Lab and agent inspection.
- `output/decision-intelligence/live-evidence.json`: live research sources and available query metadata, exact inputs, experiment and budget identities, interpretation status and report association.
- `output/decision-intelligence/CampusBite-live-full-report.pdf`: exported saved live experiment, with matching business and budget amounts.
- `output/decision-intelligence/pdf-review/`: rendered report pages and visual review sheets.

Live-provider verification and final PDF inspection are distinguished from controlled fixtures; prior releases' live reports are not evidence for this branch.

## Practical limits

Research-derived p/q and network settings remain exploratory without historical calibration. A source URL does not validate a numerical coefficient. Budget response capacity and future campaign stability are reviewed assumptions, not enterprise marketing-mix modelling or validated ROI. Paying conversion and post-adoption retention are not established by adoption alone. AI interpretation is schema-validated and can fail; the saved calculation-based plan remains available with a truthful status.

Export finalizes that experiment's report. New analysis creates an editable experiment rather than changing a finalized budget. Local SQLite persistence and server-side provider configuration are preserved; public deployment is outside this acceptance task.

## Completed live acceptance

The configured Azure provider completed real CampusBite research in this branch, returning 24 source URLs and one available query record. Missing query metadata was not invented. AI interpretation completed successfully and the saved recommendation mode is `ai`; numerical scenarios and the original budget stayed unchanged.

The saved analysis uses 1,000 agents, a disclosed 10,000-person audience assumption, zero initial adopters, 26 weeks and 30 repetitions per comparison. Its exact p is 0.0045000000000000005 and q is 0.045. Organic final mean adoption is 18.6%, with a 16.1-20.8% empirical range. Paying conversion remains unknown. The INR 500,000 proposal allocates INR 175,000 to initial tests and keeps INR 325,000 conditional.

All 15 pages of the matching live PDF were rendered with Poppler and visually reviewed. Text-body geometry checks found zero out-of-body words. The report carries the correct experiment and budget identities, price of INR 2,499 per month, full research references and saved AI actions. Budget headings remain with their first paragraph and references remain together. Browser capture waits for finite transitions and responsive chart reflow before applying the unchanged containment assertion.

The 84 viewport/full-page screenshots cover the required laptop, desktop and mobile sizes. The local `review-gallery.html` indexes them. A final mobile inspection also verified that the responsive donut ends before the summary column rather than overlapping its labels.

For founder testing, the same saved parameters and evidence were recalculated into an editable experiment. Its scenarios and network comparisons match the exported analysis exactly. The finalized AI report remains in history. Its AI text was not copied to the new calculation: the editable preview has a freshly calculated fallback plan and can request its own AI interpretation. The preview path and reproducibility checks are recorded in `live-evidence.json` under `founderPreview`.

The latest optimized app remains running at http://localhost:4322 with a separate SQLite database and cookie. The founder dashboard is open in the in-app browser. No background analysis remained running at handoff.

## Resumed acceptance verification - 2 December 2026

The interrupted delivery was resumed in the existing worktree and branch. No product source was changed during this resumed verification; the pending feature implementation was preserved for its local commit.

- `npm test`: all 76 tests passed again, with no failures or skips, including the 24 original seeded scientific references.
- `npm run build`: TypeScript and the optimized production build passed again. The existing dependency annotation notices and approximately 986 kB main bundle warning remain.
- `E2E_BASE_URL=http://localhost:4322 npx playwright test --grep-invert 'live Azure CampusBite'`: all 16 controlled browser cases passed in one run (3.1 minutes). These cover all three business cases, currency entry, automatic execution, actual worker controls, scientific revisions, historical preservation, report matching, SSE recovery, cancellation and research states.
- The frontend build and staged changes passed the configured-credential scans.
- A read-only check of the isolated SQLite database confirmed that the original live experiment is finalized with its AI interpretation and 24 saved source URLs. The founder preview remains editable and current. Their parameters, decision inputs, seeded scenarios and network comparisons match exactly.
- The unchanged live PDF was checked against the saved experiment and budget identities, INR 500,000 budget and INR 2,499 monthly price. All 15 pages were freshly rendered with Poppler and visually reviewed. Its SHA-256 is `98f8f55fe3a7ec75a2c03a3c4777e132abd7ed80eb33c77f214a31183a69c2f7`.
- The actual founder dashboard was opened and refreshed in the in-app browser. Responsive document-width checks passed at 1366 x 768, 1920 x 1080 and 390 x 844. Browser viewport overrides were reset afterward. The root HTTP response matches this worktree's freshly built `dist/index.html` byte for byte.

No fresh live-provider request was made during the resumed verification. The successful live research and interpretation described above belong to the preserved acceptance run on this same product source; the new controlled run is reported separately.

Additional local, ignored evidence is in `output/decision-intelligence/resume-verification.json` and `output/decision-intelligence/resume-pdf-review/`. Main, Render, the existing V2 worktree and all Cyntrova files remain outside this release. The isolated localhost instance stays running for founder review.

## Founder-requested manual simulation controls - 2 December 2026

The founder requested explicit Start and Next actions after noticing that automatic execution moved too quickly into the dashboard. This supersedes the automatic business progression described in the original acceptance run.

- Opening a simulation now prepares week zero and waits. The default execution rate is 1x: one simulated week per second. Start, pause, resume and weekly stepping control the existing worker.
- Completing the representative leaves it on screen. Next starts repeated comparisons at full computation speed. Completed comparisons stay on screen until Next opens the saved business decision, including after refresh.
- No adoption equations, seeded calculations, budget logic, stored report fields, authentication, ownership guards, provider configuration or production configuration were changed.
- All 76 backend/scientific tests passed. The updated decision API test verifies no unsolicited calculation, default pacing, rejected premature comparisons, ownership, explicit comparison start and unchanged financial/report consistency. The original 24 seeded references remain exact.
- TypeScript and the production build passed. Credential scanning passed.
- The new desktop/mobile browser cases verify both navigation gates and refresh without changing history. The 18 controlled browser cases all have passing runs: 16 passed together; two that hit the shared test API request limit passed in a fresh isolated test instance (2 passed, 36.5 seconds). Request limits and assertions were preserved.
- An initial browser helper incorrectly skipped a temporarily disabled Start while a speed acknowledgement was pending. The helper now waits for readiness, and failed journey fixtures cancel their own jobs. Only the two identified failed fixture jobs on the founder preview were cancelled through authenticated APIs. Subsequent runs used disposable databases at localhost:4338.

The latest manual controls are served at localhost:4322. Screenshots are in `output/decision-intelligence/manual-controls/`. The previous live research and finalized report remain preserved; no live-provider call was needed for the execution-control change.

## Premium UI and research motion - 2 December 2026

The founder requested a richer research experience in the existing royal-blue theme. New presentation files add an SVG intelligence scene, layered orbit and scanning motion, interactive business/customer/competitor/market areas, refined evidence cards and workflow surfaces. Backend research, financial logic, provider settings and stored analysis data remain unchanged by this UI work.

- The production build and TypeScript verification passed. The existing approximately 994 kB main-bundle warning remains; no dependency or lockfile change was made.
- Five focused browser cases passed together: both manual Start/1x/Next cases plus research-event presentation, cancellation, failure, reduced motion and completed research. After final copy refinement, all three research cases passed again (16.5 seconds).
- Checks cover interactive research areas with mouse and keyboard, research-log Escape dismissal and focus restoration, pausing continuous animation when the document is hidden, preserving source URLs and query metadata, and containment at 1366 x 768, 1920 x 1080 and 390 x 844. Unknown query details remain explicitly unknown.
- A separate genuine Azure research test passed (44.5 seconds). The fictional CampusBite profile returned 30 source URLs and two observed search operations. One operation exposed query text; the missing query was not invented. External research and the saved `live` mode were verified, and continuous motion stopped after completion.
- The genuine run is separate from the founder's earlier preserved experiment and report. Evidence, active and completed screenshots, the full recording and a 12-second cropped animation excerpt are in `output/premium-research/`. The excerpt shows real processing from that test, not a mock provider timeline. The live test preceded a copy-only refinement of user-facing phase descriptions and singular/plural labels; provider logic, visuals and authoritative data were unchanged by that refinement.

Manual Start, 1x pacing and both Next gates remain in place. Main, Render and Cyntrova remain untouched. The founder preview continues at localhost:4322; the disposable localhost:4338 test instance is stopped after validation.
