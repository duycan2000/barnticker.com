// Weather pages: /drought-monitor/ (U.S. Drought Monitor, weekly) and
// /rainfall-totals/ (NOAA station data through ACIS, daily), one page per state
// plus a hub each. The cron calls runWeather(); a page view stays one D1 read.
// Cost: one request pair a week for drought, one request a day for rain. Each
// data set is kept as a single row in `reports` (slug_id 'usdm' and 'acis').
import { page, crumbsLd, dataset, facts, doc, hero, lineChart, cols, faq, faqLd, tbl, esc, n0 } from "./html.js";
import { imageSet } from "./images.js";
import { kwFor } from "./seo.js";
import CITIES from "./content/places/rain-cities.json";
import NOTES from "./content/places/weather-states.json";
import SOILS from "./content/places/soil-states.json";

export const DROUGHT = "/drought-monitor/", RAIN = "/rainfall-totals/", SOIL = "/soil-temperature/";
export const isWeather = (p) => p.startsWith(DROUGHT) || p.startsWith(RAIN) || p.startsWith(SOIL);

// Postal code: name, FIPS, neighbours.
export const ST = Object.fromEntries(`AL|Alabama|01|FL GA MS TN;AK|Alaska|02|;AZ|Arizona|04|CA CO NM NV UT;AR|Arkansas|05|LA MO MS OK TN TX;CA|California|06|AZ NV OR;CO|Colorado|08|AZ KS NE NM OK UT WY;CT|Connecticut|09|MA NY RI;DE|Delaware|10|MD NJ PA;FL|Florida|12|AL GA;GA|Georgia|13|AL FL NC SC TN;HI|Hawaii|15|;ID|Idaho|16|MT NV OR UT WA WY;IL|Illinois|17|IA IN KY MO WI;IN|Indiana|18|IL KY MI OH;IA|Iowa|19|IL MN MO NE SD WI;KS|Kansas|20|CO MO NE OK;KY|Kentucky|21|IL IN MO OH TN VA WV;LA|Louisiana|22|AR MS TX;ME|Maine|23|NH;MD|Maryland|24|DE PA VA WV;MA|Massachusetts|25|CT NH NY RI VT;MI|Michigan|26|IN OH WI;MN|Minnesota|27|IA ND SD WI;MS|Mississippi|28|AL AR LA TN;MO|Missouri|29|AR IA IL KS KY NE OK TN;MT|Montana|30|ID ND SD WY;NE|Nebraska|31|CO IA KS MO SD WY;NV|Nevada|32|AZ CA ID OR UT;NH|New Hampshire|33|MA ME VT;NJ|New Jersey|34|DE NY PA;NM|New Mexico|35|AZ CO OK TX UT;NY|New York|36|CT MA NJ PA VT;NC|North Carolina|37|GA SC TN VA;ND|North Dakota|38|MN MT SD;OH|Ohio|39|IN KY MI PA WV;OK|Oklahoma|40|AR CO KS MO NM TX;OR|Oregon|41|CA ID NV WA;PA|Pennsylvania|42|DE MD NJ NY OH WV;RI|Rhode Island|44|CT MA;SC|South Carolina|45|GA NC;SD|South Dakota|46|IA MN MT ND NE WY;TN|Tennessee|47|AL AR GA KY MO MS NC VA;TX|Texas|48|AR LA NM OK;UT|Utah|49|AZ CO ID NM NV WY;VT|Vermont|50|MA NH NY;VA|Virginia|51|KY MD NC TN WV;WA|Washington|53|ID OR;WV|West Virginia|54|KY MD OH PA VA;WI|Wisconsin|55|IA IL MI MN;WY|Wyoming|56|CO ID MT NE SD UT`
  .split(";").map((l) => { const [c, name, fips, nb] = l.split("|"); return [c, { c, name, fips, slug: name.toLowerCase().replace(/ /g, "-"), nb: nb ? nb.split(" ") : [] }]; }));
const CODES = Object.keys(ST);

export const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const at = (iso) => new Date(iso + "T12:00:00Z");
export const D = (iso) => `${MON[at(iso).getUTCMonth()]} ${at(iso).getUTCDate()}`;
export const DY = (iso) => `${D(iso)}, ${iso.slice(0, 4)}`;
export const plus = (iso, n) => new Date(at(iso).getTime() + n * 864e5).toISOString().slice(0, 10);
export const pc = (v) => (v > 0 && v < 1 ? "under 1%" : v > 99 && v < 100 ? "99%" : `${Math.round(v)}%`);
const p1 = (v) => `${v.toFixed(1)}%`;
export const inch = (v) => (v === 0.001 ? "trace" : v === 1 ? "1.00 inch" : `${v.toFixed(2)} inches`);
export const plural = (n, one, many) => `${n0(n)} ${n === 1 ? one : many || one + "s"}`;
export const list = (a) => (a.length < 2 ? a.join("") : a.length === 2 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a.at(-1));
export const fit = (a, n) => a.find((t) => t.length <= n) || a.at(-1).slice(0, n);
export const med = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const link = (u, t) => `<a href="${u}">${t}</a>`;
export const out = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;

const USDM = "https://droughtmonitor.unl.edu";
// Wording asked for by the National Drought Mitigation Center for any reuse.
const CREDIT = `The U.S. Drought Monitor is jointly produced by the National Drought Mitigation Center at the University of Nebraska-Lincoln, the U.S. Department of Agriculture, the National Oceanic and Atmospheric Administration and NASA. Data courtesy of NDMC, via ${out(USDM, "droughtmonitor.unl.edu")}.`;
const LEVELS = [["D0", "Abnormally dry"], ["D1", "Moderate drought"], ["D2", "Severe drought"], ["D3", "Extreme drought"], ["D4", "Exceptional drought"]];

// ---------- fetching ----------

const DROUGHT_API = "https://usdmdataservices.unl.edu/api/";
const ACIS_API = "https://data.rcc-acis.org/MultiStnData";

