# End-to-end correction — 2 December 2026

## Resulting journey

Business details → optional historical files → real market research → findings and reviewed assumptions → representative human-agent run → repeated statistical comparisons → growth strategies → personalised business plan → final report.

Previously, the human population was only a replay opened after the backend experiment finished. It now receives the actual baseline worker's initialized population and weekly state changes during the execution stage. Fast computations explicitly become buffered playback, and the person experience remains visible until the user continues to the comparisons. The same representative run is included as the first baseline repetition.

## Scientific and state integrity

- Added a typed experiment/seed/scenario/week protocol with immutable weekly changes and cumulative statistics. Complete agent states reconcile with the saved baseline run.
- Observation hooks preserve the original numerical kernel, RNG draws, synchronous adoption, classifications and seed placement. All 24 pre-existing seeded physics fingerprints still pass.
- Repeated experiments retain 30 default repetitions and the existing parameter and computation limits. Single-run playback and ensemble means/bands are labelled separately.
- Camera controls and person inspection stay on the existing renderer. Stream updates retain camera state; cached population layouts avoid unnecessary reconstruction during ensemble progress.
- Company, document, record review, research rerun and new scientific assumptions advance an analysis revision and clear the current result association. Historical results retain their original contexts. A missing or historical ID never silently becomes the newest result.
- Exploratory topology changes are labelled previews and offer a new analysis. Population changes preserve the chosen starting customer share.
- One decision policy is used by computed recommendations, the business plan and the PDF. It checks threshold attainment, conditional median timing, final outcomes and the lower outcome band. Tied or weaker interventions do not become winners. The combined option discloses advertising, recommendations and connected launch customers.
- AI interpretation receives the actual profile, evidence, barriers and deterministic comparison decision. Structured, qualitative actions have a transparent business-specific fallback. No profitability, ROI, causal effect or statistical significance is inferred.
- Final export validates complete runs and ensemble values, uses the immutable experiment context, and freezes the selected plan before generation. Historical reports remain accessible. Intermediate pages do not prominently offer final report downloads.

## Reliability

The job stream serves authenticated latest snapshots and durable checkpoints. Simulation progress writes are coalesced at 500 ms, while terminal states are saved immediately. Buffers contain at most the configured weekly horizon and irreversible population changes. Existing two-worker concurrency and 120-second termination limits remain.

Refresh and SSE fallback retain the execution view, including completed buffered runs. Route and asynchronous-start guards prevent another project's response from replacing the current experiment. Cancellation stops presentation and returns to current assumptions without committing a result. Worker-start errors are recoverable. Single-instance cold startup marks orphaned running operations as interrupted failures, so a Render restart cannot leave the workspace permanently busy. Completed records remain unchanged.

Render alone opts into one trusted reverse-proxy hop using its existing platform flag. Login, session generation, cookies, ownership guards and the SQLite table definitions were preserved. Forged earlier forwarding entries do not change the selected client IP. Persistent writable storage remains necessary for durable single-instance hosting.

## Executed verification

- `npm test`: **60 passed, zero failures** on the final backend implementation.
- TypeScript and production Vite build passed. Existing bundle-size and dependency annotation notices remain.
- Browser execution covered **14 distinct passing cases**: the full first run passed 12 of 13; a newly added no-history assertion was corrected to use the provided starting count when no observation exists, then that case and the new cancellation case both passed. Existing functional assertions were retained.
- Coverage includes startup and historical-record workflows, real parameter transfer, complete streamed agent reconciliation, representative-run membership, fast-run presentation, statistics, revision invalidation/history, preview/new-analysis controls, recommendations, report context, query/source integrity, completion/failure/cancellation, SSE loss, refresh, desktop and reduced-motion mobile layouts.
- Controlled browser-provider fixtures are confined to the ignored QA runner. Those checks do not claim external research was executed.
- A separate real Azure OpenAI `gpt-6.1-sol` verification completed for fictional pre-launch **CampusBite**, with zero customers and no historical records: **18 provider-returned sources**, actual query metadata, **1,000 agents**, **30 repetitions**, **26 weeks** and analysis revision **4**. The representative matched the saved ensemble exactly. Personalised AI actions completed successfully.
- The live report's experiment ID, baseline values and repetition count were checked. All **12 pages** were rendered and reviewed; a chart-introduction collision was corrected and the report regenerated from the same immutable context without another AI request.
- Credential exclusion and preserved authentication/provider/storage/calibration fingerprints were checked before publication. Cyntrova was not modified.

## Changed files

New: `src/core/analysis.ts`, `simulation-events.ts`, `strategy-policy.ts`, `experiment-integrity.ts`; `src/correction-journey.css`; `tests/correction.test.ts`, `revision-api.test.ts`, `render-proxy.test.ts`, `recovery.test.ts`; `e2e/product-correction.spec.ts`, `e2e/helpers/correction-journey.ts`; this evidence document.

Integration edits: `server/app.ts`, `demo.ts`, `index.ts`, `job-stream.ts`, `simulation-worker.ts`, `research.ts`, `report.ts`, `recover-jobs.ts`; `src/App.tsx`, `business.ts`, `main.tsx`, `core/types.ts`, `core/activity.ts`, `core/simulation.ts`; `components/ExperimentWorkspace.tsx`, `PopulationViewer.tsx`, `population-renderer.ts`, `ResearchWorkspace.tsx`, `Results.tsx`, `Workflow.tsx`, `HomeWorkspace.tsx`; existing journey/research-motion/visual-audit browser checks and `playwright.config.ts`; README.

## Limits

This is a single-instance research tool, not an empirically validated forecasting system. Model outcome bands describe variation under chosen assumptions. Contact-link rendering is bounded. Historical experiments without a complete immutable context are held rather than reconstructed from changed business data. New hosting, paid infrastructure, dependencies and database migrations were not introduced. Public Render deployment smoke verification is separate from the verified local build.
