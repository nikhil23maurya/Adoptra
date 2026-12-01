# Business UX overhaul - 1 December 2026

This supersedes the earlier default terminology and workflow. The approved task was implemented only in `C:\Users\nikhi\Projects\Diffra`. Cyntrova was used as a read-only visual reference; no Cyntrova files or production settings were changed.

## Delivered experience

The five default stages are Your business, Market research, Possible growth, Ways to grow and Your next steps. First-time users receive a welcome explaining the outcome and an Analyse my business action. Returning users see saved analyses. Home, My analyses, New analysis, Reports and Settings form the main navigation.

The two-step business form preserves entries when moving back, accepts unknown answers and discloses illustrative audience/customer counts. Files explain their benefit and show actual extracted records. Live research retains real source discovery and streaming, adds business relevance to findings, separates evidence from assumptions, and keeps original source titles. No model reasoning or invented progress is displayed.

Growth results lead with their meaning, reached-run denominators and possible outcome ranges. Strategy controls explain hypothetical advertising, recommendations and launch changes without assigning budgets. The action plan explains what to do, why, how to start, what to measure and what would indicate success. Scientific inputs, calibration, network structures and recorded population inspection remain available through optional details.

The UI retains the Cyntrova Journal/Bank direction: Plus Jakarta Sans, light blue-white surfaces, royal-blue controls, rounded sections and restrained dark header. Existing animated research and human population remain functional. Reduced-motion users can read all landing sections without scrolling them into an animation.

Reports begin with the business summary and research, followed by growth, practical comparisons, actions, reliance limits, methodology and references. Customer counts entered in the profile are distinguished from the actual starting share used by a calculation fitted to historical records. The strategy comparison has its own page to prevent an orphaned final row.

## Files and boundaries

Added presentation modules: `src/business.ts`, `src/business.css`, `src/components/HomeWorkspace.tsx` and `tests/business.test.ts`.

The approved UI changes use `src/App.tsx`, `src/main.tsx`, `src/api.ts`, the Landing, Onboarding, Workflow, ResearchWorkspace, ExperimentWorkspace, Results, Charts and PopulationViewer components, plus `server/report.ts`. Optional profile/finding metadata is backward-compatible in the existing schemas/types and research output. `tests/api.test.ts` and both browser test files cover the resulting flow. This note, the validation notes, README and demonstration walkthrough document the current experience.

The simulation algorithm, seeded RNG, calibration algorithm and existing saved numerical results were preserved. Authentication/session services, server-side ownership checks, Cyntrova accounting, purchase, auth, tenant/RBAC, database and deployment configuration were not modified. Frontend cached project state is cleared when the displayed account changes. No database migration was required.

## Verification

- 45 backend/scientific tests passed with zero failures, including legacy wording, actual starting-share provenance, unknown-answer metadata, conditional milestones, strategy ranking and safe error messages.
- The 24 seeded pre-overhaul fixtures retain identical simulation hashes. Complete person states still reconcile to weekly totals across every topology.
- All three business browser journeys passed after the final report/start-point/reduced-motion corrections: historical records through downloaded report; private signup, back navigation, unknown answers, file upload and a computed example without changing the account; 390px navigation and reduced-motion layout without horizontal overflow. The complete desktop journeys collected no page exceptions.
- An additional live-research visual audit completed using the authorised Azure provider, real returned sources, a 2,000-person calculation, strategy comparisons, action plan, camera/inspection and optional scientific views. It was not repeated after wording-only edits.
- TypeScript and the production Vite build passed. Existing Zod annotation notices and the approximately 906 kB main-bundle warning remain non-blocking; no dependency upgrade or unrelated bundle refactor was performed.
- The final configured-credential scan passed without printing secrets. Azure availability and `azure_openai` / `gpt-6.1-sol` were confirmed by the local configuration endpoint.
- The final synthetic Payline report was generated from saved results, rendered with Poppler and visually inspected across all 10 pages. The report is an example, not measured business performance.
- Desktop welcome, growth setup, results and action-plan screenshots, mobile landing/analyses, and the full live audit were visually reviewed. Evidence is under `output/business-*.png`, `output/business-audit/` and `output/pdf/business-pages/`.

## Local operation and limits

The later final local launch supersedes this development-preview status. The optimized release is served at http://127.0.0.1:4310 through Start-Diffra.ps1. See LOCAL-LAUNCH.md for the current release checks, the isolated horizon-control correction and operational boundaries.

This uses the existing TypeScript ABM, not NetLogo. Default calculations contain 1,000 people and support up to 10,000. Population classifications describe model probability contributions, not proven real-world causes. Historical fitting is in-sample; variability bands are not independently validated forecast confidence. Audience sizes, advertising and referral effects require real evidence before business spending decisions. No marketing budgets, returns or guaranteed growth were invented. Scanned-document OCR, public deployment and a production operations certification are outside this UX release.
