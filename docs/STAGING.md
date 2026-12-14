# Cloudflare Workers staging only

Create a separate Worker named tymfelt-staging. Connect the existing Worker to GitHub in Settings > Builds, selecting staging as the deployment branch. Keep main and the live app unchanged. Build command: npm run check && npm run export:local. Deploy command: npx wrangler deploy. Set NODE_VERSION=24, TZ=America/Los_Angeles. Disable other branch previews initially. Use a dedicated build token or Cloudflare-managed token, never commit credentials. Root directory: /. Wrangler serves the Expo dist directory with SPA fallback. Do not attach production domains. Native iOS configuration unchanged.

Verify build result, commit, actual URL, mobile layout, core interactions and persistence before reporting readiness.
