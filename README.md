# TYMFELT — browser prototype

December 10, 2026. A separate continuation of the complete December 7 local Expo prototype. The original local application and `Jumbo-CC/tymfelt-iphone-prototype` remain unchanged. GitHub was inspected and still lacks `src/`, assets, tests and docs; this project reuses the complete local source instead.

The user approved a public GitHub Pages preview on December 10, 2026 and chose the existing `Jumbo-CC/tymfelt-iphone-prototype` repository. The `gh-pages` branch contains compiled web assets, without source maps or personal activity records. Editable source and product documentation live on `preview/dec-10-product-update`; the original `main` branch is unchanged. Repository visibility is controlled by the user; making it public also exposes source branches and history.

Preview address after Pages deployment: https://jumbo-cc.github.io/tymfelt-iphone-prototype/

Tracking data stays in that browser's local storage, independent on every device and browser. No activity data or secrets are included in the build.

## Run and check

Use the lockfile and Node 24-compatible runtime. Run `npm ci`, `npm run check`, then `npm run export:local`. Serve `dist/` with a static server. The Expo baseUrl is `/tymfelt-iphone-prototype` for GitHub Pages. Publish `dist/` plus `.nojekyll` to the `gh-pages` branch.

## Implemented

- One-tap recent/frequent/all activity picker; only one active timer; timestamp-based pause/resume, reload recovery, stop-and-save before optional reflection.
- In-app 25-minute check-in with continue, pause and stop. Optional independent Satisfaction, Energy and Engagement ratings from 1–5; unselected values stay null.
- Categories and colors from the consolidated reference, including optional Spirituality; activity creation, rename, archive/restore and merge retain historical time and ratings.
- Searchable history, editable manual timestamps, notes, deletion confirmation, CSV export, serialized storage writes and explicit write/read failures.
- Day/Week/Month Life shape, Life experience and category-time radar; daily and weekly Life rhythm plus a provisional monthly daily-row view.
- Local Inter fonts, original Figma timer/nav/search artwork, charcoal surfaces and orange controls. Smiling clock mark follows the reconstruction supplied in the preceding chat; final brand asset remains open.

Read [PRODUCT.md](docs/PRODUCT.md) for consolidated decisions, [DECISIONS.md](docs/DECISIONS.md) for temporary assumptions, and [TESTING.md](docs/TESTING.md) for actual verification and limitations.

The new storage key is `tymfelt.preview.v2`. This does not migrate or overwrite `tymfelt.prototype.v1`. Export CSV before clearing browser storage. CSV is a records export, not a full app backup/restore. Use one open editing tab per browser; cross-tab synchronization is not implemented.
