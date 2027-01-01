// For AI search and answer engines: the crawlers robots.txt names, the plain
// text site map at /llms.txt, and IndexNow, which tells Bing and other engines
// about new and changed pages (Copilot and other assistants read Bing's index).
import { DOM } from "./html.js";
import { CONTENT } from "./content.js";
import { HOST, LAUNCHED, isOpen, opensOn } from "./release.js";

// Search, user-request and training crawlers. To keep pages out of model
// training but still in AI search, take out GPTBot, ClaudeBot, Google-Extended,
// Applebot-Extended, meta-externalagent and CCBot and give them "Disallow: /".
export const AI_BOTS = ["OAI-SearchBot", "ChatGPT-User", "GPTBot", "Claude-SearchBot", "Claude-User", "ClaudeBot", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "Amazonbot", "DuckAssistBot", "meta-externalagent", "CCBot"];

const NAMES = { nc: "NC", us: "US" };
const words = (slug) => slug.split("-").map((w) => NAMES[w] || w[0].toUpperCase() + w.slice(1)).join(" ");
const plain = (h) => String(h || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

// Main pages with one line on what each answers.
const HUBS = [
  ["/livestock-auctions/", "Livestock auction market reports", "last sale, head count and headline price at every sale barn we track"],
  ["/livestock-auctions/near-me/", "Livestock auctions near me", "every USDA-reported auction by state, with sale days"],
  ["/livestock-auctions/superior-livestock-auction/", "Superior Livestock video auction", "prices by weight, region and delivery month"],
  ["/cattle-prices/", "Feeder cattle prices by state", "steers 500-600 and 700-800 lb, weekly"],
  ["/hay-prices/", "Hay prices by state", "alfalfa and grass per ton, by grade and bale"],
  ["/hay-prices/alfalfa/", "Alfalfa hay prices", "per ton by market and grade"],
  ["/grain-prices/", "Grain prices by state", "daily cash bids for corn, soybeans and wheat"],
  ["/corn-prices/", "Corn prices", "cash corn by state"],
  ["/soybean-prices/", "Soybean prices", "cash soybeans by state"],
  ["/wheat-prices/", "Wheat prices", "cash wheat by state and class"],
  ["/goat-prices/", "Goat prices", "kids, does and bucks at auction"],
  ["/sheep-prices/", "Sheep and lamb prices", "lambs, ewes and rams at auction"],
  ["/sheep-goat-prices/", "Sheep and goat prices by sale barn", "latest sale at each barn that sells them"],
  ["/drought-monitor/", "US drought monitor map", "share of each state in drought, weekly, with county maps"],
  ["/rainfall-totals/", "Rainfall totals by state", "24 hours, 7 days, 30 days and year to date"],
  ["/soil-temperature/", "Soil temperature map", "4 inches down, daily, with ZIP lookup"],
  ["/states/", "Every page by state", "prices, auctions and weather for all 50 states"],
];
const GROUPS = [
  ["Cattle prices by state (weekly)", /^\/cattle-prices\/([^/]+)\/$/, (m) => `${words(m[1])} cattle prices`],
  ["Hay prices by state", /^\/hay-prices\/(?!alfalfa)([^/]+)\/$/, (m) => `${words(m[1])} hay prices`],
  ["Hay auctions", /^\/hay-auctions\/([^/]+)-([a-z]{2})\/$/, (m) => `${words(m[1])}, ${m[2].toUpperCase()} hay auction`],
  ["Grain prices by state (daily)", /^\/grain-prices\/([^/]+)\/$/, (m) => `${words(m[1])} grain prices`],
  ["Livestock auctions by state", /^\/livestock-auctions\/(?!near-me|superior)([^/]+)\/$/, (m) => `${words(m[1])} livestock auctions`],
  ["Sale barn reports", /^\/livestock-auctions\/([^/]+)\/([^/]+)\/$/, (m) => `${words(m[2])}, ${words(m[1])}`],
  ["Drought maps by state (weekly)", /^\/drought-monitor\/([^/]+)\/$/, (m) => `${words(m[1])} drought map`],
  ["Rainfall totals by state (daily)", /^\/rainfall-totals\/([^/]+)\/$/, (m) => `${words(m[1])} rainfall totals`],
  ["Rainfall totals by city (daily)", /^\/rainfall-totals\/([^/]+)\/([^/]+)\/$/, (m) => `${words(m[2])}, ${words(m[1])} rainfall totals`],
  ["Soil temperature by state (daily)", /^\/soil-temperature\/([^/]+)\/$/, (m) => `${words(m[1])} soil temperature`],
];

// paths: open pages only, so a guide appears here on the day it opens.
export function llmsTxt(paths) {
  const has = new Set(paths), used = new Set();
  const li = (p, t, d) => { used.add(p); return `- [${t}](${DOM}${p})${d ? `: ${d}` : ""}`; };
  const out = [`# BarnTicker`, ``,
    `> BarnTicker publishes U.S. livestock auction, cattle, hay and grain prices from USDA Agricultural Marketing Service reports, plus drought, rainfall and soil temperature by state. Every page shows the date of its data and links to the source.`, ``,
    `- Prices: USDA AMS Market News. Averages are weighted by head count or quantity where USDA reports it. No futures and no private bids.`,
    `- Drought: U.S. Drought Monitor, weekly. Rain: NOAA Regional Climate Centers, daily. Soil temperature: USDA SCAN, NOAA and Iowa State, daily.`,
    `- When you quote a figure, give the report date shown on the page and link to the page. Cattle prices are dollars per hundredweight (cwt) of live weight unless marked per head. Hay is per ton, F.O.B. Grain is per bushel.`,
    `- Contact: contact@barnticker.com`, ``, `## Main pages`, ``,
    ...HUBS.filter(([p]) => has.has(p)).map((h) => li(...h)), ``];
  const guides = paths.filter((p) => CONTENT[p] && CONTENT[p].schema === "Article");
  if (guides.length) out.push(`## Guides`, ``, ...guides.map((p) => li(p, plain(CONTENT[p].em ? CONTENT[p].h1 : CONTENT[p].h1plain || CONTENT[p].h1), plain(CONTENT[p].desc))), ``);
  const about = paths.filter((p) => CONTENT[p] && /^\/(about|authors|contact)\//.test(p));
  if (about.length) out.push(`## About and method`, ``, ...about.map((p) => li(p, plain(CONTENT[p].em ? CONTENT[p].h1 : CONTENT[p].h1plain || CONTENT[p].h1), plain(CONTENT[p].desc))), ``);
  for (const [title, re, name] of GROUPS) {
    const xs = paths.filter((p) => !used.has(p) && re.test(p));
    if (xs.length) out.push(`## ${title}`, ``, ...xs.map((p) => li(p, name(re.exec(p)))), ``);
  }
  return out.join("\n");
}

// ---------- IndexNow ----------

// The key is public by design: search engines read it from /<key>.txt.
const KEY = "003720337ff38e803623a1f2629c8075";

// After launch: every open page once, then leaf pages a run rebuilt from a new
// report, guides on the day they open, and hubs and weather pages once a day.
export async function indexNow(env, since, contentDate, now = new Date()) {
  if (!LAUNCHED) return "";
  const first = !(await env.DB.prepare("SELECT 1 x FROM runs WHERE note LIKE 'indexnow ok%' LIMIT 1").first());
  const { results } = await env.DB.prepare("SELECT path, kind, updated_at FROM pages WHERE html IS NOT NULL AND kind IS NOT NULL AND kind != 'sitemap'").all();
  const h = now.getUTCHours(), today = now.toISOString().slice(0, 10), daily = h >= 12 && h < 16;
  const leaf = new Set(["barn", "state_cattle", "state_hay", "hay_auction", "state_grain", "video"]);
  const pick = results.filter((r) => isOpen(r.path) && (first || (CONTENT[r.path]
    ? h < 2 && (opensOn(r.path) === today || contentDate(r.path) === today)
    : r.updated_at >= since && (leaf.has(r.kind) || daily)))).map((r) => DOM + r.path);
  if (!pick.length) return "";
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST", headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${DOM}/${KEY}.txt`, urlList: pick.slice(0, 10000) }),
  });
  return `indexnow ${res.ok ? "ok" : "http " + res.status} ${pick.length} urls`;
}
