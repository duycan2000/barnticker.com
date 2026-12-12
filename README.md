# barnticker.com

US livestock and hay market data site (BarnTicker). All numbers on the pages are **sample data** for now.

## Layout
- `public/` – what gets deployed: homepage (`index.html`), page templates (`templates/`), logo + favicon (`logo/`).
- `design/templates-src/` – Python sources that generate `public/templates/` (not deployed).
- `src/index.js` – Worker script: cron that pulls USDA AMS (MyMarketNews) data into D1 `barnticker`. Key comes only from the `AMS_API_KEY` secret. Page views never reach it.
- `wrangler.jsonc` – Cloudflare Worker config (static assets served first).

## Deploy (Cloudflare only, no GitHub Actions)
Cloudflare Workers Builds is connected to this repo. Every push to `main` builds and deploys on Cloudflare:
- Build command: none
- Deploy command: `npx wrangler deploy`

Static assets are served without invoking Worker code, so page views use no Worker requests/CPU on the shared Paid plan.
Search engines are blocked (`robots.txt` + `X-Robots-Tag: noindex`) until launch. Custom domain barnticker.com is added after purchase.

Planned later: a Worker cron to pull USDA AMS (MyMarketNews) data.
