# Kervalent 1.0.0-pre.1

**Release decision on December 26, 2026 — playable prerelease. The 1.0.0 gate remains open.**

The build runs directly in a WebGL 2 browser. Open Kervalent.html, drag Solmere toward Cairn, then choose Bind. The game, rendering engine, instruments and two locally bundled typefaces fit in a single HTML file. For a full web deployment, serve the static site directory. No external account, API, server simulation or downloaded assets are required for the standalone game.

## What is included

- A 3D archipelago with five direct actions, twelve Journey objectives, Survival, Sandbox and a UTC Daily World.
- A coupled economy with sixteen goods, twelve industry categories, physical stock ledgers, finite service, travel, cohorts, investment and migration.
- A seven-pair forecast, history reconstruction, independent branches, local saves, seed and replay exchange, and six scientific views.
- A 34-second gameplay recording with original browser audio, stills, an animated preview, a static site, source code and Git recovery checkpoints.

## Results from this build

| Check | Observed result |
| --- | --- |
| Clean project setup | npm ci in a separate directory, strict TypeScript checks, formatting, numerical verification, build and offline crossing passed. The final renderer also passed a clean-tree rebuild. |
| Seeded simulations | 1,000 runs, 33,690 weeks, five 1,250-week runs. Largest sampled inventory residual 1.53 × 10⁻⁹ units or less. The tested population identities held. |
| Journey reachability | A legal action trace reached every objective. Chromium independently imported and reconstructed all twelve winning histories. The first crossing also passed with pointer dragging and the Bind button, reaching victory in week four. |
| Small optimization problems | 120 comparisons with enumeration and an additional shared-lane reference case. For the latter, the optimum was 9 and the descending-gain alternative gave 7. |
| Weather and network references | The fixed-grid diffusion error fell from 2.73 × 10⁻⁴ to 8.41 × 10⁻⁶ under five step halvings. The unit three-node path reproduced eigenvalues 0, 1, 3 and adjacent resistances 1. |
| Stress load | 48 islands, 120 wards, 390 booked orders split into 2,340 mass-preserving waybills. This tests simultaneous service and accounting. It does not represent 2,340 independently matched orders. |
| Numerical timing | One 64-step stress sample averaged 11.81 ms with a 15.30 ms 95th percentile. The clean repeat averaged 15.08 ms with a 21.38 ms 95th percentile. First seven-pair forecast in the main numerical run took 84.91 ms. |
| Memory | A five-minute, 48-island hardware Chrome run held the sampled JavaScript heap at 45.2 MiB across thirty ten-second windows. This checks one browser heap; it is not peak process or GPU memory and does not cover every world. |
| Browser interactions | 94 recorded desktop click actions and 20 named screen captures, plus touch-oriented layouts. Manual saves, autosave recovery, export, invalid and valid import, undo, branches, forecast worker, layers and settings were exercised. The test does not certify every possible sequence. |
| Browser timing | Chromium with SwiftShader at 1120 × 700. The offline load event was 284 ms and first contentful paint 576 ms. The startup sample averaged 81.15 ms between animation callbacks. Click to the next animation callback had a median of 12.2 ms and 95th percentile of 101.3 ms. This is a scheduling proxy, not field INP or display latency. |
| Large-scene callback cadence | A 48-island, 120-town sandbox held 60 average `requestAnimationFrame` callbacks per second and 599–600 callbacks per ten-second window for five minutes in hardware-accelerated Chrome. Callback p95 was 17.2–17.5 ms. This is not display-presented frame timing and does not certify other devices or every player action. |
| Browser support | Chrome 159, Firefox 162 and WebKit 27 rendered the game and accepted an anchor action with no console or page errors. Chrome also recovered from deliberate WebGL context loss. Physical tablets remain untested. |
| Sound and film | Muted analyzer peak 0, unmuted sample 0.0080. Final H.264 video and AAC audio each last 34.000 seconds. Decoded audio peak −6.9 dBFS. A device listening session was unavailable. |
| Website | A local subdirectory fixture passed checks for 13 primary pages, 25 linked resources, metadata, a generated sitemap, mobile widths, hosted gameplay and HTTP 404 behavior. The live GitHub Pages homepage, guide, sitemap and robots.txt returned HTTP 200. |

The numerical and SwiftShader results are from a Linux cloud environment with nine visible CPU threads and Node 24.24.0. The separate hardware result is from a five-minute Windows Chrome run. Neither single environment describes all consumer devices, a physical tablet or the public internet.

## Mobile Lighthouse 13.9.1

| Static page | Performance | Accessibility | Best practices | SEO | LCP | CLS |
| --- | --- | --- | --- | --- | --- | --- |
| Home | 100 | 100 | 100 | 100 | 1.88 s | 0.0003 |
| Guide | 100 | 100 | 100 | 100 | 0.90 s | 0.0105 |
| Mathematics | 100 | 100 | 100 | 100 | 1.20 s | 0.0345 |

These are individual mobile lab runs on a local HTTP server. The first homepage test measured 3.46 seconds for LCP. Responsive WebP encodings reduced transfer size before the repeat. The production Pages build supplies its public origin for canonical URLs and the sitemap. The live homepage, guide, sitemap and robots.txt were checked on December 26, 2026. No search service was contacted for submission. The audit does not measure real-user Web Vitals, ranking, indexing or the frame rate of the 3D game.

## Why final approval is withheld

1. This work was performed by Codex based on GPT-6 and does not satisfy the Astra-only model requirement. A qualifying Astra-only review is still required.
2. The 48-island hardware run passed callback-cadence and five-minute heap thresholds on one Windows host. It recorded 60 callbacks per second and 17.2–17.5 ms callback p95, not display-presented frame timing. Broad hardware and physical tablet performance remain unverified. Firefox, WebKit and Chrome interaction checks pass; a human listening session remains open.
3. Automated witnesses show reachability. They cannot establish sustained enjoyment, long-horizon strategy balance, perceptual quality or exhaustive feature coverage. Additional device and human evaluation would be needed to make those claims.
4. The simulation uses documented approximations. Weather is a transported scalar, mechanics are planar, small markets optimize one route per bid, and larger markets use a greedy fallback. No full-system convergence theorem, global welfare guarantee, physical calibration or exhaustive mesh proof is offered.
5. A limited exact-name public search surfaced no material conflict. It did not establish trademark clearance or prove historical originality. The GitHub Pages deployment is live and its workflow passed; neither result establishes trademark clearance or search ranking.

## Where to resume

In the source tree, docs/EVIDENCE.md maps the brief to checks and gaps. docs/numerics.json includes the winning routes, reference values and timing sample. docs/browser.json, docs/campaign.json, docs/ports.json, docs/site.json and docs/lighthouse.json hold the corresponding observations. The development guide describes each module, and the publishing guide explains deployment variables. The repository package includes a standard source tree and a Git bundle of annotated checkpoints. The distribution is deliberately versioned as a prerelease throughout.
