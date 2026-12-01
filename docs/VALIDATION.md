# Verified delivery — 1 December 2026

The final business UX overhaul is documented in [BUSINESS-UX-VALIDATION.md](BUSINESS-UX-VALIDATION.md). Its final checks passed 45 backend/scientific tests, all three business browser journeys, TypeScript/Vite build and the client-credential scan. All 10 pages of the business report were rendered and visually inspected. The local preview is healthy in development mode. Older counts and workflow labels below describe earlier verification stages.

## Final checks

- `npm run build`: passed TypeScript and production Vite build.
- `npm test`: 32 passed, zero failed. API coverage includes CSV/PDF parsing in bounded child processes, account and job isolation, origin rejection, registration/login/logout, canonical observation validation, actual simulation, saved context snapshots, audit events and report bytes.
- `npm run test:e2e` against the built server: all 3 browser journeys passed. Existing-company calibration → strategy/network results → live playback → PDF download; startup onboarding → multi-document TXT/PDF upload → sample research → real scenarios; 390px mobile landing/workspace navigation and reduced-motion layout without horizontal page overflow.
- Browser page-error collectors found no JavaScript exceptions in the two complete simulation journeys.
- `npm audit --omit=dev`: no known vulnerabilities reported in production dependencies at verification.
- Frontend bundle inspection: the configured API credential is absent from all generated frontend files.
- `npm run benchmark`: seven actual 30-run E6/E7 comparisons completed; results are in `output/benchmarks.json` and methodology documentation.
- Both example PDF reports were reopened, rendered with Poppler and visually inspected across all five pages. The chart/table wrapping issue found during review was corrected before final delivery.
- Built server health and landing: HTTP 200, with Content Security Policy enabled. The local process runs independently in the background at http://127.0.0.1:4310; its PID and logs are under local ignored `output/`.

## Azure provider follow-up verified

The selected backend provider is now Azure OpenAI with the latest OCR deployment `gpt-6.1-sol`. Actual web research completed with a validated structured response and 27 tool-returned URLs, followed by AI interpretation of computed simulation outputs. The server was restarted and its configuration endpoint confirms `azure_openai` / `gpt-6.1-sol`. The Azure credential is absent from the browser bundle.

The prior direct OpenAI credit-balance failure is superseded by this verified Azure configuration. Four provider regression tests cover credential selection, deployment routing, endpoint validation and Azure authentication. The updated suite passed 32 tests, and the production build passed. A further targeted API/provider run passed all 5 tests after the live-report layout update. The live Azure report was rendered and inspected across all 8 pages, including a separate recommendations section and clear footer margins.

## Isolation

Application path: `C:\Users\nikhi\Projects\Diffra`.

Cyntrova's auth, tenant/RBAC, accounting, purchase workflow, database, UI, environment and deployment files were untouched. Its pre-existing working-tree changes remained present; no Cyntrova production smoke writes or deployments were performed.

## Findings corrected during verification

- Improved numerical optimisation to handle the correlated p/q fit valley; calibration tests recover known generated coefficients.
- Corrected the processing-state transition so completed jobs proceed to research/results rather than remaining on a finished progress screen.
- Preserved baseline customer seed placement when adding hub interventions.
- Isolated document parsers from the app server and preserved the operating-system environment needed by PDF parsing while withholding credential variables.
- Loaded spreadsheet/PDF libraries only for their corresponding file types, reducing multi-document startup latency.
- Corrected report drawing coordinates so headings and text following the chart retain full page width.
- Added full-network connectivity statistics, backend AI request limits, and reduced-motion support.

The application is demonstrated and tested as an independently hosted single-instance research tool. Empirical forecast validation, API credits and a reviewed public production operations plan remain outside the verified delivery.

## Premium UI and interaction overhaul

The superseding 1 December overhaul passed 39 backend/scientific checks, all 3 standard browser journeys and an additional genuine live-research/4,000-agent visual audit. See [PREMIUM-OVERHAUL-VALIDATION.md](PREMIUM-OVERHAUL-VALIDATION.md) for exact evidence, preserved model behavior and limits. The user's final theme reference was Cyntrova Journal Entries and Banking.
