# Diffra computational methodology

## State and weekly transition

Each agent is non-adopting, independently adopted, peer-attributed adopted or initially seeded. For each non-adopter at week t:

`P_i(t) = min(1, max(0, p + q × A_i(t)))`

`A_i` is the fraction of adopted neighbours in the prior state. Isolated agents use p alone. Fully mixed populations use the prior population adoption fraction without an explicit complete graph. Every agent consumes one independently generated uniform decision per tick; already adopted agents consume but ignore their draw so strategy streams remain aligned. All successful decisions apply after the entire prior state has been read. Adoption is irreversible.

A successful draw below p is labelled independent; the remaining successful probability mass is labelled peer influence. This additive probability-mass convention reconciles contributions to new adoption. It is algorithmic attribution, not proof of causation. Initial seeds are excluded from both contribution totals.

## Networks

- Random: undirected Erdos-Renyi G(N, degree/(N-1)), sampled with geometric skipping to avoid scanning every pair.
- Small world: an even-degree ring lattice with Watts-Strogatz rewiring probability 0.1; no self-links or duplicate edges.
- Scale free: Barabasi-Albert attachment with `m=max(1,floor(degree/2))`, complete initial clique, and a degree urn for preferential sampling. Configured degree is a target scale, not an exact finite-graph average.
- Fully mixed: no adjacency matrix; the population adoption fraction directly supplies social exposure.

Adjacency lists are O(N+E); adoption steps are O(N+E). Graphs, seeding and decision generation use distinct deterministic RNG streams. Each repetition regenerates its network; strategies in the same repetition use the same graph and decision seeds. Hub campaigns preserve the existing randomly positioned customer seeds and add the highest-degree unseeded agents. Equal-sized random campaigns extend the same random seed ordering.

## Population and market

N defaults to 1,000 and is bounded at 10,000. M is the user-reviewed addressable market assumption. Starting seeds are `round(latest cumulative adopters / M × N)`, or the company's existing customers if no historical series exists. The finite simulated fraction can be interpreted proportionally, but it is not a validated population forecast.

One tick is one week. The reporting interval only subsamples displayed results; every weekly tick is still computed. CSV date columns map elapsed calendar days to weeks by rounding, with a visible warning. Numeric months use 52/12 and rounding with an explicit approximation warning. Weekly probabilities are fitted directly against elapsed observation weeks; coefficients are not divided by four or twelve.

## Calibration

Historical calibration requires at least six valid increasing observations with nonconstant cumulative adoption. Market size is held fixed. The weekly aggregate recurrence is:

`C(t+1) = C(t) + (M-C(t)) × clamp(p + q × C(t)/M, 0, 1)`

A deterministic bounded coarse search followed by bounded Nelder-Mead optimisation minimises mean squared cumulative-adopter error. Initial adoption is the first observed cumulative count; irregular observations are compared at their actual elapsed weeks. Validation rejects duplicate/reversed periods, decreasing totals, totals above M and inconsistent acquisition/cumulative counts.

Reported RMSE and R² are in-sample descriptive fit metrics. They are not out-of-sample accuracy. p/q identifiability may be weak when only part of the adoption curve is observed, M is incorrect or the observations are sparse. Sensitivity ranges are explicit assumptions, not bootstrap intervals or numerical confidence scores. Aggregate Bass-inspired coefficients need separate validation before being transferred to a local influence network.

## Research-based scenarios

Structured research separates user input, tool-sourced findings and assumptions. Source URLs are retained only if returned by the actual provider's web-search/citation metadata. Unsourced factual findings are downgraded to assumptions. The external-search flag requires a completed search-tool call. The sample research cites diffusion methodology only and explicitly disclaims company-specific external research.

Baseline coefficients are the reviewed estimates. Conservative and optimistic ranges are sensitivity inputs, and scale around manual advanced changes while retaining the baseline within the bounds. Advertising and referral interventions multiply p and q and clamp each at one. Seeding changes initial agents. These are hypothetical intervention assumptions; no causal efficacy or profit is claimed.

## Repetitions, uncertainty and milestones

Standard scenarios use 30 independent repetitions; advanced settings permit 1–100 with a compute budget. Every weekly series contains full population counts. Mean adoption and empirical 10th–90th percentiles summarise stochastic outcomes at fixed inputs. They exclude structural model uncertainty and unknown market parameters.

25%, 50%, 75% and 90% thresholds record the first actual crossing week, including zero if already reached. Unreached thresholds remain null. Displayed mean crossing times are conditional on reaching, accompanied by reached/total counts. There is no fabricated crossing, horizon substitution or LLM-generated number.

## Academic comparisons

| Experiment | Supplied reference mean | Diffra observed 30-run mean |
| --- | ---: | ---: |
| E6 baseline | 8.3 | 7.97 |
| E6 advertising x3 | 4.9 | 4.77 |
| E6 cashback x2 | 6.1 | 5.97 |
| E6 combined | 4.0 | 3.97 |
| E7 no seeds | 15.2 | 14.30 |
| E7 ten random seeds | 13.2 | 12.33 |
| E7 ten hub seeds | 7.5 | 7.40 |

All means are in weeks. N=1,000; E6 p=0.03/q=0.40 with small-world degree 10; E7 p=0.005/q=0.40 with scale-free attachment m=5. Seeds start from 2026 with independent repetition offsets. The original NetLogo implementation and original graph construction details were not supplied. Differences can reflect graph generation, degree, rewiring, seed handling and week-zero conventions. The probability rule was not manipulated to match references.

Run `npm run benchmark` to reproduce the local table; the output is saved as `output/benchmarks.json`.

## Scientific boundaries

The model assumes homogeneous weekly p/q, a static graph, irreversible one-time adoption and no price, churn or multi-product competition. Uploaded observations, company claims and synthetic scenarios are not independently verified. Independent empirical validation and controlled campaign data are needed before using results for consequential business forecasts.
