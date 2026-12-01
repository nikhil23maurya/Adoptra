# Adoptra local launch

From C:\Users\nikhi\Projects\Diffra, run .\Start-Adoptra.ps1 in PowerShell, then open http://127.0.0.1:4310.

The launcher serves the optimized frontend and API in a background Node process. If the verified development preview is running, use .\Start-Diffra.ps1 -Restart. A running analysis prevents a restart. Use -Rebuild when source changes need a fresh frontend build.

Create your account from Get started. New accounts start with no analyses. Describe your business, add any records you have, research the market, explore possible growth, compare ways to grow and download your next-step report.

Accounts, password hashes, sessions, documents, results and audit events remain in the local SQLite store at data/diffra.sqlite. Existing backend ownership checks and HttpOnly session cookies protect account access. No record is deleted by the launch cleanup. localStorage stores only diffra:display:v1, containing a version and the optional research-tools display setting.

Market research requires the authorised Azure service. If it is unavailable, the UI keeps the saved business details and asks the user to try later. It does not silently substitute example research. Unknown audience sizes remain clearly disclosed assumptions.

Operational files are output/server.pid, output/server.log and output/server-error.log. The launcher verifies process identity, listener ownership and zero active analyses before a requested restart. It does not change Cyntrova or any production environment variables.

This release runs on this computer at 127.0.0.1. Public hosting and domain deployment have not been requested for this stage. Existing legacy API fixtures and previously saved examples are preserved for compatibility; they are not part of the default launch experience. This local release is not a certification of internet-facing account recovery, monitoring or multi-instance operations.

## Resume completion - 1 December 2026

Resumed the approved final-local-launch task from the interrupted report-pagination review. The optimized build is running in the managed background process, and the in-app preview is open at http://127.0.0.1:4310. HTTP health, configured Azure availability, Content Security Policy and absence of the development client were verified. No public deployment was performed.

The final audit found one configuration defect: the business horizon selector could display 26 weeks while the already-mounted advanced form retained 52. `src/components/Workflow.tsx` now synchronizes the horizon in both directions, including custom advanced values, without resetting population or other advanced edits. Saved calculations are preserved. No simulation or calibration algorithm was changed.

`e2e/journeys.spec.ts` now checks the selected horizon when opening advanced settings, subsequent changes in both directions, retention of a 2,000-person population, rejection of zero weeks and agreement between the submitted horizon, saved parameters and every scenario's last week. `e2e/visual-audit.spec.ts` checks the selected 26-week horizon before its live calculation. This document and `BUSINESS-UX-VALIDATION.md` record the current handoff; no other source files were changed during this resume.

Final checks after the correction:

- All 48 backend/scientific tests passed with zero failures or skips. Coverage includes account isolation, origin checks, uploads, idempotent jobs, result snapshots, audit records, unreachable milestones, deterministic calibration and 24 unchanged seeded reference fixtures.
- All four Chromium browser journeys passed: private account/upload/results/report/sign-in persistence; unknown answers, unavailable research, synchronized horizons and display preferences; 390px navigation and reduced motion; and actual Azure research through a downloaded report. Full journeys collected no page exceptions.
- The live Azure audit returned 12 source URLs and completed eight scenarios and four network comparisons with 2,000 people and 30 repetitions per comparison. The saved horizon and every scenario's final week are 26. No analyses remained running at handoff.
- The downloaded `output/pdf/local-launch-growth-report.pdf` was rendered with Poppler and visually reviewed across all 12 pages. Text-margin checks passed; the business chart and technical appendix agree on 26 weeks, and reference title/URL pairs remain together. The inputs include explicitly disclosed unknown audience/customer assumptions, not measured business performance. Review evidence is under `output/pdf/final-review/`; browser evidence is under `output/local-launch-audit/` and the Playwright report.
- TypeScript and the production Vite build passed. The configured-backend-credential scan found no keys in the browser build. Existing Zod annotation notices and the approximately 904 kB main-bundle warning remain non-blocking follow-ups; no dependencies were upgraded.
- Cyntrova's working-tree status matches the starting checkpoint. No Cyntrova source, auth, tenant/RBAC, accounting, purchase, database or production configuration was modified. Cyntrova's own test suite was not rerun for this standalone change. Diffra's backend authentication, ownership checks, database schema, job processing and scientific engine were also unchanged.

Login credentials and business records deliberately remain in server-side SQLite with HttpOnly sessions. Moving them into browser localStorage would weaken account isolation and expose them to browser scripts; only the harmless display preference uses localStorage. Public hosting still requires a separate deployment and operational review, including HTTPS, durable backups, account recovery and monitoring.

## Product identity update

The product now uses the owner-supplied Adoptra branding. Start-Adoptra.ps1 delegates to the existing managed launcher and preserves its process identity, active-job and data-path safeguards. Historical Diffra references below describe earlier release checks; current branding and validation are documented in ADOPTRA-BRANDING.md.
