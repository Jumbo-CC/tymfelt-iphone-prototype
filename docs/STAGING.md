# Cloudflare Workers staging only

Create a separate Worker named tymfelt-staging. Connect the existing Worker to GitHub in Settings > Builds, selecting staging as the deployment branch. Keep main and the live app unchanged. Build command: npm run check && npm run export:local. Deploy command: npx wrangler deploy. Set NODE_VERSION=24, TZ=America/Los_Angeles. Disable other branch previews initially. Use a dedicated build token or Cloudflare-managed token, never commit credentials. Root directory: /. Wrangler serves the Expo dist directory with SPA fallback. Do not attach production domains. Native iOS configuration unchanged.

Verify build result, commit, actual URL, mobile layout, core interactions and persistence before reporting readiness.

## First connected deployment
2026-12-14: GitHub CI run 49424315324 passed for d45aeb71. The staging Worker was connected after that build; a documentation-only push triggers the first connected Cloudflare build. Dashboard deployment and browser checks are still required.

2026-12-14: Cloudflare disconnected-account warning cleared after repository authorization. Trigger a new staging build; deployment and interactive QA remain unverified.
