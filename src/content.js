// Guides, blog lists and trust pages (about, our data, author, contact,
// privacy). Text lives in src/content/*.json, written and checked by the
// agent team (docs/agent-team/). Numbers in the text are {{tokens}} filled
// from D1 at render time, so every figure comes from a stored USDA report.
// A page is rendered on its first request and again whenever the cron
// re-renders the hubs; a page view is still one D1 read.
import { page, crumbs, crumbsLd, doc, faq, faqLd, esc, n0, DOM, ORG } from "./html.js";
import { imagesFor } from "./images.js";
import { nextGuides } from "./related.js";
import { isOpen, opensOn } from "./release.js";
import SITE from "./content/site.json";
import BLOG from "./content/learn.json";
import HAYCAT from "./content/learn-hay-prices.json";
import BALE from "./content/round-bale-weight.json";
import ABOUT from "./content/about.json";
import DATA from "./content/about-data.json";
import AUTHOR from "./content/author.json";
import FOUNDER from "./content/duy-phung.json";
import CONTACT from "./content/contact.json";
import PRIVACY from "./content/privacy.json";
import TERMS from "./content/terms.json";
import HAY_VS_STRAW from "./content/hay-vs-straw.json";
import HAY_BALES_PER_ACRE from "./content/hay-bales-per-acre.json";
import ALFALFA_VS_TIMOTHY from "./content/alfalfa-vs-timothy.json";
import FLAKES_PER_BALE from "./content/flakes-per-bale.json";
import BALE_SIZE from "./content/bale-size.json";
import CALVES_PER_COW from "./content/calves-per-cow.json";
import WEAN_CALVES from "./content/wean-calves.json";
import CULL_COW from "./content/cull-cow.json";
import LEARN_CATTLE_PRICES from "./content/learn-cattle-prices.json";
import G_COWS_MOURN_CALVES from "./content/cows-mourn-calves.json";
import G_GRAZING_CATTLE from "./content/grazing-cattle.json";
import G_ALFALFA_VS_PELLETS from "./content/alfalfa-vs-pellets.json";
import G_WHY_CATTLE_PRICES_HIGH from "./content/why-cattle-prices-high.json";
import G_KOBE_BEEF_CATTLE from "./content/kobe-beef-cattle.json";
import G_STACK_HAY_BALES from "./content/stack-hay-bales.json";
import G_ACRES_PER_COW from "./content/acres-per-cow.json";
import G_CATTLE_PRICE_FORECAST from "./content/cattle-price-forecast.json";
import G_HAY_BALE_USES from "./content/hay-bale-uses.json";
import G_PLANT_ALFALFA from "./content/plant-alfalfa.json";
import G_ALFALFA_FOR_HORSES from "./content/alfalfa-for-horses.json";
import G_CATTLE_AUCTIONS_WORK from "./content/cattle-auctions-work.json";
import G_COW_HEAT_AFTER_CALVING from "./content/cow-heat-after-calving.json";
import G_DAIRY_MILK_WITHOUT_CALF from "./content/dairy-milk-without-calf.json";
import G_READ_CATTLE_MARKET_REPORT from "./content/read-cattle-market-report.json";
import G_BALES_PER_COW_WINTER from "./content/bales-per-cow-winter.json";
import G_LONGHORN_BEEF from "./content/longhorn-beef.json";
import G_HAY_BALE_FIRE from "./content/hay-bale-fire.json";
import G_CATTLE_PRICES_GO_DOWN from "./content/cattle-prices-go-down.json";
import G_BALES_IN_A_TON from "./content/bales-in-a-ton.json";
import G_HAY_BALE_LAST from "./content/hay-bale-last.json";
import G_GOATS_ALFALFA_HAY from "./content/goats-alfalfa-hay.json";
import G_HOW_TO_GROW_HAY from "./content/how-to-grow-hay.json";
import G_SCOURS_IN_CALVES from "./content/scours-in-calves.json";
import G_CATTLE_FEEDING from "./content/cattle-feeding.json";
import G_DAIRY_COW_CALVES from "./content/dairy-cow-calves.json";
import G_HOW_TO_MAKE_HAY from "./content/how-to-make-hay.json";
import G_DO_COWS_EAT_HAY from "./content/do-cows-eat-hay.json";
import G_HOW_MANY_BEEF_CATTLE_IN_US from "./content/how-many-beef-cattle-in-us.json";
import G_LEARN_LIVESTOCK_AUCTIONS from "./content/learn-livestock-auctions.json";
import G_LEARN_SHEEP_GOAT_PRICES from "./content/learn-sheep-goat-prices.json";
import G_HAY_BALE_COST from "./content/hay-bale-cost.json";
import G_ALFALFA_HAY_LOOK from "./content/alfalfa-hay-quality.json";
import G_BEEF_CATTLE_TYPES from "./content/beef-cattle-types.json";
import G_SHEEP_GRAZING from "./content/sheep-grazing.json";
import G_WRAPPED_HAY_BALES from "./content/wrapped-hay-bales.json";
import G_CATTLE_PRICE_CALC from "./content/cattle-price-calculator.json";
import G_ALFALFA_BLOAT from "./content/alfalfa-bloat.json";
import G_WHERE_BUY_HAY from "./content/where-buy-hay.json";
import G_CALVING_SEASON from "./content/calving-season.json";
import G_CUT_ALFALFA from "./content/cut-bale-alfalfa.json";
import G_FEEDING_HAY_SEASON from "./content/feeding-hay-season.json";
import G_CALF_WEIGHT_GAIN from "./content/calf-weight-gain.json";
import G_LAMB_GOAT_PRICE from "./content/lamb-goat-meat-price.json";
import G_BEEF_BUSINESS from "./content/beef-cattle-business.json";
import G_BOTTLE_CALF from "./content/bottle-calf-feeding.json";
import G_LEARN_GRAIN_PRICES from "./content/learn-grain-prices.json";
import G_PLANT_CORN from "./content/plant-corn.json";
import G_HARVEST_CORN from "./content/harvest-corn.json";
import G_CORN_PER_ACRE from "./content/corn-bushels-per-acre.json";
import G_SOY_PER_ACRE from "./content/soybean-bushels-per-acre.json";
import G_WHEAT_HARVEST from "./content/wheat-harvest.json";
import G_GRAIN_ELEVATOR from "./content/grain-elevator.json";
import G_RICE_HARVEST from "./content/rice-harvest.json";
import G_PEANUT_HARVEST from "./content/peanut-harvest.json";
import G_CORN_FORECAST from "./content/corn-forecast.json";
import G_GOAT_COST from "./content/goat-cost.json";
import G_MILK_GALLON from "./content/milk-gallon-price.json";
import G_CLASS3 from "./content/class-3-milk-price.json";
import G_FERT from "./content/fertilizer-prices.json";
import G_UREA from "./content/urea-fertilizer.json";
import G_CORN_CALC from "./content/corn-yield-calculator.json";
import G_GDD from "./content/growing-degree-days.json";
import G_COMBINE from "./content/combine-harvester.json";
import G_COF from "./content/cattle-on-feed.json";
import G_LAMB_PRICE from "./content/lamb-price.json";
import G_SOIL_TYPES from "./content/types-of-soil.json";
import G_SOIL_MOISTURE from "./content/measure-soil-moisture.json";
import G_SOIL_TEMP from "./content/soil-temperature.json";
import G_RAINFALL from "./content/measure-rainfall.json";
import G_AMMONIA from "./content/anhydrous-ammonia.json";
import G_FERT_MADE from "./content/fertilizer-made-of.json";
import G_CROP_INS from "./content/crop-insurance.json";
import G_FARMLAND from "./content/farmland-prices.json";
import G_LEARN_SOIL from "./content/learn-soil-weather.json";
import G_LEARN_COSTS from "./content/learn-farm-costs.json";
import G_ONLINE_AUCTIONS from "./content/online-cattle-auctions.json";
import G_AUCTIONEER from "./content/cattle-auctioneer.json";
import G_SELL_AUCTION from "./content/sell-cattle-auction.json";
import G_DROUGHT from "./content/what-is-a-drought.json";
import G_RAIN_STATES from "./content/average-rainfall-by-state.json";
import G_SEEDING from "./content/seeding-rate-calculator.json";
import G_CORN_COST from "./content/corn-cost-per-acre.json";
import G_COTTON from "./content/cotton-harvest.json";

