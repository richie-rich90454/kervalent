# Requirement-to-evidence matrix

The candidate is 1.0.0-pre.1. A pass records the scope of a check. Partial means useful implementation exists and the full acceptance claim remains open. Open means the prerequisite for that claim is missing. The status of 1.0.0 is incomplete.

| Brief | Evidence and location | Assessment |
| --- | --- | --- |
| 0 — model restriction | This work used Codex based on GPT-6 and two delegated review agents running in the same workflow. | Open. The Astra-only requirement is not met. |
| 1–5 — identity, core loop and agency | Kervalent name and tagline in README, website and menu. tests/slice.mjs performs the crossing offline. The film includes a branch and a paired intervention. docs/PROVENANCE.md records a preliminary naming search. | Playable. Enjoyment, uniqueness and long-term balance remain subjective. |
| 6–8 — mathematics | docs/MATHEMATICS.md describes algorithms, corrections and limits. tests/verify.ts and docs/numerics.json contain measured reference cases. The subtable below separates the models. | Partial. Selected methods have evidence. No exhaustive scientific validation. |
| 9–10 — 3D world | src/terrain.ts, src/view.ts, gameplay stills and video. An orthographic Three.js camera, local geometry, shore shader, functional harbor orientation, active cargo, weather and project-driven construction are present. | Observed in Chromium and WebKit. No guarantee of mesh clearance for all seeds or devices. |
| 11 — audio | src/sound.ts, automated analyzer samples in docs/browser.json and the captured AAC track in media. On the Windows hardware host, Chrome, Firefox and WebKit interaction checks report no runtime or console errors. | Signal and mute verified. Human listening and device-specific mixing remain open. |
| 12 — controls | Pointer drag and bridge in tests/slice.mjs. Keyboard forecast and rotation, anchoring, severing, touch taps, camera tools, contrast and reduced motion in tests/browser.mjs. Chrome, Firefox and WebKit each accepted an anchor action on the Windows hardware host. | Representative checks passed. GitHub's Linux Firefox runner has no WebGL adapter and is checked for the fallback message and only the expected WebGL initialization error. Physical tablets and exhaustive assistive technology coverage remain open. |
| 13 — four modes | Mode navigation in browser.json. Twelve engine witnesses in numerics.json. tests/campaign.mjs feeds those histories through the actual import interface. | All modes launch. The campaign is reachable. The tests do not establish indefinite Survival balance or all future Daily seeds. |
| 14 — history | src/history.ts, snapshots, independent forecast clones, exact replay comparison in tests/verify.ts. Branch, scrub, undo, export, import and delete in tests/browser.mjs. | Pass for sampled histories in matching runtimes. Parent links are recorded as weeks, with parent checkpoints stored separately. |
| 15–17 — content and UI | Eight region types, sixteen stores, twelve industry recipes in world and economy modules. Tests capture the menu, all modes, forecast, storage, results and six Observatory tabs. | Implemented. No assertion of aesthetic perfection or exhaustive UI coverage. |
| 18–19 — architecture and performance | Strict TypeScript, fixed steps, bundled worker, adaptive graphics, numerical throughput, context recovery and a five-minute hardware-backed callback/heap check in docs/hardware.json. | Callback cadence and heap thresholds passed on one host. Display-presented frame timing and performance on other devices remain unverified. |
| 20 — persistence and sharing | Local storage, manual checkpoints, seed and world JSON, ordered action replay, bounds checks, malformed import tests and forecast isolation. | Verified examples. Extremely long saves have size and replay limits. Local-file storage depends on browser policy. |
| 21–24 — site and discovery | 13 crawlable primary paths, separate 404, directory deployment fixture, local mobile Lighthouse samples, sitemap and metadata generation. See site.json, lighthouse.json and PUBLISHING.md. | Local checks passed. The live GitHub Pages homepage, guide, sitemap and robots.txt returned HTTP 200. No public field data, indexing or rankings. |
| 25 — licensing and naming | LICENSE, THIRD-PARTY-NOTICES.md, PROVENANCE.md, dependencies.json and package-lock.json. | Sources and declared terms recorded. No legal clearance claim. |
| 26–27 — distribution | Offline HTML, compressed assets, code, Git checkpoints, review and deployment workflows, templates, contribution and reporting guides. | Local build and offline player verified. CI and Pages workflows passed on GitHub for commit `6eb9caf`; the project site is deployed. |
| 28–30 — verification and refinement | 1,000 seeded tests, Chrome/Firefox/WebKit interaction checks, a five-minute hardware-backed callback/heap check, separate reference examples, auditable measurements, repeated builds, media captures and layout checks. | Local automated checks pass. The current commit's hosted workflows must pass before release. Exhaustive parameter sweeps, physical tablets, formal error bounds for every subsystem and independent human reviews remain open. |
| 31–34 — completion and handoff | Annotated tags, complete source tree, gameplay archives, tagged history bundle, documentation and readiness report. | Prerelease only. No final release tag. |

## Mathematical systems

| Section | Implemented operator | Evidence and boundary |
| --- | --- | --- |
| 7.1 | Yaw, mass, inertia, damping, contact and tension projection | Two-body momentum check, minimum gap and anchor tests. Planar state embedded in 3D. |
| 7.2 | Positive coastline radii, triangulated rings, hierarchical detail | Analytic radial lower bound and visual review. No exhaustive geometry proof. |
| 7.3 | Periodic finite-volume weather transport | Constant-state, mass and sine eigenmode checks. Prescribed velocity field. |
| 7.4 | Temperature, rain, wetness, canopy and pollution feedback | Climate view, bounded seeded trajectories and productive yield coefficients. Fictional, uncalibrated dynamics. |
| 7.5 | Bond, trade, cargo and dependency graphs | Three-node spectrum, resistance and cut reference. Graph statistics tested in the Observatory. |
| 7.6 | Weighted routes, certified small packing program and larger-market fallback | Dijkstra triangle, exact small examples and edge capacity checks. Large markets use a heuristic. |
| 7.7 | Labor, capital, recipes, consumption and prices | Nonnegativity, positive prices, source and sink accounting. Funds and freight use an open ledger. |
| 7.8 | Integer cohorts, mortality and neighbor choice | Population identity and nonnegative age bands across the corpus. |
| 7.9 | Five-week margin extrapolation and utility comparison | Port and build chronicle. The planner evaluates bounded local alternatives. |
| 7.10 | Exponential payoff weighting with exploration | Simplex invariant and policy sum tests. No equilibrium guarantee. |
| 7.11 | FIFO loading with partial work and booked travel times | Outstanding manifests, exact inbound reconstruction and disaggregated service workload. |
| 7.12 | Neighbor contagion, harbor impairment and repair | Lagged risk formula, damage readout, weather sensitivities. Only a frozen-map stability bound. |
| 7.13 | Seeded mean reversion and stochastic fronts | Exact matching replay checks within one runtime. No claim of cross-browser bit identity. |
| 7.14 | Seven paired twelve-week forecasts | Equality on repetition, live-state isolation, worker and inline browser interactions. Ranges are sampled extrema. |
| 7.15 | Multirate weekly split | 33,690 seeded steps, independent route traces and long runs. Exact ordering in sim.ts. |
| 7.16 | State trajectories, flows, climate, Laplacian, solver and market residuals | Six tabs exercised and captured. No certification of stability for the complete stochastic economy. |
