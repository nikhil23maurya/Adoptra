# Decision Intelligence local acceptance release

This branch makes the business objective the default experience: business and objective, market research, reviewed model inputs, user-controlled adoption analysis, and an integrated decision dashboard. The Scientific Lab opens the same saved experiment and exposes its parameters, network comparisons, recorded agent states, distributions and controlled calculations.

## Isolation and local operation

- Branch: `feature/adoptra-decision-intelligence`.
- Worktree: `C:\Users\nikhi\Projects\Adoptra-decision-intelligence`.
- Preview: http://localhost:4322.
- SQLite: `data/decision-intelligence/diffra.sqlite` inside this worktree.
- Secure provider credentials remain in the ignored local `.env`; the browser receives no provider keys.
- This worktree started at fetched `origin/main` commit `2b72be3`. The original `main` checkout at `07df8cc` and the existing V2 worktree are preserved. No merge, push or Render deployment is part of this acceptance release.

Run `npm run build`, then `./scripts/start-decision-intelligence.ps1` from this worktree. The launcher validates the branch and local isolation settings, starts a hidden background process using an absolute source path, and records its identity in `output/decision-intelligence/process.json`. Use `./scripts/stop-decision-intelligence.ps1` to stop only that recorded instance. Stop a running calculation through the application before stopping the server; interrupted operations are recovered as failed on restart and completed results remain preserved.

## Static simulation root cause and current execution flow

The earlier static preview created a paused representative worker without making the required second action clear. Separately, cached population geometry could overwrite the new streamed run during rendering. Cached reuse now retains only geometry, while current run states and aggregates remain authoritative.

After founder review, the execution flow is explicitly user-controlled. **Open my simulation** prepares a seeded population at week zero. **Start simulation** begins genuine computation at the default **1x**, meaning one simulated week per second. Pause, resume, weekly stepping and faster execution rates continue to control the worker. Completing the representative run leaves it on screen; **Next: compare growth outcomes** starts the full-speed repeated comparisons. When those finish, the saved comparison remains visible until **Next: business decision** is clicked. Refreshing a completed simulation retains this final navigation gate. Scientific Lab uses the same worker and manual gates.

`simulationSession()` and the full-speed engine share one synchronous weekly kernel. A completed representative is reused exactly once in its matching ensemble. Reset produces a new experiment identity, stale controls are rejected, and monotonic job snapshot versions prevent older acknowledgements from replacing newer streamed state. Playback is labelled separately from live worker execution.

## Premium research presentation

The research workspace uses scalable SVG graphics with layered orbital motion, a processing sweep and interactive research areas. The business context is supplied by the project; search and source counts come from observed research events. Topic selection changes the context being inspected, not the provider's research state. No search, source, finding or progress percentage is invented by the animation.

Continuous motion stops on completion, cancellation, failure, hidden tabs and reduced-motion preferences. The research record supports keyboard focus and Escape dismissal. The same royal-blue workflow theme refines controls, scientific inputs, simulation surfaces, dashboard panels and budget tables without changing their calculations or actions.

## Budget methodology

Budget planning is independent of the ABM. No spend-to-p/q mapping, rupee ROI, profit prediction or validated paid-customer forecast is inferred from an adoption coefficient.

Money is parsed into integer currency minor units. INR, USD, EUR and GBP use two decimal places; JPY uses none. Largest-remainder allocation accounts for every minor unit. Total capital preserves the stated operational reserve; an unknown reserve produces an explicitly provisional 80% operational envelope that must be reviewed.

Without comparable campaign evidence, the app proposes contextual, phased customer validation and acquisition tests. Most pre-launch funding remains conditional. Amounts are heuristic experimental proposals, not an empirically optimal allocation. Zero acquisition records do not establish a positive response.

With at least two compatible reviewed channels, the separate response model uses bounded diminishing returns, `capacity * (1 - exp(-spend / scale))`. A supplied historical spend/acquisition anchor fits the scale; a supplied capacity remains an assumption. Reviewed acquisition-cost bounds can supply alternative conditional response curves. Channel periods, currency and acquired-customer kind must be compatible. Declared minimums, maximums and remaining operational customer capacity constrain the allocation. Incremental conservative-response allocation does not claim global optimality or the complete implementation of a marketing-mix model. Historical anchors alone do not estimate forecast uncertainty; lower and upper curves can coincide. Channel overlap prevents a claim of unique summed acquisitions.

Budget edits append versions and evaluate only supported response models. Other edits remain explicitly manual plans without changed adoption curves. The original declared budget ceiling is retained across smaller exploratory envelopes. Unsaved or invalid allocations prevent export. Export finalizes the saved report and freezes further budget and interpretation changes; a new growth analysis creates a new editable experiment.

Paying customer targets require supplied conversion information before conditional target timing can be shown. Unknown conversion stays unknown. Stochastic outcome bands describe repeated model variation under assumptions, not real-world forecast confidence. Strategies must pass a practical improvement screen; ties and negligible gains can produce no recommended intervention.

Conceptual references, not claims of implementing their complete statistical systems:

- [Google Meridian scenario planning](https://developers.google.com/meridian/docs/post-modeling/scenario-planning-and-future-budget-optimization)
- [Meta Robyn response and allocation](https://facebookexperimental.github.io/Robyn/docs/features/)
- [Pre-launch Bass demand forecasting](https://doi.org/10.1016/j.techfore.2013.07.008)

## Acceptance evidence

Automated and live evidence for this branch is recorded in `DECISION-INTELLIGENCE-VALIDATION.md`. Output artifacts are local and ignored by Git. Historical validation documents describe older releases and must not be used as proof of this release's live-provider test.

The application remains a local founder preview. Scientific assumptions, campaign stability, customer retention and actual acquisition performance require subsequent business validation. Existing authentication and ownership services, SQLite schema and dependencies remain unchanged.
