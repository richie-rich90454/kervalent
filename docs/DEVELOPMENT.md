# Building Kervalent

Use Node.js 24 and npm. Start from the repository root. All runtime assets are bundled locally. Development tools may need internet access during the initial install.

```sh
npm ci
npm audit --audit-level=low
npm run provenance
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:slice
npm run browser
npm run test:campaign
npm run audit-site
npm run build
npm run dev
```

Open the address printed by the local server. The default port is 4173. The build is static. An offline copy of the game opens by double-clicking the standalone HTML file. Development mode rebuilds on startup. Restart after editing.

Playwright downloads Chromium for browser checks. If that download is unavailable but Chrome is already installed, set `KERVALENT_CHROME_PATH` to the Chrome executable before running the browser scripts. CI always uses the Playwright-managed Chromium build.

## Find the right module

| Path | Responsibility |
| --- | --- |
| src/world.ts | State, names, definitions, initial conditions and seeded streams |
| src/ocean.ts | Field transport, ecology, contact projection, actions and topology |
| src/economy.ts | Production, household needs, routing, service, manifests and migration |
| src/dispatch.ts | Small-market packing tableau and dual diagnostics |
| src/sim.ts | Tick order, objectives, forecasts, graphs and diagnostics |
| src/outlook.ts | Large-world forecasts in a bundled worker |
| src/history.ts | Replay grammar, storage and reconstruction |
| src/terrain.ts and src/view.ts | Colored meshes, camera, animated transport, water and layers |
| src/sound.ts | Original Web Audio instruments, weather and mixing |
| src/ui.ts, src/base.css and src/main.ts | Controls, accessibility, dialogs and orchestration |
| src/analysis.ts | Observatory and port detail tables |
| tools | Browser build, static publication files and capture scripts |

A simulation step has no DOM or graphics dependencies. The frame accumulator takes fixed weeks at a nominal 1.8 seconds on 1×. Long frame contributions are bounded, so a slow device may advance less game time per real second. Visibility changes do not generate unobserved weeks. Rendering interpolates poses between model states. The large-world forecast worker receives a structured clone. Its source is bundled into the offline file, with inline execution available for small worlds.

## Develop a scenario

Start with an existing configuration and choose the initial island count, forcing, explanatory text and required streak. Edit the matching objective in the simulation module. Keep it a predicate of real state and give it a concise progress string. The seventh journey seeds a connection to break. Layout generation lives beside the initializer. Preserve nonintersection, ward counts and reproducible seeds.

Add a legal action trace in the scenario tests. Commands must pass the same geography checks as a player action. Assert completion and deterministic save reconstruction. Any changes to replay semantics require a format or version change, a decision on old imports and updated documentation. Scenario packs can also be shared as Sandbox seed exports without changing code.

## What is measured

The numerical suite exercises seeded worlds, capped dispatch, contact resolution, a discrete diffusion mode, ledger residuals and replay. Its output goes to tmp/numerics.json. The browser suite opens the offline file, navigates game modes, validates controls and audio, and writes interaction measurements. These suites have different coverage. A successful build says little about scenario pacing or how a storm sounds. The port check requires an anchor action and no browser errors in every engine with WebGL. GitHub's Firefox runner has no WebGL adapter, so CI instead requires Firefox's compatibility message and only the expected WebGL initialization error; native Firefox gameplay is checked on a hardware host.

On a machine with hardware-accelerated Chrome, run `npm run build`, then `npm run benchmark:hardware`. Set `KERVALENT_CHROME_PATH` to the installed Chrome executable when Playwright cannot find it automatically. The five-minute benchmark imports a 48-island sandbox, measures 30 ten-second `requestAnimationFrame` callback windows, checks for a live WebGL 2 context backed by a named non-software renderer, checks browser errors and JS heap growth, and writes `tmp/hardware-benchmark.json`. It requires at least 59.9 average callbacks per second, at least 590 callbacks per window, callback p95 at or below 18 ms and no more than 10 MiB of heap growth. Callback cadence is not display-presented frame timing. It does not run in hosted CI because virtual and software renderers cannot establish device GPU performance.

## Static hosting

The distribution root contains the site, the game under play, a standalone download, media and a source archive. With no origin configured, links are relative and absolute search metadata is omitted. Supply SITE_ORIGIN with the actual HTTPS origin and BASE_PATH with a slash-delimited deployment path, or use SITE_URL for the full public base URL. Run the build again. The GitHub Pages workflow obtains the base URL from the Pages configuration action and publishes successful builds of `main`. Choose GitHub Actions as the publishing source in Pages settings. Deployment is never needed for local play.

## Recover the repository history

The separate repository ZIP contains a Kervalent source directory and a Git bundle of all branches and annotated checkpoint tags. To recover the original commit graph, extract both and run the following from their parent directory.

```sh
git clone Kervalent-history.bundle Kervalent-restored
git -C Kervalent-restored tag -n
```

The source directory is independently buildable. The smaller source download inside the site contains that same working tree without the history bundle.
