# Contributing to SolversBoard Open

## Principles every app must follow
- Works without registration, ads, limits or subscriptions.
- Private by default: processing happens on the user's device; no analytics, no tracking, no remote scripts.
- Plain HTML/CSS/JS, no build step, no runtime dependencies (vendored libraries must be justified in the app README).
- Uses the shared design (`open.css`) and works offline as a PWA.
- Understandable by a non-technical person, with keyboard access and readable contrast.

## Add an app
```
npm run new-app -- my-app-slug "My App" "One line saying what it does"
```
Then edit `apps/my-app-slug/` (`app.json` first), keep logic in testable exports in `app.js`, write tests in `app.test.mjs`, and run `npm run check`. Open a pull request; CI runs the same checks.

## Status levels
`planned` → `alpha` → `beta` → `stable`. An app is `stable` only when it is functional, independently useful, tested, documented and works offline.

## Shared design
Edit `packages/ui/open.css` only, then `npm run sync-ui`. CI fails if app copies are out of date.