export async function asset(env, name) {
  const r = await env.ASSETS.fetch(new URL("/data/" + name, "https://assets.local"));
  if (!r.ok) throw new Error(`asset ${name} ${r.status}`);
  return r.json();
}
export async function latest(env, slug) {
  return env.DB.prepare("SELECT report_date d, body, fetched_at t FROM reports WHERE slug_id = ? ORDER BY report_date DESC LIMIT 1").bind(slug).first();
}
export async function save(env, slug, date, body) {
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO reports (slug_id, report_date, section, body, fetched_at) VALUES (?,?,'all',?,?)
      ON CONFLICT(slug_id, report_date, section) DO UPDATE SET body=excluded.body, fetched_at=excluded.fetched_at`).bind(slug, date, body, new Date().toISOString()),
    env.DB.prepare("DELETE FROM reports WHERE slug_id = ? AND report_date < ?").bind(slug, plus(date, -21)),
  ]);
}

// Newest map that can be out: maps are dated Tuesday and published Thursday morning.
export function expectedMap(now) {
  const t = new Date(now.getTime() - (2 * 24 + 13.5) * 36e5);
  return new Date(t.getTime() - ((t.getUTCDay() + 5) % 7) * 864e5).toISOString().slice(0, 10);
}
const csv = (t) => t.replace(/^\uFEFF/, "").trim().split(/\r?\n/).slice(1).map((l) => l.split(","));
const isoOf = (s) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;

// { d, s: { ST: [[date, none, D0..D4], ... newest first] }, us: same for the lower 48, c: { fips: [D0..D4] } }
export async function fetchDrought(from, to) {
  const get = async (p) => { const r = await fetch(DROUGHT_API + p); if (!r.ok) throw new Error(`usdm http ${r.status}`); return csv(await r.text()); };
  const m = (iso) => `${+iso.slice(5, 7)}/${+iso.slice(8)}/${iso.slice(0, 4)}`;
  const range = `startdate=${m(from)}&enddate=${m(to)}&statisticsType=1`;
  const rows = await get(`StateStatistics/GetDroughtSeverityStatisticsByAreaPercent?aoi=${CODES.map((c) => ST[c].fips).join(",")}&${range}`);
  const s = {};
  for (const r of rows) (s[r[1]] = s[r[1]] || []).push([isoOf(r[0]), ...r.slice(2, 8).map(Number)]);
  const us = (await get(`USStatistics/GetDroughtSeverityStatisticsByAreaPercent?aoi=conus&${range}`)).map((r) => [isoOf(r[0]), ...r.slice(2, 8).map(Number)]);
  const desc = (a, b) => (a[0] < b[0] ? 1 : -1);
  us.sort(desc);
  for (const k of Object.keys(s)) s[k].sort(desc);
  if (Object.keys(s).length !== CODES.length || !us.length) throw new Error("usdm: incomplete answer");
  const d = us[0][0];
  const c = {};
  for (const r of await get(`CountyStatistics/GetDroughtSeverityStatisticsByAreaPercent?aoi=${CODES.join(",")}&startdate=${m(d)}&enddate=${m(d)}&statisticsType=1`)) c[r[1].padStart(5, "0")] = r.slice(5, 10).map(Number);
  if (Object.keys(c).length < 3000) throw new Error("usdm: county rows missing");
  return { d, s, us, c };
}

// { id: [last day, 7 days, 30 days, month to date, year to date, normal year to date] }, null = missing, .001 = trace
export async function fetchRain(ids, date) {
  const sum = (duration, maxmissing) => ({ name: "pcpn", duration, reduce: "sum", maxmissing });
  const r = await fetch(ACIS_API, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ sids: ids.join(","), date, meta: "sids", elems: [{ name: "pcpn" }, sum(7, 1), sum(30, 3), sum("mtd", 3), sum("ytd", 15), { name: "pcpn", duration: "ytd", reduce: "sum", normal: "1" }] }),
  });
  if (!r.ok) throw new Error(`acis http ${r.status}`);
  const want = new Set(ids), o = {};
  const num = (v) => { if (v === "T") return 0.001; const x = parseFloat(v); return Number.isFinite(x) ? x : null; };
  for (const x of (await r.json()).data || []) {
    const id = x.meta.sids.map((s) => s.split(" ")[0]).find((s) => want.has(s));
    if (id) o[id] = x.data.map(num);
  }
  return o;
}

// ---------- cron ----------

export async function runWeather(env, strip, now = new Date()) {
  const log = [];
  const { results } = await env.DB.prepare("SELECT path, dirty, html IS NOT NULL h FROM pages WHERE kind IN ('drought','hub_drought','rain','hub_rain')").all();
  const redo = (base) => { const r = results.filter((x) => x.path.startsWith(base)); return r.length <= CODES.length || r.some((x) => x.dirty || !x.h); };
  let usdm = null, rain = null, fresh = false;
  try {
    const row = await latest(env, "usdm");
    const want = expectedMap(now);
    if (row) usdm = JSON.parse(row.body);
    if (!usdm || usdm.d < want) {
      const got = await fetchDrought(plus(want, -371), plus(want, 6));
      if (!usdm || got.d > usdm.d) { usdm = got; fresh = true; await save(env, "usdm", got.d, JSON.stringify(got)); log.push("drought " + got.d); }
    }
  } catch (e) { log.push("drought error " + (e && e.message)); }
  let geo = null;
  const maps = async () => (geo = geo || (await asset(env, "county-maps.json")));
  if (usdm && (fresh || redo(DROUGHT))) {
    try {
      const ctx = { usdm, geo: await maps(), hist: await asset(env, "drought-history.json"), strip, paths: await pricePages(env) };
      log.push(await store(env, [...CODES.map((c) => () => renderDrought(ST[c], ctx)), () => renderDroughtHub(ctx)]));
    } catch (e) { log.push("drought pages error " + (e && e.message)); }
  }
  try {
    const row = await latest(env, "acis");
    if (row) rain = { d: row.d, v: JSON.parse(row.body) };
    // Yesterday's totals are in by the 14:20 UTC run; earlier runs only fill an empty table.
    const h = now.getUTCHours();
    const want = plus(now.toISOString().slice(0, 10), h >= 12 ? -1 : -2);
    let got = false;
    if (!rain || (h >= 12 && rain.d < want)) {
      const stations = await asset(env, "rain-stations.json");
      const v = await fetchRain(Object.values(stations).flat().map((x) => x[0]), want);
      if (Object.keys(v).length < 400) throw new Error("acis: only " + Object.keys(v).length + " stations");
      rain = { d: want, v }; got = true;
      await save(env, "acis", want, JSON.stringify(v));
      log.push("rain " + want);
    }
    if (rain && (got || redo(RAIN))) {
      const ctx = { rain, stations: await asset(env, "rain-stations.json"), geo: await maps(), usdm, strip, paths: await pricePages(env) };
      log.push(await store(env, [...CODES.map((c) => () => renderRain(ST[c], ctx)), () => renderRainHub(ctx)]));
    }
  } catch (e) { log.push("rain error " + (e && e.message)); }
  return log.filter(Boolean).join(", ");
}

export async function store(env, jobs) {
  const now = new Date().toISOString(), bad = [];
  const ins = env.DB.prepare(`INSERT INTO pages (path, html, meta, kind, updated_at, dirty) VALUES (?,?,?,?,?,0)
    ON CONFLICT(path) DO UPDATE SET html=excluded.html, meta=excluded.meta, kind=excluded.kind, updated_at=excluded.updated_at, dirty=0`);
  let batch = [], n = 0;
  for (const job of jobs) {
    try { const o = job(); batch.push(ins.bind(o.path, o.html, JSON.stringify(o.meta), o.meta.kind, now)); n++; } catch (e) { bad.push(e && e.message); }
    if (batch.length === 10) { await env.DB.batch(batch); batch = []; }
  }
  if (batch.length) await env.DB.batch(batch);
  return `${n} pages` + (bad.length ? ` (${bad.length} failed: ${bad[0]})` : "");
}

// ---------- shared pieces ----------

export const shell = (o) => {
  const { path, kind, st, kw, title, desc, cr, heroHtml, blocks, qs, strip, last, data } = o;
  const imgs = imageSet(kind, path, st, kw);
  const html = page({ title, desc, path, ld: [crumbsLd(cr), ...(data ? [dataset({ path, modified: last, ...data })] : []), faqLd(qs)], modified: last, body: heroHtml + "\n" + doc(blocks), strip, imgs });
  return { path, html, meta: { kind, last, title, imgs: imgs.map((i) => i.slug) } };
};
export const mapFig = (id, title, desc, w, h, shapes, legend, note) => `<figure class="panel wmap"><svg viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="${id}-t ${id}-d"><title id="${id}-t">${esc(title)}</title><desc id="${id}-d">${esc(desc)}</desc>${shapes}</svg>
 <ul class="wkey">${legend.map(([c, t]) => `<li><i class="${c}"></i>${t}</li>`).join("")}</ul>
 <figcaption class="note">${note}</figcaption></figure>`;
const soilLink = (s) => (SOILS[s.c] ? [`${SOIL}${s.slug}/`, `${s.name} soil temperature`] : [SOIL, "Soil temperature map by state"]);
export const relList = (items) => `<ul class="rel">${items.map(([u, t, s]) => `<li><a href="${u}">${t}${s ? `<small>${s}</small>` : ""}</a></li>`).join("")}</ul>`;
export const prose = (h) => `<div class="prose">${h}</div>`;
// Same-state price pages that exist, so weather pages lead to the matching market pages.
export async function pricePages(env) {
  const { results } = await env.DB.prepare("SELECT path FROM pages WHERE html IS NOT NULL AND kind IN ('state_cattle','state_hay','state_grain','hub_astate')").all();
  return new Set(results.map((r) => r.path));
}
export function stateLinks(s, paths) {
  const has = [["/cattle-prices/", "cattle prices"], ["/livestock-auctions/", "livestock auctions"], ["/hay-prices/", "hay prices"], ["/grain-prices/", "grain prices"]].filter(([b]) => paths && paths.has(`${b}${s.slug}/`)).map(([b, t]) => [`${b}${s.slug}/`, `${s.name} ${t}`]);
  const own = (b) => has.some(([u]) => u.startsWith(b));
  return [...has, ...(own("/hay-prices/") ? [] : [["/hay-prices/", "Hay prices by state"]]), ...(own("/cattle-prices/") ? [] : [["/cattle-prices/", "Cattle prices by state"]]), ["/states/", "All pages by state"]];
}
const cityLinks = (s, n = 20) => (CITIES[s.c] || []).slice(0, n).map(([z, t]) => [`${RAIN}${s.slug}/${z}/`, `${t} rainfall totals`]);

// ---------- what the water is worth to a crop ----------

const UNL_CORN = "https://extensionpubs.unl.edu/publication/g1850/na/html/view", UMN_ALF = "https://extension.umn.edu/growing-forages/alfalfa-during-drought", ISU_ET = "https://crops.extension.iastate.edu/encyclopedia/crop-water-use-or-evapotranspiration";
export const CROP_SRC = `Water use figures: ${out(UNL_CORN, "Nebraska Extension")} and ${out(ISU_ET, "Iowa State Extension")} for corn, ${out(UMN_ALF, "University of Minnesota Extension")} for alfalfa.`;
export const growing = (norm) => sum(norm.slice(3, 9)); // April to September
// Alfalfa takes 4 to 7 inches of water for each ton of hay.
export const tons = (x) => { const lo = Math.floor(x / 7), hi = Math.floor(x / 4); return hi < 1 ? "under 1" : lo === hi ? String(hi) : lo < 1 ? `up to ${hi}` : `${lo} to ${hi}`; };
export const cornS = (x) => (x >= 24 ? "That is as much as a corn crop uses, so the risk is a badly timed dry spell more than a short year." : x >= 18 ? "Corn uses about 22 inches in Iowa and 24 to 28 in Nebraska, so a crop here also draws on water already stored in the soil." : x >= 10 ? "Corn uses about 22 inches in Iowa and 24 to 28 in Nebraska, so it needs irrigation or a lot of stored soil water here." : "Corn uses about 22 inches in Iowa and 24 to 28 in Nebraska, so summer crops here live on irrigation.");
// Usual rain for the 30 days that end on a date, from the monthly normals.
export const normal30 = (norm, d) => { let t = 0; for (let i = 0; i < 30; i++) { const x = at(plus(d, -i)), m = x.getUTCMonth(); t += norm[m] / new Date(Date.UTC(x.getUTCFullYear(), m + 1, 0)).getUTCDate(); } return t; };

const climate = (s) => `https://statesummaries.ncics.org/chapter/${s.c.toLowerCase()}/`;

// ---------- drought ----------

export const Lv = (r, i) => r[i + 2]; // share of the area in Di or worse, from [date, none, D0..D4]
// The map colour of a county: the worst level that covers at least half of it.
const countyLevel = (v) => { for (let i = 4; i >= 0; i--) if (v[i] >= 50) return i; return -1; };
const nearest = (rows, iso) => rows.find((r) => r[0] <= iso) || null;
const move = (d) => (Math.abs(d) < 1 ? "about the same as" : d > 0 ? `up ${Math.round(d)} ${Math.round(d) === 1 ? "point" : "points"} from` : `down ${Math.round(-d)} ${Math.round(-d) === 1 ? "point" : "points"} from`);
const worst = (r) => { for (let i = 4; i >= 0; i--) if (Lv(r, i) > 0) return i; return -1; };
const isoWeek = (iso) => Math.min(51, Math.floor((at(iso) - Date.UTC(+iso.slice(0, 4), 0, 1)) / 864e5 / 7));

function droughtTable(rows) {
  const d = rows[0][0];
  const pick = [["This week", rows[0]], ["Last week", rows[1]], ["4 weeks ago", nearest(rows, plus(d, -28))], ["3 months ago", nearest(rows, plus(d, -91))], ["A year ago", nearest(rows, plus(d, -364))]].filter((x) => x[1]);
  const line = (t, i) => [t, ...pick.map(([, r]) => p1(r[i]))];
  return tbl(["AREA IN", ...pick.map(([t, r]) => `${t.toUpperCase()}<br><small>${D(r[0])}</small>`)],
    [line("No drought or dryness", 1), ...LEVELS.map(([k, t], i) => line(`<i class="wd d${i}"></i>${k}${i < 4 ? " or worse" : ""}: ${t.toLowerCase()}`, i + 2))],
    { foot: "Share of land area, %. Each line includes the levels below it, the way the Drought Monitor publishes them." });
}
function runLength(rows) { // weeks in a row with some D1, within the year of data
  let n = 0;
  for (const r of rows) { if (Lv(r, 1) > 0) n++; else break; }
  return n;
}

// Drought levels that open USDA's Livestock Forage Disaster Program, worst first (FSA, read December 29, 2026).
const LFP = "https://www.fsa.usda.gov/resources/disaster-recovery/livestock-forage-disaster-program-lfp";
const LFP_PAY = [[4, "D4", "4, or 5 after four weeks of D4"], [3, "D3", "3, or 4 after four weeks of D3"], [2, "D2", "1 after four weeks in a row, 2 after seven weeks out of eight"]];
function lfpBlock(N, C, units, d) {
  const left = new Set(C), rows = [];
  for (const [i, lv, pay] of LFP_PAY) {
    const hit = [...left].filter((c) => c.v[i] > 0).sort((a, b) => (a.name < b.name ? -1 : 1));
    hit.forEach((c) => left.delete(c));
    if (hit.length) rows.push([lv, hit.length === C.length ? `All ${C.length} ${units}` : hit.slice(0, 12).map((c) => esc(c.name)).join(", ") + (hit.length > 12 ? ` and ${hit.length - 12} more` : ""), pay]);
  }
  const due = `March 1, ${+d.slice(0, 4) + 1}`;
  return prose(`<p>The ${out(LFP, "Livestock Forage Disaster Program")} pays part of the feed cost when drought ruins grazing, and the Drought Monitor decides which counties qualify. ${rows.length ? `On the map of ${DY(d)}, ${C.length - left.size} of ${C.length} ${units} in ${N} have land at D2 or worse.` : `On the map of ${DY(d)}, no part of ${N} is at D2 or worse, so this week adds nothing toward a payment. Earlier weeks of the year can still count.`}</p>`)
    + prose(`<p>USDA cut the D2 wait from eight weeks to four in July 2026, back to January 1. For grazing lost in ${d.slice(0, 4)} the application is due by ${due}. Your county FSA office has the grazing dates and makes the decision, so ask there before you count on a check.</p>`)
    + (rows.length ? tbl(["WORST LEVEL NOW", units.toUpperCase(), "MONTHLY PAYMENTS"], rows, { cls: "minw lfp", foot: "Payments are the number of months FSA pays for once the level is reached. The weeks count only inside the normal grazing period FSA sets for each county and type of pasture." }) : "");
}

export function renderDrought(s, { usdm, geo, hist, strip, paths }) {
  const path = `${DROUGHT}${s.slug}/`, rows = usdm.s[s.c], cur = rows[0], prev = rows[1] || cur, H = hist[s.c], g = geo.states[s.c];
  const d = cur[0], N = s.name, kw = kwFor(path, `${s.name.toLowerCase()} drought monitor`);
  const K = kw.split(" ").map((w) => (w === "of" ? w : w[0].toUpperCase() + w.slice(1))).join(" ");
  const k = K.replace(/ Drought (Monitor|Map)$/, (x) => x.toLowerCase());
  const d1 = Lv(cur, 1), d0 = Lv(cur, 0), d3 = Lv(cur, 3), w = worst(cur);
  const unit = s.c === "LA" ? "parish" : s.c === "AK" ? "borough or census area" : s.c === "CT" ? "planning region" : "county";
  const units = { county: "counties", parish: "parishes" }[unit] || unit.replace("borough or census area", "boroughs and census areas").replace(/region$/, "regions");
  const C = g.c.map(([id, name, p]) => ({ id, name: name.replace(/ (County|Parish|Planning Region)$/, ""), p, v: usdm.c[id] || [0, 0, 0, 0, 0] })).map((c) => ({ ...c, l: countyLevel(c.v) }));
  const inD = C.filter((c) => c.v[1] >= 50), any = C.filter((c) => c.v[1] > 0);
  const load = (c) => sum(c.v); // 0 to 500, the Drought Monitor's severity index
  const byBad = [...C].sort((a, b) => b.l - a.l || load(b) - load(a) || (a.name < b.name ? -1 : 1));
  const yr = nearest(rows, plus(d, -364)), mo3 = nearest(rows, plus(d, -91));
  const run = Math.max(runLength(rows), 0), whole = run === rows.length;
  const usual = H.wk[isoWeek(d)];
  const inDrought = d1 >= 50 ? "Yes" : d1 >= 5 ? "Partly" : d1 > 0 ? "Only a small part of it" : "No";
  const answer = d1 > 0
    ? `${inDrought}. ${pc(d1)[0].toUpperCase() + pc(d1).slice(1)} of ${N} is in drought (D1 or worse) on the map dated ${DY(d)}, ${move(d1 - Lv(prev, 1))} the week before.`
    : `No. None of ${N} is in drought on the map dated ${DY(d)}${d0 > 0 ? `, although ${pc(d0)} of the state is rated abnormally dry (D0)` : ""}.`;
  const lede = `${d1 > 0 ? `${pc(d1)[0].toUpperCase() + pc(d1).slice(1)} of ${N} is in drought` : `No part of ${N} is in drought`} on this week's ${k}, dated ${DY(d)}. ${d1 > 0 && w > 1 ? `The worst areas are in ${LEVELS[w][1].toLowerCase()} (D${w}), which covers ${pc(Lv(cur, w))} of the state.` : d0 > d1 ? `Another ${pc(d0 - d1)} is abnormally dry.` : ""}`;
  const names = (a, n) => list(a.slice(0, n).map((c) => esc(c.name)));
  const shapes = C.map((c) => `<path class="d${c.l}" d="${c.p}"><title>${esc(c.name)}: ${c.l < 0 ? "no drought or dryness over most of it" : `D${c.l} ${LEVELS[c.l][1].toLowerCase()}`}</title></path>`).join("").replace(/class="d-1"/g, 'class="dn"');
  const map = mapFig("dm", `${K} by ${unit}, ${DY(d)}`, `${inD.length} of ${C.length} ${units} are mostly in drought.`, g.w, g.h, shapes,
    [["dn", "None"], ...LEVELS.map(([c, t], i) => [`d${i}`, `${c} ${t}`])],
    `Each ${unit} has the color of the worst level that covers at least half of it. Map drawn by BarnTicker from Drought Monitor ${unit === "county" ? "county" : "area"} data for ${DY(d)}. The ${out(`${USDM}/CurrentMap/StateDroughtMonitor.aspx?${s.c}`, "official map")} shows the exact lines inside each ${unit}.`);
  const nowP = [];
  nowP.push(`<p>${answer} ${inD.length ? `${inD.length === C.length ? `All ${C.length}` : `${n0(inD.length)} of ${C.length}`} ${units} ${inD.length === 1 ? "has" : "have"} at least half of ${inD.length === 1 ? "its" : "their"} land in drought.` : any.length ? `No ${unit} has half of its land in drought, but ${plural(any.length, unit, units)} ${any.length === 1 ? "is" : "are"} touched by it.` : `Every ${unit} is free of drought.`}</p>`);
  if (yr && mo3) {
    const a = Lv(yr, 1), b = Lv(mo3, 1);
    nowP.push(`<p>Three months ago the figure was ${pc(b)}, and a year ago it was ${pc(a)}. ${d1 - a > 10 ? `So ${N} is drier now than it was at this time last year.` : a - d1 > 10 ? `So ${N} is in better shape than at this time last year.` : "So the state is close to where it stood a year ago."} ${usual || d1 ? `For this week of the year, the average since 2000 is ${usual}%, so the current map is ${d1 > usual + 10 ? "worse than usual" : d1 < usual - 10 ? "better than usual" : "close to usual"} for late ${MONTH[at(d).getUTCMonth()]}.`.replace("late ", at(d).getUTCDate() > 20 ? "late " : at(d).getUTCDate() > 10 ? "mid " : "early ") : ""}</p>`);
  }
  const lvl = (c) => (c.l < 0 ? "None" : `D${c.l}`);
  const row = (c) => [esc(c.name), `<i class="wd ${c.l < 0 ? "dn" : "d" + c.l}"></i>${lvl(c)}`, `${Math.round(c.v[1])}%`, `${Math.round(c.v[2])}%`, `${Math.round(c.v[3])}%`, `${Math.round(c.v[4])}%`];
  const head = [unit.toUpperCase(), "MAP LEVEL", "D1+", "D2+", "D3+", "D4"];
  const worstC = byBad.filter((c) => c.l === byBad[0].l);
  const top = byBad.filter((c) => c.v[0] > 0).slice(0, 15);
  const rest = [...C].sort((a, b) => (a.name < b.name ? -1 : 1));
  const countyHtml = (inD.length ? prose(`<p>${worstC.length === 1 ? `${esc(worstC[0].name)} is the driest ${unit} on this map, with D${byBad[0].l} over most of its land.` : `${worstC.length > 5 ? `${n0(worstC.length)} ${units} share the worst color on this map, D${byBad[0].l}. The driest of them are ${names(worstC, 4)}.` : `The driest ${units} on this map are ${names(worstC, 5)}, with D${byBad[0].l} over most of their land.`}`} ${C.some((c) => c.v[1] === 0) ? `${plural(C.filter((c) => c.v[1] === 0).length, unit, units)} ${C.filter((c) => c.v[1] === 0).length === 1 ? "has" : "have"} no drought at all.` : `No ${unit} is completely free of drought.`}</p>`) : "")
    + (top.length ? tbl(head, top.map(row), { cls: "minw", foot: `Share of each ${unit}'s land at that level or worse. ${top.length === 15 ? "The 15 driest are shown." : ""}` }) : prose(`<p>No ${unit} in ${N} has any drought or dryness on this map.</p>`))
    + (C.length > top.length ? `<details class="wall"><summary>All ${C.length} ${units}, A to Z</summary>${tbl(head, rest.map(row), { cls: "minw" })}</details>` : "");
  // History: fixed statistics through 2026-12-22, checked against the last year of maps.
  const peakRow = rows.reduce((a, r) => (Lv(r, 1) >= Lv(a, 1) ? a && Lv(r, 1) === Lv(a, 1) ? a : r : a), rows[0]);
  const peak = Lv(peakRow, 1) >= H.d1[0] ? [Lv(peakRow, 1), peakRow[0]] : H.d1;
  const histP = `<p>The Drought Monitor has mapped ${N} every week since January 2000. Over those ${n0(H.n)} maps, an average of ${H.avg}% of the state was in drought, and some part of it was in drought ${H.any}% of the time. ${H.half ? `Drought covered half the state or more in ${H.half}% of weeks.` : ""}</p>
<ul><li>${peak[0] >= 99.95 ? `All of ${N} has been in drought at once, most recently on the map of ${DY(peak[1])}.` : `Drought coverage peaked at ${p1(peak[0])} on ${DY(peak[1])}.`}</li>
${H.d4[0] > 0 ? `<li>Exceptional drought (D4), the worst level, reached its widest extent on ${DY(H.d4[1])}, at ${H.d4[0] < 1 ? "less than 1%" : p1(H.d4[0])} of the state.</li>` : `<li>${N} has never had exceptional drought (D4) on these maps.${H.d3[0] > 0 ? ` Extreme drought (D3) peaked at ${p1(H.d3[0])} on ${DY(H.d3[1])}.` : ""}</li>`}
<li>The longest stretch with some drought in the state ran ${n0(H.run[0])} weeks, from ${DY(H.run[1])} ${H.run[2] === H.to ? `through at least ${DY(H.run[2])}` : `to ${DY(H.run[2])}`}.</li>
<li>By yearly average, the driest years were ${list(H.top.map(([y, a]) => `${y} (${a}%)`))}.</li></ul>`;
  const note = NOTES[s.c];
  const farm = `<p>${esc(note.d)}</p><p>${d1 >= 20 ? `With ${pc(d1)} of the state in drought, it pays to count hay early and check pond and well levels before turning cattle out.` : `With little drought on the map right now, this is a good time to compare hay prices and restock before the next dry spell.`} Drought moves markets too. Ranchers short of grass sell calves and cows sooner, and hay gets dearer where it cannot be grown.</p>`;
  const chartRows = [...rows].reverse();
  const yr52 = rows.slice(0, 52), a52 = sum(yr52.map((r) => Lv(r, 1))) / yr52.length, hi52 = yr52.reduce((a, r) => (Lv(r, 1) > Lv(a, 1) ? r : a)), lo52 = yr52.reduce((a, r) => (Lv(r, 1) < Lv(a, 1) ? r : a)), half52 = yr52.filter((r) => Lv(r, 1) >= 50).length;
  const trendP = Lv(hi52, 1) === 0 ? `<p>${N} had no drought on any of the last ${yr52.length} weekly maps. The long-run average is ${H.avg}% of the state.</p>` : `<p>Over the last ${yr52.length} weekly maps, the ${N} drought monitor put an average of ${p1(a52)} of the state in drought, against ${H.avg}% since 2000. The most was ${p1(Lv(hi52, 1))} on ${DY(hi52[0])} and the least ${p1(Lv(lo52, 1))} on ${DY(lo52[0])}. ${half52 ? `Drought covered at least half of the state in ${plural(half52, "week")} of the year.` : "It never reached half of the state."}</p>`;
  const nb = s.nb.map((c) => ST[c]).map((x) => [link(`${DROUGHT}${x.slug}/`, x.name), p1(Lv(usdm.s[x.c][0], 1)), p1(Lv(usdm.s[x.c][0], 3)), p1(Lv(usdm.s[x.c][1] || usdm.s[x.c][0], 1))]);
  const qs = [
    [`Is ${N} in a drought right now?`, answer],
    [`How long has ${N} been in a drought?`, d1 > 0 ? (whole ? `Some part of ${N} has been in drought for more than a year. ${H.cur ? `The current stretch began with the map of ${DY(H.cur)}.` : ""}` : `Some part of ${N} has been in drought for ${plural(run, "week")} in a row, since the map of ${DY(rows[run - 1][0])}.`) : `${N} has no drought at the moment. ${rows.some((r) => Lv(r, 1) > 0) ? `The last map with any drought in the state was dated ${DY(rows.find((r) => Lv(r, 1) > 0)[0])}.` : "It has been drought free on every map of the past year."}`],
    [`Which part of ${N} is driest?`, top.length ? `On the latest map, ${names(top, 4)} ${top.length === 1 ? "has" : "have"} the most severe conditions. The table on this page lists every ${unit}.` : `No ${unit} stands out on the latest map. None has drought or abnormal dryness.`],
    [`When is the ${k} updated?`, `Once a week. Each map is dated Tuesday and comes out on Thursday morning. This page is rebuilt the same day. The map shown here is dated ${DY(d)}.`],
  ];
  const blocks = [
    ["map", `${K} by ${unit}`, map],
    ["now", `How much of ${N} is in drought?`, prose(nowP.join("")) + droughtTable(rows)],
    ["trend", "Drought over the past year", prose(trendP) + lineChart("dc", `${N} land in drought, % of area`, chartRows.map((r) => D(r[0])), [["In drought (D1+)", chartRows.map((r) => Lv(r, 1))], ["Extreme or worse (D3+)", chartRows.map((r) => Lv(r, 3))]], { prefix: "", dec: 1, range: [0, 100], note: "Weekly U.S. Drought Monitor maps. Percent of the state's land area." })],
    ["counties", `Driest ${units} in ${N}`, countyHtml],
    ["history", `${N} drought history since 2000`, prose(histP)],
    ["farm", `What drought means for ${N} farms and ranches`, prose(farm)],
    ["lfp", `USDA drought payments in ${N}`, lfpBlock(N, C, units, d)],
    ["near", "Drought in neighboring states", nb.length ? tbl(["STATE", "IN DROUGHT (D1+)", "EXTREME+ (D3+)", "LAST WEEK (D1+)"], nb, { foot: `Share of land area on the map of ${D(d)}.` }) : ""],
    ["levels", "What D0 to D4 mean", prose(`<p>Experts who draw the map weigh rain, soil moisture, streams, snowpack, crop conditions and reports from people on the ground. D0 is a warning and not yet drought. Our guide on ${link("/learn/soil-weather/what-is-a-drought/", "what a drought is")} covers the types and causes.</p>`) + prose("<ul>" + [["D0", "Abnormally dry", "slower pasture and crop growth"], ["D1", "Moderate drought", "some damage to crops and pasture, low ponds and wells"], ["D2", "Severe drought", "crop or pasture losses are likely"], ["D3", "Extreme drought", "major crop and pasture losses"], ["D4", "Exceptional drought", "widespread losses and water emergencies"]].map(([c, t, e], i) => `<li><i class="wd d${i}"></i><b>${c} ${t}:</b> ${e}</li>`).join("") + "</ul>")],
    ["faq", "Questions", faq(qs)],
    ["related", `More on ${N} weather and prices`, relList([[`${RAIN}${s.slug}/`, `${N} rainfall totals`], [DROUGHT, "Drought monitor for all 50 states"], soilLink(s), ...stateLinks(s, paths), ...cityLinks(s, 8), ["/learn/farm-costs/what-is-crop-insurance/", "What crop insurance covers"]])],
    ["sources", "Sources and method", prose(`<p>${CREDIT} BarnTicker is not part of the Drought Monitor. We take the weekly state and county figures, draw the map and work out the comparisons.</p><p>Climate background: ${out(climate(s), `NOAA State Climate Summary for ${N}`)}. History covers maps through ${DY(H.to)}. Disaster programs that use these maps set their own rules, so check with your USDA Service Center before you rely on a level.</p>`)],
  ];
  const cr = [["Home", "/"], ["Drought monitor", DROUGHT], [N, path]];
  const heroHtml = hero({ cr, kick: `${s.c} · WEEKLY DROUGHT MAP`, h1: K, em: `map of ${D(d)}`.replace(/^map of/, /Map$/.test(K) ? "for" : "map of"), lede,
    upd: `<span>Map dated <b>${DY(d)}</b></span><span>Data: U.S. Drought Monitor</span>`,
    factsHtml: facts([["IN DROUGHT, D1+", pc(d1).replace("under ", "&lt;"), `${pc(Lv(prev, 1))} last week`, true], ["ABNORMALLY DRY, D0+", pc(d0).replace("under ", "&lt;"), "includes drought", false], ["EXTREME, D3+", pc(d3).replace("under ", "&lt;"), "of the state", false], [`${units.length > 10 ? "AREAS" : units.toUpperCase()} IN DROUGHT`, `${inD.length}`, `of ${C.length}, by at least half`, false]]) });
  return shell({ path, kind: "drought", st: s.c, kw, cr, heroHtml, blocks, qs, strip, last: d,
    data: { name: `${N} drought by ${unit}`, description: `Share of ${N} and of each ${unit} in each U.S. Drought Monitor level, weekly.`, place: N, from: rows.at(-1)[0], based: USDM },
    title: fit([`${K}: ${D(d)} Map by ${unit === "county" ? "County" : unit === "parish" ? "Parish" : "Area"}`, `${K}: ${D(d)} Map`, K], 60),
    desc: fit([`${K} for ${DY(d)}: ${d1 > 0 ? pc(d1) : "none"} of the state is in drought. See the ${unit} map, the driest ${units}, the one-year trend and history since 2000.`, `${K} for ${DY(d)}: ${d1 > 0 ? pc(d1) : "none"} of the state is in drought. See the ${unit} map, the driest areas and the one-year trend.`, `${K} for ${DY(d)}: ${d1 > 0 ? pc(d1) : "none"} is in drought. Map by ${unit}, trend and history.`], 160) });
}
// States that have their own hay price page on this site.
const HAY = new Set(["AL", "AZ", "CA", "CO", "IA", "ID", "KS", "MO", "MT", "NE", "NM", "NV", "OK", "OR", "SD", "TN", "TX", "UT", "WA", "WY"]);
export const hasHay = (s) => HAY.has(s.c);

export function usMap(id, title, desc, geo, base, cls, tip, legend, note, linked = () => true) {
  const shapes = CODES.map((c) => { const p = `<path class="${cls(c)}" d="${geo.us[c]}"><title>${ST[c].name}: ${tip(c)}</title></path>`; return linked(c) ? `<a href="${base}${ST[c].slug}/" aria-label="${ST[c].name}">${p}</a>` : p; }).join("");
  return mapFig(id, title, desc, 600, 380, shapes, legend, note);
}

export function renderDroughtHub({ usdm, geo, strip }) {
  const path = DROUGHT, us = usdm.us, cur = us[0], prev = us[1] || cur, d = cur[0], kw = kwFor(path, "us drought monitor map");
  const S = CODES.map((c) => ({ s: ST[c], r: usdm.s[c][0], p: usdm.s[c][1] || usdm.s[c][0] })).sort((a, b) => Lv(b.r, 1) - Lv(a.r, 1) || Lv(b.r, 3) - Lv(a.r, 3));
  const full = S.filter((x) => Lv(x.r, 1) >= 50), free = S.filter((x) => Lv(x.r, 1) === 0), bad = [...S].sort((a, b) => Lv(b.r, 3) - Lv(a.r, 3)).slice(0, 5);
  const jump = [...S].sort((a, b) => Lv(b.r, 1) - Lv(b.p, 1) - (Lv(a.r, 1) - Lv(a.p, 1)));
  const up = jump[0], dn = jump.at(-1);
  const band = (v) => (v === 0 ? "dn" : v < 10 ? "b1" : v < 25 ? "b2" : v < 50 ? "b3" : v < 75 ? "b4" : "b5");
  const a = nearest(us, plus(d, -364)), b = nearest(us, plus(d, -91));
  const answer = `${p1(Lv(cur, 1))} of the lower 48 states is in drought (D1 or worse) on the map dated ${DY(d)}, ${move(Lv(cur, 1) - Lv(prev, 1))} the week before.`;
  const qs = [
    ["How much of the U.S. is in drought?", answer],
    ["Which states are in the worst drought?", `By share of land in extreme or exceptional drought (D3 and D4), the worst on this map are ${list(bad.filter((x) => Lv(x.r, 3) > 0).map((x) => `${x.s.name} (${p1(Lv(x.r, 3))})`))}.`],
    ["Which states have no drought?", free.length ? `${list(free.map((x) => x.s.name))} ${free.length === 1 ? "has" : "have"} no drought on the map of ${DY(d)}.` : `None. Every state has at least some drought on the map of ${DY(d)}.`],
    ["When does the Drought Monitor map come out?", "Every Thursday morning. It is dated the Tuesday of that week, because that is the cutoff for the data."],
  ];
  const table = tbl(["STATE", "D0+", "D1+", "D3+", "D1+ CHANGE"], S.map(({ s, r, p }) => { const c = Lv(r, 1) - Lv(p, 1); return [link(`${path}${s.slug}/`, s.name), p1(Lv(r, 0)), p1(Lv(r, 1)), p1(Lv(r, 3)), [Math.abs(c) < 0.05 ? "steady" : `${c > 0 ? "▲" : "▼"} ${Math.abs(c).toFixed(1)}`, "chg"]]; }),
    { foot: "Share of each state's land, %. D0+ is abnormally dry or worse, D1+ is in drought, D3+ is extreme or exceptional. Change is in points since last week." });
  const chart = [...us].reverse();
  const blocks = [
    ["map", "US drought monitor map by state", usMap("um", `Share of each state in drought, ${DY(d)}`, `${full.length} states have at least half of their land in drought.`, geo, path, (c) => band(Lv(usdm.s[c][0], 1)), (c) => `${p1(Lv(usdm.s[c][0], 1))} in drought`,
      [["dn", "None"], ["b1", "Under 10%"], ["b2", "10 to 25%"], ["b3", "25 to 50%"], ["b4", "50 to 75%"], ["b5", "75% or more"]], `Color shows how much of the state is in drought (D1 or worse). Tap a state for its county map. Drawn by BarnTicker from Drought Monitor data.`)],
    ["now", "How much of the country is in drought", prose(`<p>${answer} ${full.length} states have drought on at least half of their land${free.length ? `, and ${free.length} ${free.length === 1 ? "has" : "have"} none` : ""}. ${a && b ? `Three months ago the national figure was ${p1(Lv(b, 1))}, and a year ago ${p1(Lv(a, 1))}.` : ""}</p><p>${Lv(up.r, 1) - Lv(up.p, 1) >= 1 ? `The biggest increase this week was in ${link(`${path}${up.s.slug}/`, up.s.name)}, up ${(Lv(up.r, 1) - Lv(up.p, 1)).toFixed(1)} points.` : "No state got noticeably drier this week."} ${Lv(dn.p, 1) - Lv(dn.r, 1) >= 1 ? `The biggest improvement was in ${link(`${path}${dn.s.slug}/`, dn.s.name)}, down ${(Lv(dn.p, 1) - Lv(dn.r, 1)).toFixed(1)} points.` : "No state improved by much either."}</p>`) + droughtTable(us)],
    ["states", "Drought monitor by state", table, "Driest first. Each state page has a county map, the past year and history since 2000."],
    ["trend", "U.S. drought over the past year", lineChart("uc", "Lower 48 land in drought, % of area", chart.map((r) => D(r[0])), [["In drought (D1+)", chart.map((r) => Lv(r, 1))], ["Extreme or worse (D3+)", chart.map((r) => Lv(r, 3))]], { prefix: "", dec: 1, range: [0, 100], note: "Weekly maps, lower 48 states." })],
    ["read", "How to read the drought map", prose(`<p>There are five colors. D0 means abnormally dry and is a warning. D1 to D4 are drought, from moderate to exceptional. A state can show several levels at once, so the most useful number is the share of land at each level. Read ${link("/learn/soil-weather/what-is-a-drought/", "what a drought is")} for the types of drought and how they start.</p><p>For farms, the map is more than background. USDA uses it to decide which counties qualify for the ${out("https://www.fsa.usda.gov/resources/disaster-recovery/livestock-forage-disaster-program-lfp", "Livestock Forage Disaster Program")}, which pays part of the cost of lost grazing. It also explains a good deal of what happens to ${link("/hay-prices/", "hay prices")} and to the number of cows at ${link("/livestock-auctions/", "sale barns")}.</p>`)],
    ["lfp", "Drought levels that open USDA grazing payments", prose(`<p>Under the ${out(LFP, "Livestock Forage Disaster Program")}, the worst level anywhere in a county during its grazing season sets how many monthly payments a rancher there can get. USDA cut the D2 wait from eight weeks to four in July 2026. Each state page lists the counties at each level.</p>`) + tbl(["LEVEL IN THE COUNTY", "MONTHLY PAYMENTS"], [["D2 for 4 weeks in a row", "1"], ["D2 for 7 weeks out of 8", "2"], ["D3 at any time", "3"], ["D3 for 4 weeks, or D4 at any time", "4"], ["D4 for 4 weeks, in a row or not", "5"]], { cls: "", foot: "Farm Service Agency, read December 29, 2026. Applications are due March 1 of the year after the loss." })],
    ["faq", "Questions", faq(qs)],
    ["related", "Rain, soil and price pages", relList([[RAIN, "Rainfall totals by state"], [SOIL, "Soil temperature map"], ["/learn/soil-weather/average-rainfall-by-state/", "Average rainfall by state"], ["/hay-prices/", "Hay prices by state"], ["/cattle-prices/", "Cattle prices by state"]])],
    ["sources", "Sources and method", prose(`<p>${CREDIT} BarnTicker is not part of the Drought Monitor. Figures are the weekly percent-of-area statistics for each state.</p>`)],
  ];
  const cr = [["Home", "/"], ["Drought monitor", path]];
  const heroHtml = hero({ cr, kick: "ALL 50 STATES · UPDATED EVERY THURSDAY", h1: "US Drought Monitor map", em: "by state", lede: `This week's US drought monitor map shows ${p1(Lv(cur, 1))} of the lower 48 states in drought. Pick a state for its county map, its driest counties and how this year compares.`,
    upd: `<span>Map dated <b>${DY(d)}</b></span><span>Data: U.S. Drought Monitor</span>`,
    factsHtml: facts([["LOWER 48 IN DROUGHT", pc(Lv(cur, 1)), `${pc(Lv(prev, 1))} last week`, true], ["EXTREME OR WORSE", pc(Lv(cur, 3)), "of the lower 48", false], ["STATES OVER HALF DRY", String(full.length), "D1 or worse", false], ["STATES WITH NONE", String(free.length), "no drought at all", false]]) });
  return shell({ path, kind: "hub_drought", st: "", kw, cr, heroHtml, blocks, qs, strip, last: d, data: { name: "U.S. drought by state", description: "Share of each state in each U.S. Drought Monitor level, weekly.", place: "United States", from: us.at(-1)[0], based: USDM }, title: `US Drought Monitor Map by State: ${D(d)}`,
    desc: `US drought monitor map for ${DY(d)}: ${pc(Lv(cur, 1))} of the lower 48 is in drought. Compare all 50 states and open a county map for yours.` });
}

// ---------- rain ----------

export const cell = (v) => (v == null ? "–" : v === 0.001 ? "T" : v.toFixed(2));
export const diff = (v, n) => { if (v == null || n == null) return "–"; const x = v - n; return [`${x >= 0 ? "+" : "−"}${Math.abs(x).toFixed(1)}`, "chg"]; };
const ratio = (x) => (x && x[4] != null && x[5] > 0 ? (x[4] / x[5]) * 100 : null);
const rband = (r) => (r == null ? "rx" : r < 70 ? "r0" : r < 90 ? "r1" : r < 110 ? "r2" : r < 130 ? "r3" : "r4");
const RKEY = [["r0", "Under 70%"], ["r1", "70 to 90%"], ["r2", "90 to 110%"], ["r3", "110 to 130%"], ["r4", "130% or more"], ["rx", "No total"]];
export const sum = (a) => a.reduce((x, y) => x + y, 0);

export function renderRain(s, { rain, stations, geo, usdm, strip, paths }) {
  const path = `${RAIN}${s.slug}/`, N = s.name, d = rain.d, g = geo.states[s.c], kw = kwFor(path, `${N.toLowerCase()} rainfall totals`);
  const K = `${N} Rainfall Totals`, k = `${N} rainfall totals`;
  const S = stations[s.c].map(([id, name, x, y, since, norm, rec, ext]) => ({ id, name, x, y, since, norm, rec, ext, v: rain.v[id] || [null, null, null, null, null, null], ann: sum(norm) }));
  const lead = S[0], A = [...S].sort((a, b) => (a.name < b.name ? -1 : 1));
  const best = (i) => S.filter((x) => x.v[i] != null).sort((a, b) => b.v[i] - a.v[i]);
  const day = best(0), wk = best(1), m30 = best(2), ytd = best(4), rs = S.map((x) => ratio(x.v)).filter((x) => x != null);
  const wetDay = day.filter((x) => x.v[0] >= 0.01), mr = rs.length ? med(rs) : null, below = rs.filter((x) => x < 100).length;
  const y = d.slice(0, 4);
  const dayS = wetDay.length ? `${wetDay[0].name} had the most rain on ${D(d)}, with ${inch(wetDay[0].v[0])}` : `None of the ${S.length} stations measured rain on ${D(d)}`;
  const wkS = wk.length && wk[0].v[1] >= 0.01 ? `Over the past 7 days the highest total was ${inch(wk[0].v[1])} at ${wk[0].name}` : "No station has had measurable rain in the past 7 days";
  const yrS = mr != null ? (mr >= 110 ? `wetter than normal, with a typical station at ${Math.round(mr)}% of normal` : mr <= 90 ? `drier than normal, with a typical station at ${Math.round(mr)}% of normal` : `close to normal, with a typical station at ${Math.round(mr)}% of normal`) : "";
  const legend = RKEY.filter(([c]) => c !== "rx" || S.some((x) => ratio(x.v) == null));
  const shapes = `<g class="base">${g.c.map((c) => `<path d="${c[2]}"/>`).join("")}</g>` + S.map((x) => { const r = ratio(x.v); return `<circle class="${rband(r)}" cx="${x.x}" cy="${x.y}" r="9"><title>${esc(x.name)}: ${x.v[4] == null ? "no total" : `${x.v[4].toFixed(1)} in since Jan 1, ${Math.round(r)}% of normal`}</title></circle>`; }).join("");
  const wet = [...S].sort((a, b) => b.ann - a.ann), dry = wet.at(-1), top = wet[0];
  const lm = lead.norm.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
  const recs = S.filter((x) => x.rec).sort((a, b) => b.rec[0] - a.rec[0]).slice(0, 10);
  const dr = usdm ? usdm.s[s.c][0] : null;
  const ytdT = ytd.length ? ytd[0] : null;
  const p = [`<p>${dayS}. ${wkS}.</p>`, `<p>Since January 1, ${N} has been ${yrS}. ${below ? `${below === rs.length ? `All ${below}` : `${below} of ${rs.length}`} stations are below their 1991 to 2020 average for the date` : "Every station is at or above its 1991 to 2020 average for the date"}${ytdT ? `, and ${esc(ytdT.name)} has the biggest total so far at ${inch(ytdT.v[4])}` : ""}. ${dr ? `${pc(Lv(dr, 1))[0].toUpperCase() + pc(Lv(dr, 1)).slice(1)} of the state is in drought on the latest ${link(`${DROUGHT}${s.slug}/`, `${N} drought map`)}.` : ""}</p>`];
  const winter = [11, 0, 1, 2].includes(at(d).getUTCMonth()) && !["FL", "HI"].includes(s.c);
  const table = tbl(["STATION", `${D(d).toUpperCase()}<br><small>24 hours</small>`, "7 DAYS", "30 DAYS", `${MON[at(d).getUTCMonth()].toUpperCase()} SO FAR`, `${y} SO FAR`, "VS NORMAL"], A.map((x) => [esc(x.name), cell(x.v[0]), cell(x.v[1]), cell(x.v[2]), cell(x.v[3]), cell(x.v[4]), diff(x.v[4], x.v[5])]),
    { foot: `Inches, through ${DY(d)}. T is a trace, too little to measure. A dash means days are missing. Normal is the 1991 to 2020 average for January 1 to ${D(d)}.${winter ? " Snow is counted as the water it melts to." : ""}` });
  const note = NOTES[s.c];
  const qs = [
    [`How much rain did ${N} get in the last 24 hours?`, `${dayS}${wetDay.length > 1 ? `. ${wetDay.length} of ${S.length} stations measured at least 0.01 inch` : ""}. Totals cover the calendar day and are updated the next morning.`],
    [`How much rain has ${lead.name.replace(/ \(.*/, "")} had this year?`, lead.v[4] != null ? `${inch(lead.v[4])} from January 1 to ${DY(d)}. Normal for that period is ${inch(lead.v[5])}, so ${lead.name.replace(/ \(.*/, "")} is ${Math.abs(lead.v[4] - lead.v[5]).toFixed(1)} inches ${lead.v[4] >= lead.v[5] ? "above" : "below"} normal.` : `The station is missing too many days this year for a fair total. In a normal year it gets ${inch(lead.ann)}.`],
    [`What is the wettest month in ${N}?`, `In ${lead.name.replace(/ \(.*/, "")} it is ${MONTH[lm[0][1]]}, with ${inch(lm[0][0])} in a normal year. ${MONTH[lm[11][1]]} is the driest, with ${inch(lm[11][0])}. Other parts of the state can differ, so check the monthly table.`],
    [`Where does ${N} get the most rain?`, `Among the stations on this page, ${esc(top.name)} is the wettest with ${top.ann.toFixed(1)} inches in a normal year. ${esc(dry.name)} is the driest with ${dry.ann.toFixed(1)}. Mountains and other high ground between stations can be wetter.`],
  ];
  const nb = s.nb.map((c) => ST[c]).map((x) => { const v = stations[x.c], r = v.map((z) => ratio(rain.v[z[0]])).filter((z) => z != null), w = v.map((z) => (rain.v[z[0]] || [])[1]).filter((z) => z != null); return [link(`${RAIN}${x.slug}/`, x.name), w.length ? cell(med(w)) : "–", w.length ? cell(Math.max(...w)) : "–", r.length ? `${Math.round(med(r))}%` : "–"]; });
  // The last 30 days against the usual, and what the growing season brings.
  const n30 = S.filter((x) => x.v[2] != null).map((x) => ({ n: x.name, v: x.v[2], u: normal30(x.norm, d) })).filter((x) => x.u >= 0.3).map((x) => ({ ...x, r: (x.v / x.u) * 100 })).sort((a, b) => b.r - a.r);
  if (n30.length >= 3) { const m = med(n30.map((x) => x.r)), hi = n30[0], lo = n30.at(-1); p.push(`<p>Over the last 30 days a typical ${N} station had ${Math.round(m)}% of its usual rain. ${esc(hi.n)} did best against normal with ${inch(hi.v)}, where about ${hi.u.toFixed(1)} is usual. ${esc(lo.n)} was at the other end with ${inch(lo.v)} against ${lo.u.toFixed(1)}.</p>`); }
  const gs = S.map((x) => ({ x, g: growing(x.norm) })).sort((a, b) => b.g - a.g), gm = med(gs.map((z) => z.g)), gw = gs[0], gd = gs.at(-1), gshare = med(gs.map((z) => (z.g / z.x.ann) * 100));
  const seasonHtml = prose(`<p>From April to September a typical ${N} station gets ${gm.toFixed(1)} inches, or ${Math.round(gshare)}% of its yearly total. The range runs from ${gd.g.toFixed(1)} inches at ${esc(gd.x.name)} to ${gw.g.toFixed(1)} at ${esc(gw.x.name)}. ${["AK", "HI"].includes(s.c) ? "" : cornS(gm)}</p><p>Alfalfa needs 4 to 7 inches of water for each ton of hay. If all of the April to September rain reached the roots, the middle station would have enough for ${tons(gm)} ton${tons(gm) === "1" || tons(gm) === "under 1" ? "" : "s"} an acre. Real fields get less, because part of every hard rain runs off.</p>`)
    + tbl(["STATION", "APR TO SEP", "SHARE OF YEAR", "DRIEST MONTH, APR TO SEP", "HAY IT COULD GROW, TONS/ACRE"], gs.map(({ x, g }) => { const z = x.norm.slice(3, 9), i = z.indexOf(Math.min(...z)); return [esc(x.name), `${g.toFixed(1)} in`, `${Math.round((g / x.ann) * 100)}%`, `${MON[i + 3]} (${z[i].toFixed(1)})`, tons(g)]; }), { foot: `1991 to 2020 normals. Tons are rain divided by 7 and by 4 inches a ton, rounded down: a ceiling set by water, before soil, heat and cutting schedule. ${CROP_SRC}` });
  const blocks = [
    ["totals", `${k} by station`, prose(p.join("")) + table],
    ["map", `Rain so far in ${y}, compared with normal`, mapFig("rm", `${N} rainfall since January 1 as a share of normal`, `${rs.length} stations with a full record this year.`, g.w, g.h, shapes, legend, `Each dot is a weather station. Color shows ${y} rain through ${D(d)} as a share of its 1991 to 2020 normal.`)],
    ["months", `Average rainfall by month`, prose(`<p>${lead.name.replace(/ \(.*/, "")} gets ${inch(lead.ann)} in a normal year. ${MONTH[lm[0][1]]} is its wettest month and ${MONTH[lm[11][1]]} its driest. The wettest and driest stations here are ${esc(top.name)} at ${top.ann.toFixed(1)} inches and ${esc(dry.name)} at ${dry.ann.toFixed(1)}.</p>`)
      + `<p class="note" style="margin:0 0 8px">Normal inches per month, ${esc(lead.name)}</p>` + cols(MON, lead.norm, { fmt: (v) => v.toFixed(1), hi: lm[0][1] })
      + tbl(["STATION", ...MON.map((m) => m.toUpperCase()), "YEAR"], A.map((x) => [esc(x.name), ...x.norm.map((v) => v.toFixed(1)), `<b>${x.ann.toFixed(1)}</b>`]), { foot: "1991 to 2020 averages in inches, NOAA U.S. Climate Normals." })],
    ["climate", `Where and when it rains in ${N}`, prose(`<p>${esc(note.r)}</p><p>State averages hide a lot. A thunderstorm can leave an inch on one farm and nothing two miles away, so the only total that counts for a field is the one from a gauge in it. We explain ${link("/learn/soil-weather/how-to-measure-rainfall/", "how to measure rainfall")} and how ${N} compares with other states in ${link("/learn/soil-weather/average-rainfall-by-state/", "average rainfall by state")}.</p>`)],
    ["season", `Growing season rain in ${N}`, seasonHtml],
    ["records", "Heaviest one-day rain on record", recs.length ? tbl(["STATION", "MOST IN ONE DAY", "DATE", "WETTEST YEAR", "DRIEST YEAR", "DATA SINCE"], recs.map((x) => [esc(x.name), `${x.rec[0].toFixed(2)} in`, DY(x.rec[1]), x.ext ? `${x.ext[0][0]} (${x.ext[0][1].toFixed(1)})` : "–", x.ext ? `${x.ext[1][0]} (${x.ext[1][1].toFixed(1)})` : "–", String(x.since)]), { foot: "Station records through December 25, 2026, in inches. Stations that opened after 1995 are left out. Some records join more than one site in the same town." }) : ""],
    ...(CITIES[s.c] ? [["cities", `Rainfall totals by city in ${N}`, relList(CITIES[s.c].map(([z, t]) => [`${path}${z}/`, `${t} rainfall totals`])), "Daily totals from more stations around each city, with records."]] : []),
    ["near", "Rain in neighboring states", nb.length ? tbl(["STATE", "7 DAYS, TYPICAL", "7 DAYS, MOST", `${y} VS NORMAL`], nb, { foot: "Typical is the middle station in each state. Inches, and percent of normal since January 1." }) : ""],
    ["faq", "Questions", faq(qs)],
    ["related", `More on ${N} weather and prices`, relList([[`${DROUGHT}${s.slug}/`, `${N} drought monitor`, dr ? `${pc(Lv(dr, 1)).replace("under ", "&lt;")} in drought` : ""], [RAIN, "Rainfall totals for all 50 states"], soilLink(s), ["/learn/soil-weather/how-to-measure-soil-moisture/", "How to measure soil moisture"], ...stateLinks(s, paths)])],
    ["sources", "Sources and method", prose(`<p>Daily totals, normals and records come from National Weather Service and cooperative stations through the ${out("https://www.rcc-acis.org/", "Applied Climate Information System")} of NOAA's Regional Climate Centers. Recent values are preliminary and can be corrected. We use ${S.length} stations spread over ${N} and leave out a total when too many days are missing.</p><p>Climate background: ${out(climate(s), `NOAA State Climate Summary for ${N}`)}.</p>`)],
  ];
  const cr = [["Home", "/"], ["Rainfall totals", RAIN], [N, path]];
  const heroHtml = hero({ cr, kick: `${s.c} · ${S.length} STATIONS · DAILY`, h1: K, em: `through ${D(d)}`, lede: `${k} for the last 24 hours, 7 days, 30 days and the year, at ${S.length} weather stations. ${dayS}.`,
    upd: `<span>Through <b>${DY(d)}</b></span><span>Data: NOAA Regional Climate Centers</span>`,
    factsHtml: facts([[`MOST ON ${D(d).toUpperCase()}`, wetDay.length ? wetDay[0].v[0].toFixed(2) : "0", wetDay.length ? `in, ${esc(wetDay[0].name)}` : "in, dry statewide", true], ["MOST IN 7 DAYS", wk.length ? cell(wk[0].v[1]) : "–", wk.length && wk[0].v[1] > 0 ? `in, ${esc(wk[0].name)}` : "in", false], [`${y} VS NORMAL`, mr != null ? `${Math.round(mr)}%` : "–", "typical station", false], ["BELOW NORMAL", `${below}`, `of ${rs.length} stations`, false]]) });
  return shell({ path, kind: "rain", st: s.c, kw, cr, heroHtml, blocks, qs, strip, last: d,
    data: { name: `${N} daily rainfall totals`, description: `Rain at ${S.length} ${N} stations for the last 24 hours, 7 days, 30 days and the year, with 1991 to 2020 normals.`, place: N, from: `${y}-01-01`, based: "https://www.rcc-acis.org/" },
    title: fit([`${K}: Last 24 Hours, 7 Days and ${y}`, `${K}: 24 Hours, 7 Days, ${y}`, `${K}: ${D(d)}`, K], 60),
    desc: fit([`${K} for the last 24 hours, 7 days, 30 days and ${y} so far at ${S.length} stations, with normals by month and record one-day rain.`, `${K} for the last 24 hours, 7 days and ${y} at ${S.length} stations, with normals and records.`], 160) });
}

export function renderRainHub({ rain, stations, geo, strip }) {
  const path = RAIN, d = rain.d, y = d.slice(0, 4), kw = kwFor(path, "rainfall totals by state");
  const S = CODES.map((c) => { const L = stations[c].map((z) => ({ n: z[1], v: rain.v[z[0]] || [], ann: sum(z[5]) })); const g = (i) => L.filter((z) => z.v[i] != null); const w = g(1).sort((a, b) => b.v[1] - a.v[1]), dd = g(0).sort((a, b) => b.v[0] - a.v[0]), r = L.map((z) => (z.v.length ? ratio(z.v) : null)).filter((z) => z != null); return { s: ST[c], w: w[0], wm: w.length ? med(w.map((z) => z.v[1])) : null, day: dd[0], r: r.length ? med(r) : null }; });
  const R = Object.fromEntries(S.map((x) => [x.s.c, x.r]));
  const dayTop = S.filter((x) => x.day).sort((a, b) => b.day.v[0] - a.day.v[0]).slice(0, 10), wkTop = S.filter((x) => x.w).sort((a, b) => b.w.v[1] - a.w.v[1]);
  const wetY = S.filter((x) => x.r != null).sort((a, b) => b.r - a.r), n = Object.keys(rain.v).length;
  const wetter = wetY.filter((x) => x.r >= 110).length, drier = wetY.filter((x) => x.r <= 90).length;
  const lnk = (x) => link(`${path}${x.s.slug}/`, x.s.name);
  const qs = [
    ["Which state had the most rain in the last 24 hours?", `The highest total among our stations on ${DY(d)} was ${inch(dayTop[0].day.v[0])} at ${esc(dayTop[0].day.n)}, ${dayTop[0].s.name}.`],
    ["Which states are wettest this year compared with normal?", `${list(wetY.slice(0, 3).map((x) => `${x.s.name} (${Math.round(x.r)}% of normal)`))}. The driest against normal are ${list(wetY.slice(-3).reverse().map((x) => `${x.s.name} (${Math.round(x.r)}%)`))}.`],
    ["Can I look up rainfall totals by zip code?", "Not on this page. Find the nearest station on your state's page. For a field, a gauge on the spot is more accurate than any station a few miles off."],
    ["Does snow count in rainfall totals?", "Yes. Stations melt the snow and report the water, so these are totals for all precipitation."],
  ];
  const blocks = [
    ["map", `${y} rainfall compared with normal`, usMap("urm", `Rain since January 1 as a share of normal, through ${DY(d)}`, `${wetter} states are at 110% of normal or more, ${drier} at 90% or less.`, geo, path, (c) => rband(R[c]), (c) => (R[c] == null ? "no total" : `${Math.round(R[c])}% of normal`), RKEY.slice(0, 5), "The middle station of each state, compared with its 1991 to 2020 normal. Tap a state for its stations.")],
    ["states", "Rainfall totals by state", tbl(["STATE", "7 DAYS, TYPICAL", "7 DAYS, MOST", "WHERE", `${y} VS NORMAL`], S.map((x) => [lnk(x), x.wm == null ? "–" : cell(x.wm), x.w ? cell(x.w.v[1]) : "–", x.w && x.w.v[1] > 0 ? esc(x.w.n) : "–", x.r == null ? "–" : `${Math.round(x.r)}%`]), { foot: `Inches through ${DY(d)}. Typical is the middle station.` }), "Each state page lists every station for 24 hours, 7 days, 30 days, the month and the year."],
    ["cities", "Rainfall totals by city", relList(CODES.filter((c) => CITIES[c]).flatMap((c) => CITIES[c].map(([z, t]) => [`${path}${ST[c].slug}/${z}/`, `${t}, ${c}`]))), "Each city page has the last 24 hours, 30 days of daily rain, normals and records."],
    ["day", `Most rain on ${D(d)}`, tbl(["STATE", "INCHES", "STATION"], dayTop.filter((x) => x.day.v[0] >= 0.01).map((x) => [lnk(x), cell(x.day.v[0]), esc(x.day.n)]), { cls: "minw" }), "The top station in each of the ten wettest states."],
    ["now", "How the year is going", prose(`<p>${wetter} states are running at least 10% wetter than normal in ${y} and ${drier} at least 10% drier. The highest 7-day total is ${inch(wkTop[0].w.v[1])} at ${esc(wkTop[0].w.n)}, ${wkTop[0].s.name}.</p><p>Rain against normal is only half of the picture for a farm. Timing, heat and what was already in the soil decide whether a crop feels it. The ${link(DROUGHT, "drought monitor by state")} puts those together each week. For long-term numbers, see ${link("/learn/soil-weather/average-rainfall-by-state/", "average rainfall by state")}.</p>`)],
    ["read", "How to read the totals", prose(`<p>A day's total runs from midnight to midnight and shows up here the next morning. One inch of rain on one acre is about 27,154 gallons of water, a figure the ${out("https://www.usgs.gov/special-topics/water-science-school/science/rain-and-precipitation", "U.S. Geological Survey")} also uses. An inch in a slow soaker does more for a field than an inch in twenty minutes, because fast rain runs off.</p><p>If you want your own numbers, our guide shows ${link("/learn/soil-weather/how-to-measure-rainfall/", "how to measure rainfall")} with a simple gauge.</p>`)],
    ["faq", "Questions", faq(qs)],
    ["related", "Drought, soil and price pages", relList([[DROUGHT, "US drought monitor map by state"], [SOIL, "Soil temperature map"], ["/learn/soil-weather/soil-temperature-for-planting/", "Soil temperature for planting"], ["/hay-prices/", "Hay prices by state"], ["/grain-prices/", "Grain prices by state"]])],
    ["sources", "Sources and method", prose(`<p>Daily totals and 1991 to 2020 normals from National Weather Service and cooperative stations, through the ${out("https://www.rcc-acis.org/", "Applied Climate Information System")} of NOAA's Regional Climate Centers. We track ${n0(n)} stations in all 50 states. Recent values are preliminary.</p>`)],
  ];
  const cr = [["Home", "/"], ["Rainfall totals", path]];
  const heroHtml = hero({ cr, kick: `${n0(n)} STATIONS · ALL 50 STATES · DAILY`, h1: "Rainfall totals by state", em: `through ${D(d)}`, lede: `Rainfall totals by state for the last day, week and year, from ${n0(n)} weather stations. ${dayTop[0].day.v[0] >= 0.01 ? `${dayTop[0].day.n}, ${dayTop[0].s.name}, had the most rain on ${D(d)}: ${inch(dayTop[0].day.v[0])}.` : ""}`,
    upd: `<span>Through <b>${DY(d)}</b></span><span>Data: NOAA Regional Climate Centers</span>`,
    factsHtml: facts([[`MOST ON ${D(d).toUpperCase()}`, cell(dayTop[0].day.v[0]), `in, ${esc(dayTop[0].day.n)} ${dayTop[0].s.c}`, true], ["MOST IN 7 DAYS", cell(wkTop[0].w.v[1]), `in, ${esc(wkTop[0].w.n)} ${wkTop[0].s.c}`, false], ["WETTER THAN NORMAL", String(wetter), `states in ${y}`, false], ["DRIER THAN NORMAL", String(drier), `states in ${y}`, false]]) });
  return shell({ path, kind: "hub_rain", st: "", kw, cr, heroHtml, blocks, qs, strip, last: d, data: { name: "U.S. rainfall totals by state", description: "Daily, weekly and year-to-date rain at stations in all 50 states, compared with normal.", place: "United States", from: `${y}-01-01`, based: "https://www.rcc-acis.org/" }, title: `Rainfall Totals by State: 24 Hours, 7 Days and ${y}`,
    desc: `Rainfall totals by state through ${DY(d)}: last 24 hours, 7 days and ${y} compared with normal, from ${n0(n)} weather stations in all 50 states.` });
}
