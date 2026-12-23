# Architecture

One engine, many outputs. Each app is a self-contained static web app in `apps/<slug>/`.

| Output | Produced by |
|---|---|
| Browser | the folder itself |
| Offline PWA | `sw.js` + `manifest.webmanifest` |
| Portable zip | the folder, zipped by `scripts/release-apps.mjs` and attached to a GitHub Release (tag `<slug>-v<version>`, with SHA-256) |
| Windows / macOS / Linux installers | one shared Tauri shell wrapping the folder, built in GitHub Actions (planned) |
| Source, old versions | GitHub releases, one tag per app version |

Out of scope: iOS and Android builds.

## Gates (`npm run check`)
1. `sync-ui`: shared design copies are current.
2. `validate`: required files exist and `app.json` matches `schema/app.schema.json`.
3. `privacy`: no remote scripts/calls, `eval`, or trackers.
4. `test`: framework tests and each app's `app.test.mjs`.

Planned gates: Playwright smoke test (loads, works offline), axe accessibility, size budget, dependency audit.

## Layout
- `apps/` the applications
- `packages/ui` shared design, `packages/template` app scaffold
- `schema/` manifest schema, `scripts/` tooling, `tests/` framework tests
- `site/` the directory website (`npm run build` → `dist/`, deployed to open.solversboard.com)
