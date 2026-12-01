# adoptra.

### Explore your market. Discover your growth.

Adoptra is a standalone market research and technology adoption analysis application. Describe a business, review market evidence, explore how a product could spread through a population, compare growth ideas, and download a practical report.

AI supports research and interpretation. A seeded mathematical engine computes the customer adoption outcomes.

![Adoptra application](docs/images/adoptra-preview.png)

## What you can do

| Stage | Capabilities |
| --- | --- |
| Your business | Create a private account, describe a new or existing business, and identify unknown customer or market inputs. |
| Customer records | Read CSV, XLSX, TXT and text-layer PDF files. Review extracted observations before using them. |
| Market research | Run server-side AI research with web search, inspect returned sources, and review evidence-backed findings separately from assumptions. |
| Research activity | Watch active stages, observable searches, incoming source links and an animated market map. Missing query details stay explicit. |
| Possible growth | Explore slower, baseline and faster outcomes using repeated, seeded agent-based calculations. |
| People in motion | Watch the actual baseline run during experiment execution, then clearly labelled buffered playback when calculation finishes. The same run belongs to the repeated ensemble. Inspect people and use camera/playback controls. |
| Ways to grow | Compare advertising, referrals, hub seeding, wider initial seeding and combined interventions. |
| Your next steps | Review result-based actions and optional AI interpretation, then export a PDF with sources, assumptions, comparisons and a technical appendix. |

The interface uses the Adoptra blue identity, responsive layouts and reduced-motion support. Accounts, business records, research, saved results and audit events live in a local SQLite database.

![Recorded human population](docs/images/customer-agents.png)

*A recorded 1,000-person test calculation, rendered through the same viewer used for saved analyses.*

## Quick start

**Requirements:** Node.js 24 or newer, npm, and writable local storage. Live research also requires your own supported AI provider credentials.

```sh
git clone https://github.com/nikhil23maurya/Adoptra.git
cd Adoptra
npm ci
```

Create `.env` from `.env.example` once:

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

```sh
# macOS / Linux
cp .env.example .env
```

Set the backend AI configuration described below, then run:

```sh
npm run build
npm start
```

Open **http://127.0.0.1:4310** and create an account. The business interface starts with your private analyses. Live research is unavailable until a provider is configured.

On Windows, the managed background launcher is also available:

```powershell
.\Start-Adoptra.ps1
# After code changes, and when no analysis is running:
.\Start-Adoptra.ps1 -Rebuild -Restart
```

For development with Vite middleware:

```sh
npm run dev
```

## AI configuration

Credentials are server-side. The repository includes a blank configuration template; it does not include an API key, local accounts, business data or generated reports.

**Azure OpenAI:**

```dotenv
AI_PROVIDER=azure_openai
AZURE_OPENAI_ENDPOINT=https://YOUR-RESOURCE.openai.azure.com
AZURE_OPENAI_API_KEY=YOUR_SERVER_SIDE_KEY
AZURE_OPENAI_DEPLOYMENT=YOUR_DEPLOYMENT_NAME
OPENAI_WEB_SEARCH=true
```

**Direct OpenAI:**

```dotenv
AI_PROVIDER=openai
OPENAI_API_KEY=YOUR_SERVER_SIDE_KEY
OPENAI_MODEL=YOUR_SUPPORTED_MODEL
OPENAI_WEB_SEARCH=true
```

Choose a model/deployment that supports the Responses API, structured output and web search. `OPENAI_WEB_SEARCH=false` disables external searches. Live research depends on provider availability, supported features and account credits.

The UI displays observable provider activity. It does not invent searches, websites, findings or private reasoning. If a provider does not expose a query, the interface says so. Failed or cancelled research stops the running animations and preserves the recorded activity.

Never put credentials in frontend code, commit `.env`, or include the local data directory in a source archive.

## How calculations work