const SPECS = [FOUNDER, BLOG, HAYCAT, BALE, HAY_VS_STRAW, HAY_BALES_PER_ACRE, ALFALFA_VS_TIMOTHY, FLAKES_PER_BALE, BALE_SIZE, CALVES_PER_COW, WEAN_CALVES, CULL_COW, LEARN_CATTLE_PRICES, G_GRAZING_CATTLE, G_ALFALFA_VS_PELLETS, G_WHY_CATTLE_PRICES_HIGH, G_KOBE_BEEF_CATTLE, G_STACK_HAY_BALES, G_ACRES_PER_COW, G_CATTLE_PRICE_FORECAST, G_HAY_BALE_USES, G_PLANT_ALFALFA, G_ALFALFA_FOR_HORSES, G_CATTLE_AUCTIONS_WORK, G_COW_HEAT_AFTER_CALVING, G_DAIRY_MILK_WITHOUT_CALF, G_READ_CATTLE_MARKET_REPORT, G_BALES_PER_COW_WINTER, G_COWS_MOURN_CALVES, G_LONGHORN_BEEF, G_HAY_BALE_FIRE, G_CATTLE_PRICES_GO_DOWN, G_BALES_IN_A_TON, G_HAY_BALE_LAST, G_GOATS_ALFALFA_HAY, G_HOW_TO_GROW_HAY, G_SCOURS_IN_CALVES, G_CATTLE_FEEDING, G_DAIRY_COW_CALVES, G_HOW_TO_MAKE_HAY, G_DO_COWS_EAT_HAY, G_HOW_MANY_BEEF_CATTLE_IN_US, G_LEARN_LIVESTOCK_AUCTIONS, G_LEARN_SHEEP_GOAT_PRICES, G_HAY_BALE_COST, G_ALFALFA_HAY_LOOK, G_BEEF_CATTLE_TYPES, G_SHEEP_GRAZING, G_WRAPPED_HAY_BALES, G_CATTLE_PRICE_CALC, G_ALFALFA_BLOAT, G_WHERE_BUY_HAY, G_CALVING_SEASON, G_CUT_ALFALFA, G_FEEDING_HAY_SEASON, G_CALF_WEIGHT_GAIN, G_LAMB_GOAT_PRICE, G_BEEF_BUSINESS, G_BOTTLE_CALF, G_LEARN_GRAIN_PRICES, G_PLANT_CORN, G_HARVEST_CORN, G_CORN_PER_ACRE, G_SOY_PER_ACRE, G_WHEAT_HARVEST, G_GRAIN_ELEVATOR, G_RICE_HARVEST, G_PEANUT_HARVEST, G_CORN_FORECAST, G_GOAT_COST, G_MILK_GALLON, G_CLASS3, G_FERT, G_UREA, G_CORN_CALC, G_GDD, G_COMBINE, G_COF, G_LAMB_PRICE, ABOUT, DATA, AUTHOR, CONTACT, PRIVACY, TERMS, G_SOIL_TYPES, G_SOIL_MOISTURE, G_SOIL_TEMP, G_RAINFALL, G_AMMONIA, G_FERT_MADE, G_CROP_INS, G_FARMLAND, G_LEARN_SOIL, G_LEARN_COSTS, G_ONLINE_AUCTIONS, G_AUCTIONEER, G_SELL_AUCTION, G_DROUGHT, G_RAIN_STATES, G_SEEDING, G_CORN_COST, G_COTTON].filter((s) => s && s.path && !s.draft);
export const CONTENT = Object.fromEntries(SPECS.map((s) => [s.path, s]));

