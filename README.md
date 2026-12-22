# barnticker.com

BarnTicker: US livestock auction, cattle and hay price pages built from **USDA AMS Market News** (MyMarketNews API) reports. Not launched yet: every page is `noindex` until the owner says launch.

Full project notes: [`docs/HANDOVER.md`](docs/HANDOVER.md).

## How it works
- One Cloudflare Worker (`barnticker`, `src/index.js`) and one D1 database (`barnticker`).
- A cron (`wrangler.jsonc`, 5 runs a day) refreshes the AMS report catalog, fetches reports that are due (max 12 per run) into D1, and pre-renders dirty pages into the `pages` table.
- A page view is one `SELECT html FROM pages WHERE path = ?`, cached at the edge for 30 minutes.
- Static files in `public/` (CSS, JS, images, logo, `robots.txt`, `404.html`, `_headers`) are served without running the Worker.
- `/sitemap.xml` (all pages) and `/image-sitemap.xml` are rebuilt from D1 on every run that renders a page.

## Layout
- `src/pages.js` – page serving, render loop, data page renderers (sale barns, state cattle, state hay, hay auctions), hubs.
- `src/content.js`, `src/content/*.json` – guides, blog lists and trust pages; live numbers use `{{tokens}}`.
- `src/place.js`, `src/content/places/*.json` – sourced prose merged into data pages.
- `src/content/keywords.json` – focus keyword per path.
- `src/images.js`, `src/images-data.js` – 3 licensed photos per page, image sitemap. Credits in `docs/IMAGE-CREDITS.md`.
- `scripts/rankmath_check.py` – Rank Math style score for one page; `scripts/content-preview.mjs` – render content specs locally.
- `docs/agent-team/` – writer, reviewer and re-checker briefs.
- `design/` – original HTML templates and their Python sources (not deployed).

## Add a data page
1. Find the AMS `slug_id` in the `catalog` table.
2. Insert a row into `sources` (`kind` = `barn`, `state_cattle`, `state_hay` or `hay_auction`). One page can have several sources.
3. Add the focus keyword to `src/content/keywords.json` and sourced prose to `src/content/places/`.
4. Push to `main`. The next cron run fetches the report and builds the page.

## Deploy (Cloudflare only, no GitHub Actions)
Cloudflare Workers Builds deploys every push to `main` (build command: none, deploy command: `npx wrangler deploy`).

Secret: `AMS_API_KEY` (Worker secret). Never print or commit it.
