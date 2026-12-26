# Contributing

Begin with the developer guide and a local build. Keep simulation updates deterministic, keep renderer and audio state out of the numerical model, and document every change to a ledger or objective. Use a focused branch and a conventional commit such as fix, feat, test or docs followed by a concise description. The project maintainer is [richie-rich90454](https://github.com/richie-rich90454).

A contribution that changes behavior should include a reproduction on the preceding revision and a test on the changed revision. When a solver changes, compare a small case with an independent calculation and report residuals. A game-balance change should explain which decisions become more interesting. Include input and accessibility checks with interface changes.

Run the lint, numerical, build, slice, browser and site checks described in docs/DEVELOPMENT.md. Keep generated distributions and temporary test captures outside the commit. Only deliberately chosen release media and reviewed validation records belong in media and docs.

Submit only work you have the right to contribute. Original material should be available under CC0-1.0 to the extent legally applicable. Record third-party provenance and preserve applicable licenses. Never include private replay data without permission.