- Default population: **1,000 agents**, configurable up to **10,000** within the computation budget.
- Default comparisons: **30 independent repetitions** per scenario.
- Supported contact structures: random, small world, scale free and fully mixed populations.
- Weekly adoption uses synchronous updates, seeded randomness and irreversible adoption states.
- Independent discovery and peer influence determine adoption probabilities.
- Reviewed historical records can calibrate the weekly aggregate growth inputs.
- Saved runs preserve inputs, seeds, results and the research context. Input revisions prevent stale automatic results. The person viewer consumes genuine worker states and distinguishes live calculation from recorded playback.
- Comparisons include conservative/baseline/optimistic inputs and promotional interventions.

The engine is written in TypeScript. It does **not** execute a NetLogo `.nlogo` model. See [methodology](docs/METHODOLOGY.md) for equations, calibration, network construction, benchmarks and interpretation limits.

## Verification

```sh
npm test
npm run build
```

With the app running at `http://127.0.0.1:4310` and Microsoft Edge installed:

```sh
npm run test:e2e -- e2e/research-motion.spec.ts e2e/auth-panel.spec.ts e2e/branding.spec.ts e2e/journeys.spec.ts
```

Additional scientific and credential checks:

```sh
npm run benchmark
node --import tsx scripts/check-client-secrets.ts
```

The 2 December 2026 correction passed **60 backend/scientific tests**, **14 distinct browser cases** and the production build. The browser evidence includes the complete initial run and successful targeted reruns described in the correction notes. Coverage includes account isolation, origin checks, document parsing, immutable result context, job ownership/idempotency, numerical reproducibility, complete agent-state reconciliation, authentication UI, research activity, cancellation/failure and responsive layouts.

Browser animation tests use controlled event fixtures. They verify presentation and state transitions without paid AI calls. Saved-population checks compute genuine simulations using explicitly fictional test businesses. Passing these checks does not establish empirical forecast accuracy.

See [end-to-end correction and verification](docs/END-TO-END-CORRECTION.md), [UI restoration evidence](docs/UI-MOTION-RESTORATION.md) and [local launch notes](docs/LOCAL-LAUNCH.md).

## Project structure

```text
src/components/    Business workflow, research activity, charts and person viewer
src/core/          Scientific types, calibration, networks and simulation
src/*-worker.ts    Browser workers for population preparation
server/           Express API, provider integration, job events, parsers and reports
tests/            Backend and scientific checks
e2e/              Playwright browser checks
scripts/          Benchmarks, sample report tools and verification utilities
samples/          Explicitly synthetic example documents
public/           Brand assets and local fonts
docs/             Methodology, operation notes and validation evidence
```

`data/`, `.env`, `dist/`, `node_modules/`, `output/`, logs and browser traces are ignored. The historical Diffra names in internal storage/session identifiers and the managed launcher are retained for compatibility with existing local records.

## Hosting and current limits

This release runs on a **single Node.js instance with persistent writable storage**. The frontend and API share one origin. A static-only frontend deployment cannot host its API, SQLite database or worker jobs.

An independently provisioned HTTPS host needs `HOST=0.0.0.0`, the correct public `APP_ORIGIN`, secure cookies, a persistent `DATA_DIR`, backups and operational monitoring. Public multi-instance hosting requires a reviewed database/session/job architecture. This repository push does not deploy a public service.

Interpret results carefully:

- Research-based growth rates, market sizes and campaign effects remain assumptions until measured.
- Outcome bands describe stochastic variation under the chosen inputs, rather than validated real-market confidence.
- Threshold timing excludes runs that did not reach the threshold; reached denominators remain visible.
- The model does not include churn, price elasticity, campaign costs or profitability.
- PDF extraction requires a readable text layer; image OCR is not implemented. Complex tables may require manual review.
- XLSX formulas are not executed. Extracted text, observations and source hashes are stored; original uploaded binaries are not retained.
- Email verification, password recovery, MFA, billing and cloud account provisioning are not implemented.

Prepared examples in [samples](samples/README.md) support scientific inspection and development. They are labelled synthetic and are excluded from the normal business launch experience.
