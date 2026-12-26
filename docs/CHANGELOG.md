# Changes in 1.0.0-pre.1

This is a playable prerelease. The final 1.0.0 gate remains open.

## Dispatch and performance

Added a fractional packing solver with numerical primal and dual checks for small markets, a weather field overlay, projected drag contacts and instanced transport rendering. The campaign import check now reconstructs all twelve recorded winning histories.

## First playable crossing

Introduced procedural islands, rotating ports, bounded currents and physical cargo ledgers. The first journey now checks grain actually landed and the presence of a span. Port loading carries unfinished service into the next week. Excess wool no longer halts grain production.

## Persistent worlds

Added the twelve Journey scenarios, Survival, Sandbox and the UTC challenge. Added seed exchange, versioned action replays, local recovery, independent branches, forecasts and the Observatory.

## Presentation and testing

Added a second pass over regional terrain, farm furrows, quarry yards and reef palms. Bridge movements use a cart model. Large forecasts can run in a worker. Browser tests check for duplicate control identifiers after clicks, an issue found while exercising the sound and label settings.

## Release verification

Added a repeatable five-minute hardware benchmark for a 48-island sandbox. It checks WebGL 2 renderer identity, animation callback cadence, callback p95, browser errors and heap growth. Chrome, Firefox and WebKit now run as fail-fast port checks in both CI workflows. Web Audio starts only when the browser exposes a supported audio context.
