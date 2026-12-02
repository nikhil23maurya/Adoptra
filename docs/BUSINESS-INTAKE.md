# Business context, website intake and decision dashboard

The business setup collects the offering, industry, customer group, geography, business model, product use case, customer problem, differentiation, known alternatives and discovery channels. A meaningful product description is required. Existing launch, audience, target, budget, pricing and campaign-evidence controls remain available in the second step.

Entering a website and pressing Enter or Fetch business details starts an owned AI intake job. A dedicated website-reading scene shows a browser scan, extraction fields, genuine page counts and actual processing stages. This scene is separate from the market-research intelligence visual and customer simulation. Motion stops on completion, cancellation, failure and document hiding, and respects reduced-motion preferences. Completion collapses the workspace so the business fields remain prominent. Every suggestion has a supporting source quote. Manually edited values remain intact, and unsupported fields need manual input.

The crawler reads up to eight relevant public HTML pages from the supplied domain. It honours robots rules, including redirect destinations, pins validated public DNS addresses for HTTPS requests, rejects private/reserved addresses and cross-domain redirects, and bounds page size, decompression, page text and time. It does not run JavaScript, authenticate to websites, send cookies or read arbitrary files. Blocked, oversized or sparse websites have a manual fallback. This is bounded business research, not a promise to read every page or independently verify website claims.

The AI returns one nullable suggestion per qualitative field in a strict object schema. Unsupported field names, financial-field injection and excessive values are rejected. Suggestions without a matching captured quote are omitted and disclosed. Budgets, prices, conversion, customer counts, reachable audience, capacity and launch status are never autofilled.

`POST /api/website-intake` uses existing authentication, CSRF, account ownership, idempotency, audit, SSE, cancellation and AI request limits. Two website jobs may run concurrently, with one active job per account. A completed intake can be attached to a project only by its owner and only for the same domain. Evidence is stored in existing JSON payloads; there is no migration. The project list omits the captured page text. Full business details and captured website evidence are passed to market research and included in immutable simulation context. Website-only evidence remains distinguishable from external market search.

The six objectives affect the executive answer, action priorities and initial dashboard view. They do not change the seeded growth equations or manufacture financial results. Customer-target decisions use the existing attainment and paying-conversion rules; budget decisions use the existing budget service. New simulations save objective-specific actions, and older saved actions remain intact.

The dashboard adds clickable strategy bars, synchronized strategy selection and an inspector that moves through actual stored observation weeks. Charts read the saved calculation; viewing a strategy or week does not mutate history. Existing sensitivity, budget, what-if and report controls remain available. Manual Start, default 1x pacing and both explicit Next gates remain in place.

This work is restricted to the standalone Adoptra branch. Cyntrova, authentication/ownership internals, financial engines, database structure, production configuration, dependencies, main and Render are unchanged.

Validation and local artifacts are recorded in BUSINESS-INTAKE-VALIDATION.md.
