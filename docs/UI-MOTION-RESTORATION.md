# Person view and observable research — 1 December 2026

The possible-growth results now show the existing person renderer directly, using the baseline scenario's first saved run, original parameters and seed placement. The separate customer view, camera controls, person inspection and comparison selection remain available. No new numerical model or fabricated customer states were introduced.

The existing research job stream drives a visible activity panel. The current phase has an animated focus indicator and progress segment; observed searches appear as cards, returned sources enter the source column, and the market map shows moving connections while research is running. Missing query metadata is identified explicitly. Completion, cancellation and failure stop running animations. Reduced-motion preferences disable decorative motion without hiding updates.

The query feed follows arrivals while the reader is at its bottom. Scrolling back to review earlier searches pauses following. Source links, findings and recorded operations remain reviewable after a stopped job.

## Scope

- Added `src/components/ResearchActivity.tsx`, `src/research-motion.css` and `e2e/research-motion.spec.ts`.
- Integrated presentation through `ResearchWorkspace.tsx`, `Results.tsx`, `PopulationViewer.tsx` and the stylesheet import in `main.tsx`.
- Backend/provider transport, API routes, account/session services, access checks, database and the scientific engine retain their pre-change fingerprints. Cyntrova was not modified.

## Validation

- Production build and all 48 backend/scientific tests passed.
- Eight browser checks passed, including existing signup/login, brand identity, complete analysis/report workflows, unknown inputs, synchronized horizons and mobile navigation.
- New browser checks cover sequential query/source arrival, missing query metadata, cancellation, failure, reduced-motion mobile layout, successful research completion and direct saved-run person playback.
- Person counts reconcile to the original saved calculation. Frontend credential scan passed.
- Screenshots of desktop research, mobile research and recorded people were visually reviewed.

Research animation tests use explicitly controlled browser event fixtures rather than paid external calls. The recorded-population check uses actual service-created accounts, sample research and an actual 1,000-person simulation. These interface checks do not establish empirical forecast accuracy or independently certify public hosting.
