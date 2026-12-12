// BarnTicker Worker.
// Pages are served from ./public as static assets *before* this code runs,
// so normal page views never invoke the Worker (no CPU/requests used).
// This script exists so the Worker can hold the AMS_API_KEY secret and,
// later, a cron trigger that pulls USDA AMS (MyMarketNews) data.
export default {
  async fetch() {
    return new Response("Not found", { status: 404 });
  },

  // Placeholder: no cron trigger is configured yet in wrangler.jsonc,
  // so this never runs until one is added.
  async scheduled(_event, _env, _ctx) {},
};
