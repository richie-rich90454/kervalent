# Kervalent

[![CI](https://github.com/richie-rich90454/kervalent/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/richie-rich90454/kervalent/actions/workflows/check.yml)
[![GitHub Pages](https://github.com/richie-rich90454/kervalent/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/richie-rich90454/kervalent/actions/workflows/pages.yml)
[![CC0 1.0](https://img.shields.io/badge/license-CC0%201.0-blue.svg)](LICENSE)

**Shape geography. Alter civilization. Rewrite history.**

[Play Kervalent in your browser](https://richie-rich90454.github.io/kervalent/) · [Download the offline game](https://richie-rich90454.github.io/kervalent/download/)

A farming island is drifting out of reach of a mining port. Pull the coast closer and the merchants begin negotiating. Bind the shores and you can keep grain moving. Cut the bridge later and the ships already under contract still have somewhere to go.

![A player moves Solmere toward Cairn and opens a crossing](media/preview.webp)

Kervalent is a free browser simulation of an archipelago whose towns make their own decisions. You control geography through five actions. The people on the islands choose industries, buy supplies, build, migrate and adapt. The game runs locally without an account, server, tracking or remote assets.

**Current build — 1.0.0-pre.1.** This is a playable prerelease. The [release assessment](docs/READINESS.md) lists what remains unverified.

## Start in twenty seconds

1. Open the standalone HTML file from the downloadable distribution in a current WebGL 2 browser. The first Journey starts directly.
2. Drag Solmere toward Cairn until the route turns gold. Choose Bind. Select Cairn if the game offers two shores.
3. Watch the landing counter. To see what would happen if you cut the bridge, select Forecast and then Sever.

[Watch the gameplay film](media/Kervalent-demo.mp4) · [Learn the controls](docs/PLAYER.md) · [Read the model](docs/MATHEMATICS.md)

![A bridge connects a farming village with the iron coast](media/harbor.jpg)

## Choose a world

| Mode | The decision |
| --- | --- |
| Journey | Work through twelve handcrafted objectives. Turn two docks toward each other or maintain two separate trade networks. |
| Survival | Balance throughput against storm exposure as the sea becomes increasingly hostile. |
| Sandbox | Start with 3–48 islands and up to 120 wards. Adjust weather and drift, introduce supplies or move people into a settlement. |
| Daily World | Compare local scores on the versioned UTC challenge and export its seed for a friend. |

The clock opens a chronicle and independent branches. The disk opens saved worlds, import and export. The flask reveals the graph Laplacian, trade matrix, weather field, residuals and real timing samples.

## Build from a checkout

Use Node.js 24. The exact dependency tree is locked. The initial package and browser installation requires network access. All game assets are then local.

```sh
npm ci
npm audit --audit-level=low
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:slice
npm run browser
npm run test:campaign
npm run audit-site
npm run dev
```

Open the loopback address printed by the server. The self-contained game is generated at `dist/Kervalent.html`. Open it directly offline, or serve the whole distribution as a static website. The companion site uses directory routes. GitHub Pages publishes the checked `main` branch automatically after GitHub Pages is enabled with GitHub Actions as its source.

## For explorers

- [Engine tour](docs/ENGINE.md) and [mathematical monograph](docs/MATHEMATICS.md)
- [Developer and scenario guide](docs/DEVELOPMENT.md) and [rendering and sound](docs/RENDERING-AUDIO.md)
- [Numerical experiments](docs/numerics.json) and [verification matrix](docs/EVIDENCE.md)
- [Hosting and discoverability](docs/PUBLISHING.md) and [changelog](docs/CHANGELOG.md)
- [Contribution guide](CONTRIBUTING.md), [security](SECURITY.md) and [provenance](docs/PROVENANCE.md)
- [Community standards](CODE_OF_CONDUCT.md), [support](SUPPORT.md) and [citation](CITATION.cff)

Created and maintained by [richie-rich90454](https://github.com/richie-rich90454). Original contributions are dedicated under [CC0 1.0](LICENSE) where applicable. Third-party licenses remain in force. No affiliation with other games or publishers is implied.
