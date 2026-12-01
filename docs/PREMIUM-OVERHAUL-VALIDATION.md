# Diffra UI and interaction overhaul — 1 December 2026

The later business UX brief supersedes the default technical presentation below. The final experience uses five business stages, result-based practical actions, a business-first report and optional scientific details. It passed 45 backend/scientific tests and all three rewritten browser journeys. See [BUSINESS-UX-VALIDATION.md](BUSINESS-UX-VALIDATION.md) for the final scope, visual checks and evidence.

The final visual direction follows the user's explicit correction: Cyntrova's published Journal Entries and Banking screens. Read-only references were the latest local JournalsPanel.tsx and BusinessBankingPanel.tsx, the BankingUi.tsx controls, and their saved browser evidence. Diffra uses the same Plus Jakarta Sans family, blue-white surfaces, royal-blue actions, rounded sections, soft shadows, and dark workspace header. No Cyntrova files were changed.

## Added and preserved

- A dedicated SSE research workspace displays observable provider operations, exposed queries, returned sources, selectable context/findings nodes, and validated research provenance. Private reasoning is ignored.
- The completed research record preserves actual skipped/completed states. Research and interpretation support cancellation; worker cancellation never commits a partial experiment.
- Complete human-agent state is recorded for the first run of each scenario. Every simulated person is rendered using cached Canvas silhouettes, worker layouts and adaptive detail. Inspection uses all contacts. Large graph overlays disclose edge sampling.
- Saved scenario selection, agent and hub inspection, zoom/pan/rotation/fit/focus/fullscreen, playback, stepping, scrubbing and three view modes share the authoritative run. Alternate topology previews are explicitly separate computations.
- Repeated experiments stream genuine completed-run ensembles, mean trajectories, empirical percentile bands and conditional median t50 with reached denominators.
- Results lead with median t50, censoring/reached counts, complete parameter/evidence snapshots, strategy/network comparisons and source-based interpretation. Reports retain direct computed values.
- Onboarding assembles the company profile progressively. Uploads distinguish a real request in progress from extraction returned and human review.
- The synchronous rule, seeded random streams, irreversible adoption, aggregate calibration and saved numerical results remain unchanged.

## Verified

- 39 backend/scientific tests passed with zero failures.
- 24 pre-overhaul seeded cases retain exact SHA-256 hashes for series, milestones, contribution totals and the original trace.
- Agent populations reconcile to every weekly cumulative count across all four topologies and random/hub seeding. Inspection leaves the run unchanged.
- Provider stream tests cover fragmented SSE, JSON fallback, missing query metadata, source protocol filtering, ignored reasoning and failed streams.
- API tests verify sessions, signup/login/logout, origin protection, project/job/SSE ownership, active-operation recovery, idempotency, cancellation, preserved snapshots, reports and audit events.
- All 3 standard browser journeys passed on the final Cyntrova-inspired theme, including 390px mobile/reduced-motion and no horizontal overflow.
- An additional full visual audit passed with actual Azure web research, 30 independent runs across 11 configurations (330 completed repetitions), and a 4,000-agent population. It verified view-mode state preservation, actual inspection and camera controls.
- The audited 4,000-agent experiment completed in about 69 seconds while the production build was also running. A nearby 1,000-agent 330-run experiment completed in about 5 seconds. These are measured local examples, not universal speed guarantees.
- 19 browser images are saved under output/visual-audit. The final synthetic Payline PDF was regenerated from saved results and all 6 pages were rendered and inspected.
- A production TypeScript/Vite build passed. Benign dependency annotation warnings were emitted by Zod.

## Operational and scientific limits

The ABM is the existing TypeScript engine, not a NetLogo runtime. Coefficients, intervention multipliers and market sizes remain explicit assumptions unless calibrated to supplied data; calibration is in-sample rather than independent forecast validation. Percentile bands measure stochastic model variability. The model does not estimate profitability or observed causal effects. Document extraction still requires readable PDF text; scanned-document OCR was not added.

The preview remains local at http://127.0.0.1:4310 with the independent Diffra SQLite store and server-side Azure configuration. User account/demo project isolation is preserved. No Cyntrova auth, purchase, accounting, permission, database or deployment changes were made.

## Local preview mode

Automatic approval review blocked the final request to restart the local server into optimized production mode, returning only blocked-by-policy. No retry through another mechanism was attempted. The existing development preview remains healthy (health and landing HTTP 200), and the final optimized build passed.