// Guides that changed address (24 Dec 2026): old path -> new path. servePage
// answers the old one with a 301, and the sitemaps leave it out.
const moved = (hub, slugs) => slugs.map((s) => [`/learn/grain-prices/${s}/`, `${hub}${s}/`]);
export const MOVED = Object.fromEntries([
  ...moved("/learn/soil-weather/", ["types-of-soil", "how-to-measure-soil-moisture", "soil-temperature-for-planting", "how-to-measure-rainfall", "growing-degree-days-calculator"]),
  ...moved("/learn/farm-costs/", ["fertilizer-prices", "anhydrous-ammonia", "urea-fertilizer", "what-is-fertilizer-made-of", "farmland-prices-per-acre", "what-is-crop-insurance"]),
]);

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtDY = (iso) => { if (!iso) return ""; const d = new Date(iso.slice(0, 10) + "T12:00:00Z"); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`; };
const money = (v) => "$" + Math.round(v).toLocaleString("en-US");

// All numbers a content page may use. Each comes from D1.
export async function contentData(env) {
  const D = { site: SITE.name };
  const meta = async (p) => { const r = await env.DB.prepare("SELECT meta FROM pages WHERE path = ?").bind(p).first(); return r && r.meta ? JSON.parse(r.meta) : null; };
  const c = await env.DB.prepare(
    `SELECT
      (SELECT COUNT(*) FROM pages WHERE kind='barn' AND html IS NOT NULL) barns,
      (SELECT COUNT(*) FROM pages WHERE kind='state_cattle' AND html IS NOT NULL) cattleStates,
      (SELECT COUNT(*) FROM pages WHERE kind='state_hay' AND html IS NOT NULL) hayStates,
      (SELECT COUNT(*) FROM pages WHERE kind='hay_auction' AND html IS NOT NULL) hayAuctions,
      (SELECT COUNT(*) FROM pages WHERE kind='state_grain' AND html IS NOT NULL) grainStates,
      (SELECT COUNT(*) FROM sources WHERE active=1) sources,
      (SELECT COUNT(*) FROM reports) reports,
      (SELECT MAX(last_report_date) FROM sources WHERE active=1) last,
      (SELECT MIN(report_date) FROM reports) first`).first();
  Object.assign(D, {
    barns: c.barns, cattleStates: c.cattleStates, hayStates: c.hayStates, hayAuctions: c.hayAuctions, grainStates: c.grainStates,
    sources: c.sources, reports: n0(c.reports), lastReport: fmtDY(c.last), firstReport: fmtDY(c.first),
  });
  // Hay auction figures (USDA AMS hay auction reports, $ per ton).
  const rv = await meta("/hay-auctions/rock-valley-ia/");
  const dk = await meta("/hay-auctions/dakota-corsica-sd/");
  const ps = await meta("/hay-auctions/pipestone-mn/");
  const roundAvg = (m, key) => {
    const rows = ((m && m[key]) || []).filter((r) => /large round/i.test(r[1]) && /ton/i.test(r[3]) && r[2] > 0);
    if (!rows.length) return null;
    return { avg: rows.reduce((s, r) => s + r[2], 0) / rows.length, lo: Math.min(...rows.map((r) => r[2])), hi: Math.max(...rows.map((r) => r[2])), n: rows.length };
  };
  const put = (pfx, m) => {
    if (!m) return;
    const a = roundAvg(m, "alfRows"), g = roundAvg(m, "grassRows");
    D[pfx + "Date"] = fmtDY(m.last);
    D[pfx + "Tons"] = n0(m.tons || 0);
    D[pfx + "Name"] = m.name;
    if (a) { D[pfx + "AlfRound"] = money(a.avg); D[pfx + "AlfRoundLo"] = money(a.lo); D[pfx + "AlfRoundHi"] = money(a.hi); D[pfx + "AlfRoundRaw"] = Math.round(a.avg); }
    if (g) { D[pfx + "GrassRound"] = money(g.avg); D[pfx + "GrassRoundLo"] = money(g.lo); D[pfx + "GrassRoundHi"] = money(g.hi); D[pfx + "GrassRoundRaw"] = Math.round(g.avg); }
  };
  put("rv", rv); put("dk", dk); put("ps", ps);
  // Worked examples: price of one bale = $/ton × lb / 2000.
  for (const p of ["rv", "dk", "ps"]) {
    for (const k of ["Alf", "Grass"]) {
      const v = D[p + k + "RoundRaw"];
      if (v) for (const lb of [880, 1100, 1584]) D[`${p}${k}Bale${lb}`] = money((v * lb) / 2000);
    }
  }
  // Grain figures (USDA AMS state grain bid reports, $ per bushel).
  for (const [pfx, st, crops] of [["ia", "iowa", { Corn: "corn", Soy: "soybeans" }], ["il", "illinois", { Corn: "corn", Soy: "soybeans" }], ["ks", "kansas", { Wheat: "wheat_hrw" }]]) {
    const m = await meta(`/grain-prices/${st}/`);
    if (!m || !m.crops) continue;
    D[pfx + "GrainDate"] = fmtDY(m.last);
    for (const [name, key] of Object.entries(crops)) {
      const v = m.crops[key] && m.crops[key].avg;
      if (!v) continue;
      const cents = Math.round(v * 100) / 100;
      D[pfx + name] = "$" + cents.toFixed(2);
      for (const bu of ACRE_YIELDS[name]) D[`${pfx}${name}Acre${bu}`] = money(cents * bu);
    }
  }
  return D;
}
// Yields used for "what an acre is worth" examples: price × bushels.
const ACRE_YIELDS = { Corn: [120, 150, 180, 200, 220, 250], Soy: [40, 50, 60, 70], Wheat: [9, 40, 50, 60, 80] };

function fill(s, D, path) {
  return String(s).replace(/\{\{(\w+)\}\}/g, (m, k) => {
    if (D[k] === undefined || D[k] === null || D[k] === "") throw new Error(`missing data ${k} on ${path}`);
    return D[k];
  });
}
const deep = (o, D, path) => (typeof o === "string" ? fill(o, D, path) : Array.isArray(o) ? o.map((x) => deep(x, D, path)) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, deep(v, D, path)])) : o);

function heroHtml(s, cr) {
  // Guides are credited to the editorial team; the publisher is a named person.
  const upd = [...(s.upd || []), ...(s.schema === "Article" ? [`Publisher <a href="${FOUNDER.path}">${FOUNDER.person.name}</a>`] : [])].map((u) => `<span>${u}</span>`).join("");
  return `${crumbs(cr)}
<header class="phero"><div class="wrap">
 <p class="kick">${s.kick}</p>
 <h1>${s.h1}${s.em ? ` <em>${s.em}</em>` : ""}</h1>
 <p class="lede">${s.lede}</p>
 ${upd ? `<p class="upd">${upd}</p>` : ""}
</div></header>`;
}

export function renderContent(spec0, D) {
  const s = deep(spec0, D, spec0.path);
  // A guide is published on the day it opens, not the day it was written.
  const opens = opensOn(s.path);
  if (opens && opens > s.published) {
    s.published = opens;
    if (opens > s.modified) {
      s.modified = opens;
      s.upd = (s.upd || []).map((u) => (/^Updated <b>/.test(u) ? `Published <b>${fmtDY(opens)}</b>` : u));
    }
  }
  const cr = s.crumbs;
  const secs = [...s.sections];
  const next = nextGuides(s.path);
  if (next) secs.push({ id: "related", title: "Related guides", html: next });
  if (s.faq && s.faq.length) secs.push({ id: "faq", title: s.faqTitle || "Questions", html: faq(s.faq) });
  if (s.sources && s.sources.length) {
    secs.push({ id: "sources", title: "Sources", html: '<div class="prose"><ul>' +
      s.sources.map((x) => `<li><a href="${esc(x.url)}" rel="noopener" target="_blank">${x.name}</a>${x.note ? `: ${x.note}` : ""}</li>`).join("") +
      `</ul>${s.sourcesNote ? `<p>${s.sourcesNote}</p>` : ""}</div>` });
  }
  // Every content page gets the sticky table of contents.
  const body = heroHtml(s, cr) + "\n" + doc(secs.map((x) => [x.id, x.title, x.html, x.sub, x.src]));
  const imgs = imagesFor(s.images, s.portrait ? "" : s.kw);
  if (s.portrait) imgs.unshift({ ...s.portrait, portrait: true });
  const ld = [crumbsLd(cr)];
  const pub = ORG;
  const author = SITE.author ? { "@type": SITE.author.type || "Person", name: SITE.author.name, url: DOM + SITE.author.path } : pub;
  if (s.schema === "Article") ld.push({ "@type": "Article", headline: s.h1plain || s.title, description: s.desc, datePublished: s.published, dateModified: s.modified, author, publisher: pub, mainEntityOfPage: DOM + s.path, image: imgs[0] ? DOM + "/img/" + imgs[0].lg[0] : undefined, keywords: s.kw });
  if (s.schema === "CollectionPage") ld.push({ "@type": "CollectionPage", name: s.h1plain || s.title, url: DOM + s.path, description: s.desc, isPartOf: { "@type": "WebSite", "@id": DOM + "/#website", name: SITE.name, url: DOM + "/" }, mainEntity: { "@type": "ItemList", itemListElement: (s.list || []).filter((u) => isOpen(u)).map((u, i) => ({ "@type": "ListItem", position: i + 1, url: DOM + u })) } });
  if (s.schema === "AboutPage" || s.schema === "ContactPage" || s.schema === "WebPage") ld.push({ "@type": s.schema, name: s.h1plain || s.title, url: DOM + s.path, description: s.desc, publisher: pub });
  if (s.person) ld.push({ "@type": "ProfilePage", url: DOM + s.path, dateCreated: s.published, dateModified: s.modified, mainEntity: { "@type": "Person", "@id": DOM + s.path + "#person", url: DOM + s.path, image: DOM + "/img/" + s.portrait.lg[0], description: s.lede, worksFor: { "@id": ORG["@id"] }, ...s.person } }, ORG);
  else if (s.schema === "ProfilePage" && SITE.author) ld.push({ "@type": "ProfilePage", url: DOM + s.path, mainEntity: SITE.author.type === "Organization" ? { "@type": "Organization", name: SITE.author.name, url: DOM + SITE.author.path, parentOrganization: pub } : { "@type": "Person", name: SITE.author.name, jobTitle: SITE.author.role, worksFor: pub, sameAs: SITE.author.sameAs || [] } });
  if (s.faq && s.faq.length) ld.push(faqLd(s.faq));
  const html = page({ title: s.title, desc: s.desc, path: s.path, ld, body, imgs, strip: D.__strip, modified: s.modified, article: s.schema === "Article" ? s.published : undefined });
  return { html, meta: { kind: s.kind, kw: s.kw, imgs: [...(s.portrait ? [s.portrait.lg[0]] : []), ...(s.images || [])], content: true } };
}

export async function renderContentPath(env, path, D) {
  const spec = CONTENT[path];
  if (!spec) return null;
  let out;
  // A missing number (say a hay auction skipped its large round bales this
  // week) must not blank the page: keep the last good HTML instead.
  try { out = renderContent(spec, D || (await contentData(env))); } catch (e) { console.log("content render failed", path, String(e)); return null; }
  await env.DB.prepare(
    `INSERT INTO pages (path, html, meta, kind, updated_at, dirty) VALUES (?,?,?,?,?,0)
     ON CONFLICT(path) DO UPDATE SET html=excluded.html, meta=excluded.meta, kind=excluded.kind, updated_at=excluded.updated_at, dirty=0`
  ).bind(path, out.html, JSON.stringify(out.meta), out.meta.kind, new Date().toISOString()).run();
  return out;
}
