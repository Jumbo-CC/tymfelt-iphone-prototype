# Cloudflare staging (review only)

This branch targets a standalone root-hosted Pages site, separate from any public release. The previous GitHub Pages subpath setting is intentionally removed here; native iOS bundle identity is unchanged.

Cloudflare Pages new project: tymfelt-staging (subject to name availability).
Repository: Jumbo-CC/tymfelt-iphone-prototype.
Cloudflare production branch for this **staging-only project**: staging (not the app's production environment).
Framework preset: None. Root: repository root. Node version: 24 (NODE_VERSION=24).
Build command: npm run check && npm run export:local
Output directory: dist.
Use TZ=America/Los_Angeles for consistent timer tests if desired.
Do not attach existing production custom domains. Disable other branch builds unless explicitly wanted.

Verify the deployed commit, actual root URL, timer, star illumination, pause/resume, persistence and mobile layout before reporting readiness. This configuration does not create a Cloudflare project. No hosting credentials belong in the repository.
