# Business intake acceptance — 2 December 2026

Verified in `C:\Users\nikhi\Projects\Adoptra-decision-intelligence`, branch `feature/adoptra-decision-intelligence`. This is a local Adoptra delivery. No Cyntrova or production deployment change is included.

## Results

- All 83 backend/scientific tests passed, with zero failures or skips. Coverage includes existing authentication, CSRF, ownership, historical/report consistency, financial calculations and original seeded references, plus website URL/DNS/redirect/robots safety, idempotency, quoted evidence, account isolation, cancellation, financial-field injection and objective framing.
- TypeScript and the final production build passed. The existing dependency annotation notices and approximately 1 MB application bundle warning remain. Dependencies and lockfiles are unchanged.
- All 13 distinct controlled browser cases have passing runs in bounded batches: three intake cases, four business journeys, account controls, two manual simulation cases and three research-motion cases. The latest five-case run passed after introducing the dedicated website scene: website autofill, manual preservation, required target and bare-domain normalization, saved dashboard inspection, and desktop/mobile Start/1x/Next controls. Website-scene checks also verify reduced motion, completed motion, separation from the market-research component and containment at 1366x768, 1920x1080 and 390x844.
- One genuine website + configured Azure acceptance run passed in approximately 1.4 minutes. Eight Plausible public pages yielded eleven qualitative suggestions with matching source quotes. Manual name and geography were preserved. Budget, product price and customer target stayed unknown. The owned evidence persisted into the business, real market research and immutable simulated result context. Dashboard strategy/week inspection left saved history unchanged.
- The live provider run preceded the final presentation-only website scene, immediate saved-chart rendering and bare-domain save refinement. The final scene was checked with controlled provider events; the backend extraction and evidence pipeline stayed unchanged. The saved live dashboard was subsequently captured from the final build at all three viewports without another provider request, and its complete project payload remained byte-identical.
- Configured-credential scans cover the final frontend and staged changes. Ignored credentials, databases, diagnostics and browser artifacts are excluded from the commit.

## Corrections found during acceptance

The first live response supplied multiple suggestions for some fields. The extraction contract now uses a strict object with one nullable entry per qualitative field, preventing duplicate field suggestions. Invalid financial keys are rejected. Unsupported source quotes remain excluded.

A browser assertion incorrectly treated the calculation interval as a gap in saved weekly observations. It now verifies the actual stored week at the next point; the simulation engine was not changed. Separate browser runs now use separate artifact directories to prevent trace-file contention. Request limits and containment assertions were preserved.

## Files and protected scope

New website pipeline files: `server/website-fetch.ts`, `server/website-intake.ts`, `src/core/website-intake.ts`. New UI files: `BusinessProfileFields.tsx`, `WebsiteIntakePanel.tsx`, `WebsiteResearchScene.tsx`, `DashboardInsights.tsx`, `business-intake.css`, `website-research.css`. Objective framing is in `src/core/business-objective.ts`.

Integration changes are limited to project/evidence and recommendation extension points in `server/app.ts` and `server/research.ts`, frontend onboarding/dashboard wiring, shared optional payload types and stylesheet imports. Existing browser fixtures now supply the required business description. New tests are `website-intake.test.ts`, `website-intake-failure.test.ts`, `business-objective.test.ts`, `business-intake.spec.ts` and the explicitly gated `website-live.spec.ts`.

Authentication and permission internals, scientific equations/workers, financial services, existing saved results, reports, database tables, production configuration, provider configuration, dependencies, Cyntrova, main and Render were not modified. Website intake uses existing ownership, audit and job interfaces. The original founder project payloads are checked before and after restarting the isolated preview.

## Artifacts and limits

Local evidence is under `output/business-intake/`: `live-acceptance.json`, `final-visual-check.json`, `founder-preservation.json`, source-backed profile and live-research captures, final `website-scene-*` and `verified-dashboard-*` screenshots, and separate browser test directories.

Website reading is bounded to eight relevant public HTML pages and does not execute JavaScript. Sparse, blocked or oversized sites require manual details. Website claims need review and do not establish customer counts, budgets, conversion, launch status or financial performance. Objectives change decision framing and actions rather than forcing different simulated numbers.

The local preview remains at http://localhost:4322. The disposable browser-test instance is stopped after validation.

## Large-page correction — 2 December 2026

The founder's Cyntrova website failed because its approximately 433 KB homepage exceeded the original 300 KB HTML limit. The website response reader now streams plain, gzip, Brotli and deflate content, bounding compressed transfers to 1 MiB and decoded/plain HTML to 2 MiB independently. Non-success response bodies are discarded before decompression, so oversized redirect or error pages do not prevent their status from being handled. Public DNS pinning, reserved-address blocking, redirect/robots rules, page counts, text limits, request timeouts and AI schemas are unchanged.

All 86 backend/scientific tests passed, including new coverage for large script-heavy HTML, all supported encodings, decompression bombs, excessive compressed transfers, malformed content and cancellation without partial evidence. A real Cyntrova browser/Azure intake passed in 22.6 seconds, reading eight public pages and autofilling source-backed business details without the page-size error. Evidence and the final screenshot are in `output/business-intake/cyntrova-large-page-acceptance.json` and `cyntrova-large-page-autofill.png`.

The change is isolated to `server/website-fetch.ts`, the new `server/website-response.ts`, response regression tests and a gated Cyntrova live acceptance test. No Cyntrova files, auth, permissions, simulation or financial logic changed. Extremely large or invalid responses remain bounded rather than allowing unlimited downloads.

## JavaScript website metadata and cross-website draft correction — 2 December 2026

PrintRocket's initial HTML contained only a short title and an empty application root, so the reader incorrectly rejected it despite useful published descriptions and JSON-LD. The reader now includes bounded, whitelisted business/FAQ metadata as untrusted source evidence and follows owned sitemap page locations when HTML navigation is absent. Metadata-only content is disclosed rather than represented as an executed JavaScript page. Scripts, arbitrary schema keys, aggregate ratings/customer counts and external sitemap locations are not imported or executed. Existing public-address, robots, transfer/decompression, text, page-count and time protections remain in place.

Website changes also clear only untouched AI suggestions from the previous website, retaining manual/revised fields and numerical inputs. This prevents one business's AI details from remaining in another website's profile. The same rule handles saved intake fields in an editing draft; historical project data is unaffected until an explicit save.

All 89 backend/scientific tests passed. TypeScript and the optimized build passed. Five browser cases passed together, including real PrintRocket/Azure autofill in 19.7 seconds and a two-website regression for stale suggestions and manual preservation. The real intake read eight public URLs, retained matching source quotes, populated the PrintRocket business profile and showed no error. These URLs expose shared published metadata, so they are not claimed to represent independently rendered interactive content. Evidence is in `output/business-intake/printrocket-acceptance.json` and `printrocket-autofill.png`.

Files added are `server/website-metadata.ts`, `tests/website-metadata.test.ts` and the explicitly gated `e2e/website-spa.spec.ts`. Changes are limited to website crawling, qualitative suggestion cleanup, onboarding integration, related browser tests and documentation. Auth, ownership, scientific workers, financial services, provider/production settings, dependencies and Cyntrova remain unchanged.
