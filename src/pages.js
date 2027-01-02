// Renders BarnTicker data pages from the USDA AMS reports stored in D1 and
// serves them. Rendering runs in the cron, only for pages whose data changed,
// so a page view costs one D1 read and no USDA call.
import {
  page, crumbsLd, facts, doc, hero, lineChart, cols, faq, faqLd, tbl, chg, tabs, calcBlock, dataset,
  esc, n0, n2, DOM,
} from "./html.js";
import { renderHome } from "./home.js";
import { imageSet, imageSitemap } from "./images.js";
import { CONTENT, MOVED, contentData, renderContentPath } from "./content.js";
import { kwFor, kcap, ksent, kmid, kbarn, reportLinks } from "./seo.js";
import { applyPlace } from "./place.js";
import { addRelated, statePaths } from "./related.js";
import { isWeather, ST } from "./weather.js";
import SOILS from "./content/places/soil-states.json";
import { AI_BOTS, llmsTxt } from "./ai.js";
import { GRAIN_HUBS, renderStateGrain, renderGrainHub } from "./grain.js";
import { LAUNCHED, HOST, isOpen, opensOn } from "./release.js";
import { renderVideo } from "./video.js";
import { SG_HUBS, sgRows, renderSgHub } from "./sheepgoat.js";

const MAX_PAGES_PER_RUN = 60;
export const STATES = { AL: "Alabama", AR: "Arkansas", AZ: "Arizona", CA: "California", CO: "Colorado", FL: "Florida", GA: "Georgia", IA: "Iowa", ID: "Idaho", IL: "Illinois", IN: "Indiana", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", MN: "Minnesota", MO: "Missouri", MS: "Mississippi", MT: "Montana", NC: "North Carolina", ND: "North Dakota", NE: "Nebraska", NM: "New Mexico", NV: "Nevada", NY: "New York", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VA: "Virginia", WA: "Washington", WI: "Wisconsin", WV: "West Virginia", WY: "Wyoming" };
const HUBS = {
  "/livestock-auctions/": "hub_auctions",
  "/cattle-prices/": "hub_cattle",
  "/hay-prices/": "hub_hay",
  "/hay-prices/alfalfa/": "hub_alfalfa",
  "/sheep-goat-prices/": "hub_goat",
  "/states/": "hub_states",
  "/livestock-auctions/near-me/": "hub_near",
  "/livestock-auctions/montana/": "hub_astate",
  "/livestock-auctions/texas/": "hub_astate",
  "/livestock-auctions/arkansas/": "hub_astate",
  "/livestock-auctions/alabama/": "hub_astate",
  "/livestock-auctions/south-carolina/": "hub_astate",
  "/livestock-auctions/oklahoma/": "hub_astate",
  "/livestock-auctions/missouri/": "hub_astate",
  "/livestock-auctions/iowa/": "hub_astate",
  "/livestock-auctions/tennessee/": "hub_astate",
  "/livestock-auctions/kentucky/": "hub_astate",
  "/livestock-auctions/georgia/": "hub_astate",
  "/livestock-auctions/mississippi/": "hub_astate",
  "/livestock-auctions/north-carolina/": "hub_astate",
  "/livestock-auctions/virginia/": "hub_astate",
  "/livestock-auctions/florida/": "hub_astate",
  "/livestock-auctions/south-dakota/": "hub_astate",
  "/livestock-auctions/nebraska/": "hub_astate",
  "/livestock-auctions/colorado/": "hub_astate",
  ...GRAIN_HUBS,
  ...SG_HUBS,
};
// State livestock auction pages (slug -> state code).
const AUCTION_STATES = { montana: "MT", texas: "TX", arkansas: "AR", alabama: "AL", "south-carolina": "SC", oklahoma: "OK", missouri: "MO", iowa: "IA", tennessee: "TN", kentucky: "KY", georgia: "GA", mississippi: "MS", "north-carolina": "NC", virginia: "VA", florida: "FL", "south-dakota": "SD", nebraska: "NE", colorado: "CO" };
const SITEMAP = "/image-sitemap.xml";
const PAGE_SITEMAP = "/sitemap.xml";
const LLMS = "/llms.txt";
const HUB_KW = { hub_auctions: "livestock auction reports", hub_cattle: "cattle prices by state", hub_hay: "hay prices by state", hub_alfalfa: "alfalfa hay prices", hub_goat: "sheep and goat prices", hub_states: "cattle and hay prices by state", hub_near: "livestock auction near me", hub_astate: "livestock auctions" };
const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// ---------- serving ----------

export async function servePage(request, env) {
  const url = new URL(request.url);
  let path = url.pathname;
  const live = url.hostname === HOST; // workers.dev stays a private preview
  if (url.hostname === "www." + HOST || (live && url.protocol === "http:")) return Response.redirect(`https://${HOST}${path}${url.search}`, 301);
  const index = live && LAUNCHED;
  if (path === "/robots.txt") {
    return new Response(index ? `User-agent: *\nAllow: /\n\n# Search and answer engines are welcome to read and cite these pages.\n${AI_BOTS.map((b) => `User-agent: ${b}`).join("\n")}\nAllow: /\n\nSitemap: ${DOM}${PAGE_SITEMAP}\nSitemap: ${DOM}${SITEMAP}\n` : "User-agent: *\nDisallow: /\n", { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=300" } });
  }
  if ((request.method === "GET" || request.method === "HEAD") && !(live && !isOpen(path) && !Object.hasOwn(MOVED, path))) {
    if (!path.endsWith("/") && !/\.[a-z0-9]+$/i.test(path)) {
      return Response.redirect(url.origin + path + "/" + url.search, 301);
    }
    if (Object.hasOwn(MOVED, path)) return Response.redirect(url.origin + MOVED[path] + url.search, 301);
    let row = await env.DB.prepare("SELECT html, updated_at FROM pages WHERE path = ? AND html IS NOT NULL").bind(path).first();
    if (!row && CONTENT[path]) {
      // First request for a guide or trust page: render it once and store it.
      const D = await contentData(env);
      D.__strip = await stripInfo(env);
      const out = await renderContentPath(env, path, D);
      if (out) row = { html: out.html, updated_at: new Date().toISOString() };
    }
    if (row) {
      return new Response(request.method === "HEAD" ? null : row.html, {
        headers: {
          "content-type": path.endsWith(".xml") ? "application/xml; charset=utf-8" : path.endsWith(".txt") ? "text/plain; charset=utf-8" : "text/html; charset=utf-8",
          "cache-control": "public, max-age=300, s-maxage=1800",
          ...(index ? {} : { "x-robots-tag": "noindex, nofollow" }),
          "last-modified": new Date(row.updated_at).toUTCString(),
        },
      });
    }
  }
  const nf = await env.ASSETS.fetch(new URL("/404.html", url.origin));
  return new Response(nf.body, { status: 404, headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex, nofollow" } });
}

// ---------- small helpers ----------

const num = (v) => (v == null || v === "" ? null : Number(v));
const isoToDate = (iso) => new Date(iso + "T12:00:00Z");
export const fmtD = (iso) => { const d = isoToDate(iso); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; };
export const fmtDY = (iso) => { const d = isoToDate(iso); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`; };
const dow = (iso) => DAY[isoToDate(iso).getUTCDay()];
export const addDays = (iso, n) => new Date(isoToDate(iso).getTime() + n * 864e5).toISOString().slice(0, 10);
export const weekKey = (iso) => { const d = isoToDate(iso); const k = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 864e5); return k.toISOString().slice(0, 10); };
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");
const lc = (s) => String(s || "").toLowerCase();
const pct = (a, b) => (a && b ? Math.round(((a - b) / b) * 100) : null);
const sgn = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v);

// Expand a stored { h, c, r } body back into row objects.
export function expand(body) {
  const b = typeof body === "string" ? JSON.parse(body) : body;
  if (Array.isArray(b)) return b;
  return b.r.map((vals) => { const o = { ...b.h }; b.c.forEach((k, i) => (o[k] = vals[i])); return o; });
}

function wavg(rows, price = "p", w = "hc") {
  let s = 0, n = 0;
  for (const r of rows) { const p = r[price], q = r[w] || 0; if (p != null && q > 0) { s += p * q; n += q; } }
  return n ? s / n : null;
}

// Normalised livestock row.
const na = (v) => (v && !/^(n\/a|none)$/i.test(String(v).trim()) ? v : "");
function lsRow(r) {
  return {
    com: r.commodity || "", cls: r.class || "", fr: na(r.frame), mg: na(r.muscle_grade),
    qg: r.quality_grade_name && r.quality_grade_name !== "N/A" ? r.quality_grade_name : "", lot: r.lot_desc && r.lot_desc !== "None" ? r.lot_desc : "",
    dr: na(r.dressing), yg: na(r.yield_grade), age: na(r.age), preg: na(r.pregnancy_stage),
    hc: num(r.head_count) || 0, wmin: num(r.avg_weight_min), wmax: num(r.avg_weight_max), w: num(r.avg_weight),
    pmin: num(r.avg_price_min), pmax: num(r.avg_price_max), p: num(r.avg_price),
    wbl: num(r.weight_break_low), wbh: num(r.weight_break_high), pu: r.price_unit || "",
  };
}
// Normalised hay row (auction "Price" section or direct "Report Details").
function hayRow(r) {
  const o = {
    cls: r.class || r.commodity || "", com: r.commodity || "", q: r.quality || "", pkg: r.pkg || r.package || "",
    crop: r.crop || r.crop_Age || "", desc: r.desc && r.desc !== "None" ? r.desc : "",
    pu: r.price_Unit || r.price_unit || "", pmin: num(r.min_Price ?? r.price_Min), pmax: num(r.max_Price ?? r.price_Max),
    p: num(r.average_Price ?? r.wtd_Avg_Price), qty: num(r.current_Quantity ?? r.quantity) || 0,
    use: r.use || "", sale: r.sale_Type || "",
  };
  // Some reports (e.g. Texas asking prices) give a range and a 0 average: use the middle of the range.
  if (!o.p && o.pmin != null && o.pmax != null && o.pmax > 0) { o.p = (o.pmin + o.pmax) / 2; o.mid = true; }
  return o;
}

// Per-bale summary for a hay class when a report has no per-ton prices.
function baleSum(rows, re) {
  const xs = rows.filter((r) => re.test(r.cls) && /bale/i.test(r.pu) && r.p);
  if (!xs.length) return null;
  const by = new Map(); for (const r of xs) { const k = r.pkg || ""; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
  const [pkg, ys] = [...by.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  return { pkg, lo: Math.min(...ys.map((r) => r.pmin ?? r.p)), hi: Math.max(...ys.map((r) => r.pmax ?? r.p)), ask: ys.some((r) => /ask/i.test(r.sale)) };
}

// Hub/sibling table cell: per-ton average, or a per-bale range when that is all the report has.
function hayCell(m, which) {
  const v = m[which], b = m[which === "alfalfa" ? "alfBale" : "grassBale"];
  if (v != null) return which === "alfalfa" ? [n2(v), "avg"] : n2(v);
  if (b) return `${b.lo === b.hi ? n2(b.lo) : n2(b.lo) + "–" + n2(b.hi)}<span>per bale${b.pkg ? ", " + esc(b.pkg.toLowerCase()) : ""}</span>`;
  return "–";
}

function weightLabel(r) {
  if (r.wbl != null && r.wbh != null) return `${n0(r.wbl)}–${n0(r.wbh)} lb`;
  if (r.wmin != null) return r.wmin === r.wmax ? `${n0(r.wmin)} lb` : `${n0(r.wmin)}–${n0(r.wmax)} lb`;
  return "";
}
function classLabel(com, cls) {
  const c = lc(com), k = lc(cls);
  if (c.includes("feeder")) return `Feeder ${k}`;
  if (c.includes("slaughter")) return `Slaughter ${k}`;
  if (c.includes("replacement")) return `Replacement ${k}`;
  return `${cap(c)}${k ? ", " + k : ""}`;
}
const perCwt = (r) => /cwt/i.test(r.pu);

// The headline price for a set of livestock rows from one report date.
// Feeder steers 500–600 lb, medium and large 1, when the report has them.
const BENCH = [
  { key: "st56", label: "Steers 500–600 lb", short: "STEERS 5–6 CWT", f: (r) => /feeder/i.test(r.com) && r.cls === "Steers" && r.wbl >= 500 && r.wbh <= 600 && /1/.test(r.mg) && /large/i.test(r.fr) },
  { key: "st56a", label: "Steers 500–600 lb", short: "STEERS 5–6 CWT", f: (r) => /feeder/i.test(r.com) && r.cls === "Steers" && r.w >= 500 && r.w < 600 },
  { key: "st", label: "Feeder steers", short: "FEEDER STEERS", f: (r) => /feeder/i.test(r.com) && r.cls === "Steers" },
  { key: "boner", label: "Boner cows", short: "BONER COWS", f: (r) => /slaughter/i.test(r.com) && r.cls === "Cows" && /boner/i.test(r.qg) },
  { key: "cows", label: "Slaughter cows", short: "SLAUGHTER COWS", f: (r) => /slaughter/i.test(r.com) && r.cls === "Cows" },
  { key: "kids", label: "Goat kids", short: "GOAT KIDS", f: (r) => /goat/i.test(r.com) && /kid/i.test(r.cls) },
  { key: "lambs", label: "Slaughter lambs", short: "LAMBS", f: (r) => /sheep/i.test(r.com) && /lamb/i.test(r.cls) },
  { key: "fh", label: "Feeder heifers", short: "FEEDER HEIFERS", f: (r) => /feeder/i.test(r.com) && r.cls === "Heifers" },
  { key: "bulls", label: "Slaughter bulls", short: "SLAUGHTER BULLS", f: (r) => /slaughter/i.test(r.com) && r.cls === "Bulls" },
];
function pickBench(rowsByDate) {
  const latest = rowsByDate[rowsByDate.length - 1]?.rows || [];
  for (const b of BENCH) {
    if (latest.some((r) => perCwt(r) && b.f(r))) return b;
  }
  return null;
}
const benchVal = (b, rows) => (b ? wavg(rows.filter((r) => perCwt(r) && b.f(r))) : null);

// ---------- loading ----------

async function loadSources(env, path) {
  const { results } = await env.DB.prepare("SELECT slug_id, label, kind FROM sources WHERE page = ? AND active = 1").bind(path).all();
  return results;
}
async function loadReports(env, slug) {
  const { results } = await env.DB.prepare("SELECT report_date, section, body FROM reports WHERE slug_id = ? ORDER BY report_date").bind(slug).all();
  return results;
}
export async function catalogTitle(env, slug) {
  const r = await env.DB.prepare("SELECT report_title FROM catalog WHERE slug_id = ?").bind(slug).first();
  return r ? r.report_title : "";
}

// Livestock: [{ date, rows, head }] per date, rows normalised, plus header info.
async function livestockSeries(env, slug) {
  const reps = await loadReports(env, slug);
  const out = [];
  for (const rep of reps) {
    const raw = expand(rep.body);
    if (!raw.length || raw[0].head_count === undefined) continue;
    const h = raw[0];
    out.push({
      date: rep.report_date, rows: raw.map(lsRow), raw0: h,
      receipts: num(h.receipts), wk: num(h.receipts_week_ago), yr: num(h.receipts_year_ago),
      narrative: h.report_narrative || "", published: h.published_date || "",
    });
  }
  return out;
}

// ---------- render loop ----------

export async function renderPages(env, changed) {
  for (const p of changed || []) {
    await env.DB.prepare("INSERT INTO pages (path, dirty) VALUES (?, 1) ON CONFLICT(path) DO UPDATE SET dirty = 1").bind(p).run();
  }
  // Pages that have data but were never rendered.
  await env.DB.prepare(
    `INSERT OR IGNORE INTO pages (path, dirty)
     SELECT DISTINCT s.page, 1 FROM sources s WHERE s.active = 1 AND s.last_report_date IS NOT NULL`
  ).run();
  const { results } = await env.DB.prepare("SELECT path FROM pages WHERE dirty = 1 AND COALESCE(kind, '') NOT IN ('drought','hub_drought','rain','hub_rain','rain_city','soil','hub_soil') LIMIT ?").bind(MAX_PAGES_PER_RUN).all();
  const leaf = results.map((r) => r.path).filter((p) => !HUBS[p] && p !== "/" && p !== SITEMAP && p !== PAGE_SITEMAP && p !== LLMS && !isWeather(p));
  const done = [];
  for (const path of leaf) {
    try {
      const out = await renderLeaf(env, path);
      await env.DB.prepare("UPDATE pages SET html = ?, meta = ?, kind = ?, updated_at = ?, dirty = 0 WHERE path = ?")
        .bind(out ? out.html : null, out ? JSON.stringify(out.meta) : null, out ? out.meta.kind : null, new Date().toISOString(), path).run();
      done.push(path + (out ? "" : " (no data)"));
    } catch (e) {
      await env.DB.prepare("UPDATE pages SET dirty = 0, meta = ? WHERE path = ?").bind(JSON.stringify({ error: String(e && e.stack || e).slice(0, 500) }), path).run();
      done.push(path + " error " + (e && e.message));
    }
  }
  const pending = await env.DB.prepare("SELECT COUNT(*) n FROM pages WHERE dirty = 1").first();
  const hubDirty = await env.DB.prepare("SELECT COUNT(*) n FROM pages WHERE path IN (" + Object.keys(HUBS).map(() => "?").join(",") + ") AND html IS NOT NULL").bind(...Object.keys(HUBS)).first();
  if (done.length || hubDirty.n < Object.keys(HUBS).length) {
    for (const [path, kind] of Object.entries(HUBS)) {
      try {
        const out = await renderHub(env, path, kind);
        if (!out) continue; // grain, goat and sheep hubs wait for the first page with data
        await env.DB.prepare(
          `INSERT INTO pages (path, html, meta, kind, updated_at, dirty) VALUES (?,?,?,?,?,0)
           ON CONFLICT(path) DO UPDATE SET html=excluded.html, meta=excluded.meta, kind=excluded.kind, updated_at=excluded.updated_at, dirty=0`
        ).bind(path, out.html, JSON.stringify(out.meta), kind, new Date().toISOString()).run();
      } catch (e) {
        done.push(path + " error " + (e && e.message));
      }
    }
  }
  const homeRow = await env.DB.prepare("SELECT html IS NOT NULL h FROM pages WHERE path = '/'").first();
  if (done.length || !homeRow || !homeRow.h) {
    try {
      const out = await renderHome(env, await stripInfo(env));
      if (out) {
        await env.DB.prepare(
          `INSERT INTO pages (path, html, meta, kind, updated_at, dirty) VALUES ('/',?,?,'home',?,0)
           ON CONFLICT(path) DO UPDATE SET html=excluded.html, meta=excluded.meta, kind=excluded.kind, updated_at=excluded.updated_at, dirty=0`
        ).bind(out.html, JSON.stringify(out.meta), new Date().toISOString()).run();
        done.push("/");
      }
    } catch (e) {
      done.push("/ error " + (e && e.message));
    }
  }
  if (done.length) {
    // Guides and trust pages quote hub numbers, so refresh them too.
    try {
      const D = await contentData(env);
      D.__strip = await stripInfo(env);
      for (const p of Object.keys(CONTENT)) { await renderContentPath(env, p, D); done.push(p); }
    } catch (e) {
      done.push("content error " + (e && e.message));
    }
    // Image sitemap from each page's stored photo list (no meta, so hubs skip it).
    const { results: rows } = await env.DB.prepare("SELECT path, meta FROM pages WHERE html IS NOT NULL AND meta IS NOT NULL").all();
    const entries = rows.filter((r) => !MOVED[r.path] && isOpen(r.path)).map((r) => ({ path: r.path, imgs: (JSON.parse(r.meta).imgs || []) })).filter((e) => e.imgs.length);
    await env.DB.prepare(
      `INSERT INTO pages (path, html, meta, kind, updated_at, dirty) VALUES (?,?,NULL,'sitemap',?,0)
       ON CONFLICT(path) DO UPDATE SET html=excluded.html, updated_at=excluded.updated_at, dirty=0`
    ).bind(SITEMAP, imageSitemap(entries), new Date().toISOString()).run();
    // Page sitemap: every open HTML page. Data pages carry their last build date,
    // guides and trust pages the day they opened or were last edited.
    const { results: all } = await env.DB.prepare("SELECT path, updated_at FROM pages WHERE html IS NOT NULL AND kind IS NOT NULL AND kind != 'sitemap' ORDER BY path").all();
    await env.DB.prepare(
      `INSERT INTO pages (path, html, meta, kind, updated_at, dirty) VALUES (?,?,NULL,'sitemap',?,0)
       ON CONFLICT(path) DO UPDATE SET html=excluded.html, updated_at=excluded.updated_at, dirty=0`
    ).bind(PAGE_SITEMAP, pageSitemap(all.filter((r) => !MOVED[r.path] && isOpen(r.path)).map((r) => ({ ...r, updated_at: contentDate(r.path) || r.updated_at }))), new Date().toISOString()).run();
    // The same open pages as a plain text map for AI assistants.
    await env.DB.prepare(
      `INSERT INTO pages (path, html, meta, kind, updated_at, dirty) VALUES (?,?,NULL,'sitemap',?,0)
       ON CONFLICT(path) DO UPDATE SET html=excluded.html, updated_at=excluded.updated_at, dirty=0`
    ).bind(LLMS, llmsTxt(all.map((r) => r.path).filter((p) => !MOVED[p] && isOpen(p))), new Date().toISOString()).run();
  }
  return done.length ? `rendered ${done.length}: ${done.join(", ")}${pending.n ? ` | ${pending.n} left` : ""}` : "";
}

// Content pages are rebuilt on every run, so their build date says nothing.
export function contentDate(path) {
  const s = CONTENT[path];
  if (!s || !s.modified) return null;
  const o = opensOn(path);
  return o && o > s.modified && o <= new Date().toISOString().slice(0, 10) ? o : s.modified;
}

export async function stripInfo(env) {
  const r = await env.DB.prepare("SELECT MAX(last_report_date) d, COUNT(DISTINCT page) n FROM sources WHERE active = 1 AND last_report_date IS NOT NULL").first();
  if (!r || !r.d) return {};
  return {
    html: `<div class="strip" role="note"><div class="wrap"><span>USDA reports through <b>${fmtD(r.d)}</b></span><span><b>${r.n}</b> markets tracked</span><a href="/about/data/">How we report</a></div></div>`,
    note: `USDA reports through ${fmtD(r.d)} · ${r.n} markets tracked`,
  };
}

async function renderLeaf(env, path) {
  const sources = await loadSources(env, path);
  if (!sources.length) return null;
  const kind = sources[0].kind;
  const strip = await stripInfo(env);
  if (kind === "barn") return renderBarn(env, path, sources, strip);
  if (kind === "state_cattle") return renderStateCattle(env, path, sources[0], strip);
  if (kind === "state_hay" || kind === "hay_auction") return renderHay(env, path, sources, kind, strip);
  if (kind === "state_grain") return renderStateGrain(env, path, sources[0], strip);
  if (kind === "video") return renderVideo(env, path, sources, strip);
  return null;
}

// ---------- shared livestock pieces ----------

function reportTable(rows, { compare = null } = {}) {
  // rows from one class group, one date
  const cwt = rows.some(perCwt);
  const sorted = [...rows].sort((a, b) => (a.wbl ?? a.w ?? 0) - (b.wbl ?? b.w ?? 0) || (b.hc - a.hc));
  const head = ["DESCRIPTION", "HEAD", "WT RANGE", "AVG WT", "PRICE RANGE", cwt ? "AVG $/CWT" : "AVG $/HEAD", ...(cwt ? ["≈ $/HEAD"] : [])];
  const body = sorted.map((r) => {
    const d = [r.fr && r.mg ? `${r.fr} ${r.mg}` : r.fr || r.qg, r.qg && r.fr ? r.qg : "", r.dr ? `${lc(r.dr)} dressing` : "", r.yg ? `YG ${r.yg}` : "", r.age, r.preg, r.lot].filter(Boolean).join(" · ");
    const wl = weightLabel(r);
    return [
      `${wl || esc(cap(r.cls))}${d ? `<span>${esc(d)}</span>` : ""}`,
      n0(r.hc),
      r.wmin != null ? (r.wmin === r.wmax ? n0(r.wmin) : `${n0(r.wmin)}–${n0(r.wmax)}`) : "–",
      r.w != null ? n0(r.w) : "–",
      r.pmin != null ? (r.pmin === r.pmax ? n2(r.pmin) : `${n2(r.pmin)}–${n2(r.pmax)}`) : "–",
      [r.p != null ? n2(r.p) : "–", "avg"],
      ...(cwt ? [perCwt(r) && r.p != null && r.w != null ? "$" + n0((r.p * r.w) / 100) : "–"] : []),
    ];
  });
  return tbl(head, body, { cls: "minw rpt", ...(cwt ? { foot: "≈ $/head = average weight × average price ÷ 100, before commission and shrink." } : {}) });
}

function groupClasses(rows) {
  const g = new Map();
  for (const r of rows) {
    const k = classLabel(r.com, r.cls);
    if (!g.has(k)) g.set(k, []);
    g.get(k).push(r);
  }
  return [...g.entries()].sort((a, b) => b[1].reduce((s, r) => s + r.hc, 0) - a[1].reduce((s, r) => s + r.hc, 0));
}

function mixBar(groups) {
  const tot = groups.reduce((s, [, rs]) => s + rs.reduce((t, r) => t + r.hc, 0), 0);
  if (!tot) return "";
  const top = groups.slice(0, 4);
  const clsN = ["a", "b", "c", "d"], colr = ["var(--tag)", "var(--straw)", "var(--line2)", "var(--sunk)"];
  const parts = top.map(([k, rs], i) => { const h = rs.reduce((t, r) => t + r.hc, 0); const p = Math.round((h / tot) * 100); return { k, h, p, c: clsN[i], col: colr[i] }; });
  return `<h3>What sold</h3><div class="mix" aria-hidden="true">${parts.map((x) => `<span class="${x.c}" style="width:${x.p}%">${x.p >= 12 ? `${esc(x.k.split(",")[0])} ${x.p}%` : x.p >= 5 ? x.p + "%" : ""}</span>`).join("")}</div>
<ul class="mixl">${parts.map((x) => `<li><i style="background:${x.col}"></i>${esc(x.k)} ${n0(x.h)}</li>`).join("")}${groups.length > 4 ? `<li>Other classes ${n0(groups.slice(4).reduce((s, [, rs]) => s + rs.reduce((t, r) => t + r.hc, 0), 0))}</li>` : ""}</ul>`;
}

// USDA often files its comments as one long run of text. Break it at sentence
// ends so no paragraph runs past about 100 words; the words stay as USDA wrote them.
function splitLong(p) {
  if (p.split(/\s+/).length <= 100) return [p];
  const out = [];
  let cur = [], n = 0;
  for (const x of p.split(/(?<=[a-z\d)%][.;])\s+(?=[A-Z])/)) {
    const w = x.split(/\s+/).length;
    if (n && n + w > 80) { out.push(cur.join(" ")); cur = []; n = 0; }
    cur.push(x); n += w;
  }
  out.push(cur.join(" "));
  return out;
}
export function narrBlock(text, footer) {
  if (!text) return "";
  const paras = String(text).split(/\n+|(?<=\.)\s{2,}/).map((s) => s.trim()).filter(Boolean).flatMap(splitLong);
  return `<blockquote class="narr">${paras.map((p) => `<p>${esc(p)}</p>`).join("")}<footer>${footer}</footer></blockquote>`;
}

function saleDays(dates) {
  if (!dates.length) return null;
  const counts = {};
  dates.forEach((d) => (counts[dow(d)] = (counts[dow(d)] || 0) + 1));
  const [day, n] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  const last = dates[dates.length - 1];
  const weekly = dates.length >= 3 && dates.slice(1).every((d, i) => { const g = (isoToDate(d) - isoToDate(dates[i])) / 864e5; return g % 7 === 0 && g <= 14; });
  let next = null;
  if (weekly) { next = addDays(last, 7); const today = new Date().toISOString().slice(0, 10); while (next <= today) next = addDays(next, 7); }
  return { day, n, total: dates.length, last, next, weekly };
}

function salesBlock(sd, what) {
  if (!sd) return "";
  return `<ul class="slist"><li><b>${sd.day}</b><span><strong>${sd.n} of the last ${sd.total} ${what}</strong>Worked out from the dates of USDA reports since ${fmtD(sd.dates0)}.</span></li>
<li><b>Last report</b><span><strong>${dow(sd.last)}, ${fmtDY(sd.last)}</strong>The newest USDA report we have for this market.</span></li>
${sd.next ? `<li><b>Next</b><span><strong>${dow(sd.next)}, ${fmtD(sd.next)} (expected)</strong>Expected from the weekly pattern. Holiday weeks often skip a sale, so check the market's own site before you haul.</span></li>` : ""}</ul>`;
}

// ---------- extra shared pieces (added after competitor review) ----------

const inW = (r, lo, hi) => (r.wbl != null && r.wbh != null ? r.wbl >= lo && r.wbh <= hi : r.w != null && r.w >= lo && r.w < hi);
const feeder = (cls, lo, hi) => (r) => perCwt(r) && /feeder/i.test(r.com) && r.cls === cls && inW(r, lo, hi);
const BOARD = [
  ["Steers 500–600 lb", feeder("Steers", 500, 600)],
  ["Steers 700–800 lb", feeder("Steers", 700, 800)],
  ["Heifers 500–600 lb", feeder("Heifers", 500, 600)],
  ["Heifers 700–800 lb", feeder("Heifers", 700, 800)],
  ["Cull cows, lean", (r) => perCwt(r) && /slaughter/i.test(r.com) && r.cls === "Cows" && /lean/i.test(r.qg)],
  ["Slaughter bulls", (r) => perCwt(r) && /slaughter/i.test(r.com) && r.cls === "Bulls"],
];
// [label, head, low, high, avg, change] for the homepage board.
function boardRows(rows, prevRows) {
  const out = [];
  for (const [label, f] of BOARD) {
    const rs = rows.filter(f); const hc = rs.reduce((s, r) => s + r.hc, 0);
    if (!rs.length || !hc) continue;
    const p = wavg(rs); if (p == null) continue;
    const pp = prevRows ? wavg(prevRows.filter(f)) : null;
    out.push([label, hc, Math.min(...rs.map((r) => r.pmin ?? r.p)), Math.max(...rs.map((r) => r.pmax ?? r.p)), +p.toFixed(2), pp != null ? +(p - pp).toFixed(2) : null]);
  }
  return out;
}
const bq = (rows, f) => { const rs = rows.filter(f); const hc = rs.reduce((s, r) => s + r.hc, 0); const p = wavg(rs); return p == null ? null : [+p.toFixed(2), hc]; };
// Goat kid price, else slaughter lamb price, $/cwt, for the sheep and goat hub.
function sgPrice(rows, prevRows) {
  for (const key of ["kids", "lambs"]) {
    const b = BENCH.find((x) => x.key === key); const f = (r) => perCwt(r) && b.f(r);
    const now = bq(rows, f); if (!now) continue;
    const prev = prevRows ? bq(prevRows, f) : null;
    return { label: b.label, v: now[0], hc: now[1], chg: prev ? +(now[0] - prev[0]).toFixed(2) : null };
  }
  return null;
}

// Supply mix: what share of the offering was steers, heifers, heavy feeders, slaughter.
function supplyMix(rows) {
  const tot = rows.reduce((s, r) => s + r.hc, 0);
  if (tot < 20) return "";
  const sum = (f) => rows.filter(f).reduce((s, r) => s + r.hc, 0);
  const fd = sum((r) => /feeder/i.test(r.com));
  const st = sum((r) => /feeder/i.test(r.com) && r.cls === "Steers");
  const hf = sum((r) => /feeder/i.test(r.com) && r.cls === "Heifers");
  const heavy = sum((r) => /feeder/i.test(r.com) && ((r.wbl ?? r.w ?? 0) >= 600));
  const sl = sum((r) => /slaughter/i.test(r.com));
  const items = [
    fd ? ["FEEDER CATTLE", Math.round((fd / tot) * 100) + "%", `${n0(fd)} of ${n0(tot)} head`, true] : null,
    st + hf ? ["STEERS · HEIFERS", `${Math.round((st / (st + hf)) * 100)} · ${Math.round((hf / (st + hf)) * 100)}`, "% of feeder steers and heifers", false] : null,
    fd ? ["OVER 600 LB", Math.round((heavy / fd) * 100) + "%", "of feeder cattle", false] : null,
    sl ? ["SLAUGHTER CLASSES", Math.round((sl / tot) * 100) + "%", "cows and bulls", false] : null,
  ].filter(Boolean);
  return items.length >= 2 ? facts(items) : "";
}

// Price slide: drop in $/cwt and value of added gain between weight breaks.
function slideTable(br) {
  const rows = br.filter((x) => x.k >= 300 && x.k < 1000 && x.p && x.w);
  if (rows.length < 3) return "";
  const body = rows.map((x, i) => {
    const nx = rows[i + 1];
    const ph = (x.p * x.w) / 100;
    const drop = nx ? ((x.p - nx.p) / ((nx.w - x.w) / 100)) : null;
    const vog = nx ? ((nx.p * nx.w - x.p * x.w) / 100) / (nx.w - x.w) : null;
    return [`${n0(x.k)}–${n0(x.wbh)} lb`, n2(x.p), "$" + n0(ph), drop != null && isFinite(drop) ? "$" + n2(drop) : "–", vog != null && isFinite(vog) ? ["$" + n2(vog), vog < 0.9 ? "chg down" : "avg"] : "–"];
  });
  return tbl(["WEIGHT", "AVG $/CWT", "≈ $/HEAD", "SLIDE PER 100 LB", "VALUE OF GAIN, $/LB"], body, { foot: "Slide = how much $/cwt drops per 100 lb of added weight to the next break. Value of gain = extra dollars per head ÷ extra pounds. Compare it with your cost of gain." });
}

const HOW_CATTLE = `<div class="prose"><p><b>$/cwt</b> is dollars per hundredweight, or per 100 lb of live weight. A 550 lb steer at $390/cwt brings about $2,145 before commission.</p>
<p><b>Frame and muscle grade</b> describe the cattle: medium and large frame, muscle grade 1 is the thick, typical feeder most reports quote. Smaller frames and grade 2 or 3 bring less.</p>
<p><b>Dressing</b> on slaughter cows is the expected carcass share: high-dressing cows bring more per pound than low-dressing cows of the same grade.</p>
<p><b>Breaker, Boner and Lean</b> are slaughter cow grades. Breakers are the fleshiest, Boners are the middle and most common, and Lean cows carry the least fat. A cow's grade, not just her weight, sets the bid.</p>
<p><b>Receipts</b> are the total head the barn sold that day, as counted in the USDA report. Low receipts can make one sale's average jump around.</p>
<p><b>Price slide</b> is how much the $/cwt drops as feeder cattle get heavier. Lighter calves bring more per pound but less per head.</p>
<p>A state or barn average shows the trend, not the price for your own cattle. Weight, fill, health program, lot size and the buyers at that day's sale all move the bid.</p></div>`;
const HOW_SLIDE = `<div class="prose"><p>Lighter calves bring more per pound because buyers pay for the cheap gain still ahead of them. Each extra 100 lb usually takes several dollars off the price per cwt, and the drop is steeper when prices are high or feed is dear.</p>
<p>That is why the <b>value of gain</b> matters more than the price per cwt: if it costs you less to add a pound than the market pays for it, keeping calves longer pays. If not, selling lighter does.</p>
<p>Heifers usually sell a few dollars under steers of the same weight, and the gap widens when buyers expect fewer heifers to be kept for breeding.</p></div>`;
const HAY_GRADES = tbl(["GRADE", "ADF %", "NDF %", "RFV", "CRUDE PROTEIN %"], [
  ["<b>Supreme</b><span>alfalfa, pre-bloom, very leafy</span>", "under 27", "under 34", "over 185", "over 22"],
  ["<b>Premium</b><span>early bloom, 40–50% leaves</span>", "27–29", "34–36", "170–185", "20–22"],
  ["<b>Good</b><span>early to mid bloom</span>", "29–32", "36–40", "150–170", "18–20"],
  ["<b>Fair</b><span>full bloom, coarse stems</span>", "32–35", "40–44", "130–150", "16–18"],
  ["<b>Utility</b><span>heavy stems, may be weathered</span>", "over 35", "over 44", "under 130", "under 16"],
], { foot: "USDA AMS hay quality guidelines for alfalfa and alfalfa-grass mixes, 100% dry matter. Grass hay is graded on crude protein: Premium over 13%, Good 9–13%, Fair 5–9%, Utility under 5%." });
const HOW_HAY = `<div class="prose"><p>USDA hay prices are <b>F.O.B.</b>: the price at the stack or the auction, before freight. Hauling often adds $20–$60 a ton depending on distance.</p>
<p>Prices are <b>per ton unless marked per bale</b>. To compare a bale price with a ton price, divide the bale price by the bale weight in pounds and multiply by 2,000. A 4×5 round bale often weighs 800–1,000 lb; small squares 45–70 lb.</p>
<p>These are reported sales, not asking prices. Ads and listings usually ask more than hay actually brings, and a forage test changes what a load is worth.</p></div>`;

const HAY_PER_BALE = `<div class="prose"><p>Most hay prices on this page are per ton. To get a price per bale, multiply the price per ton by the bale's weight in pounds and divide by 2,000. A 1,100 lb round bale of hay that sells for $150 a ton is worth about $82.50.</p>
<p>The weight is the hard part. Texas A&amp;M AgriLife's <a href="https://foragefax.tamu.edu/publications/bale-weight-how-important-is-it/" target="_blank" rel="noopener">FORAGEFAX bale weight guide</a> works out a 4x5 round bale at about 880 lb and a 5x6 at about 1,584 lb at the same density, so the same $50 bale can cost $114 or $63 a ton. Weigh a few bales, or read our guide to <a href="/learn/hay-prices/how-much-does-a-round-bale-of-hay-weigh/">how much a round bale of hay weighs</a>.</p></div>`;

const HOW_GOAT = `<div class="prose"><p>Sale barns sell goats in age and sex classes: <b>kids</b> under about 9 months, <b>yearlings</b>, <b>nannies</b> (does) and <b>billies</b> (bucks). USDA reporters add a muscling score, <b>Selection 1</b> for heavily muscled meat goats down to <b>Selection 3</b> for thin, angular ones. These are market news terms, not official USDA grades, as the <a href=\"https://www.vdacs.virginia.gov/pdf/slaughtergoatgrading.pdf\" target=\"_blank\" rel=\"noopener\">Market News goat grading manual</a> notes.</p>
<p>Slaughter lambs are usually priced in dollars per hundredweight, like cattle. Goats are priced per cwt at some barns and per head at others, so check the unit in each report before you compare barns.</p>
<p>To compare a per-head price with a per-cwt price, divide the per-head price by the animal's weight in hundredweight. A 60 lb kid sold at $180 a head is 0.6 cwt, so it brought $300 per cwt. Going the other way, a 110 lb lamb at $250 per cwt brings about $275 a head before commission. Do this math before you decide which barn paid more, since two reports can quote the same animals in different units.</p>
<p>Weight matters as much as the unit. Prices change from one weight range to the next, so line up the same class and weight range in each report before you compare two barns. The barn pages list every class and weight range USDA reported for the latest sale.</p>
<p>Sheep and goat runs are much smaller than cattle runs at most of these barns, so a single load of heavy or fancy kids can move a weekly average a long way. Read the head count next to every price.</p></div>`;

// Grade × package matrix for a set of hay rows (per ton only).
const QORDER = ["Supreme", "Premium", "Good", "Fair", "Utility"];
const PKGS = [["SMALL SQ", (p) => /small/i.test(p)], ["LARGE SQ", (p) => /large\s*square|3x|4x4|mid/i.test(p) && !/round/i.test(p)], ["LARGE RND", (p) => /round/i.test(p)]];
function gradeMatrix(rows, caption) {
  const cell = (q, f) => { const rs = rows.filter((r) => /ton/i.test(r.pu) && r.p != null && f(r.pkg || "") && (r.q || "").split("/")[0].trim() === q); if (!rs.length) return null; return wavg(rs, "p", "qty") ?? rs.reduce((s, r) => s + r.p, 0) / rs.length; };
  const body = QORDER.map((q) => [`<b>${q}</b>`, ...PKGS.map(([, f]) => { const v = cell(q, f); return v != null ? ["$" + n0(v), "avg"] : "–"; })]);
  const filled = body.filter((r) => r.slice(1).some((c) => c !== "–")).length;
  if (filled < 2) return "";
  return tbl(["GRADE", ...PKGS.map((x) => x[0])], body, { foot: caption });
}

// ---------- barn ----------


// ---------- barn extras: weight table, price slide, state comparison, special sales ----------

function barnWeights(rows, prevRows) {
  const st = weightTable(rows, prevRows, "Steers"), hf = weightTable(rows, prevRows, "Heifers");
  const keys = [...new Set([...st, ...hf].map((x) => x.k))].sort((a, b) => a - b);
  return keys.map((k) => ({ k, wbh: (st.find((x) => x.k === k) || hf.find((x) => x.k === k)).wbh, s: st.find((x) => x.k === k) || null, h: hf.find((x) => x.k === k) || null }));
}

function weightsBlock(wt) {
  if (wt.length < 2) return "";
  const c = (x) => (x ? [n2(x.p), "avg"] : "–");
  return tbl(["WEIGHT", "STEERS $/CWT", "STEER $/HEAD", "HEIFERS $/CWT", "HEIFER $/HEAD", "STEER−HEIFER", "STEERS VS LAST"],
    wt.map((x) => [`${n0(x.k)}–${n0(x.wbh)} lb`, c(x.s), x.s ? "$" + n0((x.s.p * x.s.w) / 100) : "–", c(x.h), x.h ? "$" + n0((x.h.p * x.h.w) / 100) : "–", x.s && x.h ? "$" + n2(x.s.p - x.h.p) : "–", chg(x.s ? x.s.ch : null)]),
    { foot: "Feeder steers and heifers, medium and large frame, muscle grade 1 and 1-2. Head-weighted averages of the USDA report rows; $/head uses the reported average weight." });
}

// Price slide: $/cwt lost per extra 100 lb, from the lightest to the heaviest steer bracket with enough head.
function slideOf(wt, key) {
  const pts = wt.map((x) => x[key]).filter((x) => x && x.hc >= 10);
  if (pts.length < 3) return null;
  const a = pts[0], b = pts.at(-1);
  const per100 = ((a.p - b.p) / (b.w - a.w)) * 100;
  return { a, b, per100 };
}

function slideBlock(wt, name) {
  if (wt.length < 3) return "";
  const lab = wt.map((x) => `${n0(x.k)}–${n0(x.wbh)}`);
  const chart = lineChart("ch2", "Average $/cwt by weight, latest sale", lab, [["Steers", wt.map((x) => (x.s ? +x.s.p.toFixed(2) : null))], ["Heifers", wt.map((x) => (x.h ? +x.h.p.toFixed(2) : null))]], { note: "Lighter cattle bring more per pound but less per head." });
  const ss = slideOf(wt, "s"), hs = slideOf(wt, "h");
  const t = [];
  if (ss) t.push(`At the latest ${esc(name)} sale, steers lost about <b>$${n2(ss.per100)} per cwt for each extra 100 lb</b>, from $${n2(ss.a.p)} at ${n0(ss.a.w)} lb to $${n2(ss.b.p)} at ${n0(ss.b.w)} lb. Per head, the heavier steer still brought $${n0((ss.b.p * ss.b.w) / 100 - (ss.a.p * ss.a.w) / 100)} more.`);
  if (hs) t.push(`Heifers slid about $${n2(hs.per100)} per cwt per 100 lb over the same kind of range.`);
  t.push("The slide is what a buyer pays for the gain still to come. When feed is cheap and fed cattle are high, the slide gets flatter and heavy calves hold their price better.");
  return chart + `<div class="prose"><p>${t.join(" ")}</p></div>`;
}

export const stateSlug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-");
async function stateCompare(env, stateName, wt, barnDate) {
  if (!stateName || wt.length < 2) return null;
  const src = await env.DB.prepare("SELECT slug_id, page FROM sources WHERE kind = 'state_cattle' AND page = ? LIMIT 1").bind(`/cattle-prices/${stateSlug(stateName)}/`).first();
  if (!src) return null;
  const ss = await livestockSeries(env, src.slug_id);
  if (!ss.length) return null;
  const lt = ss.at(-1);
  const sw = barnWeights(lt.rows, null);
  const rows = [];
  for (const x of wt) {
    const y = sw.find((z) => z.k === x.k);
    if (!y) continue;
    if (x.s && y.s) rows.push([`Steers ${n0(x.k)}–${n0(x.wbh)} lb`, [n2(x.s.p), "avg"], [n2(y.s.p), "avg"], chg(x.s.p - y.s.p)]);
    if (x.h && y.h) rows.push([`Heifers ${n0(x.k)}–${n0(x.wbh)} lb`, [n2(x.h.p), "avg"], [n2(y.h.p), "avg"], chg(x.h.p - y.h.p)]);
  }
  if (rows.length < 2) return null;
  const diffs = rows.map((r) => parseFloat(String(r[1][0]).replace(/,/g, "")) - parseFloat(String(r[2][0]).replace(/,/g, "")));
  const above = diffs.filter((d) => d > 0).length;
  return { page: src.page, date: lt.raw0.report_end_date || lt.date, rows, above, n: diffs.length, avg: diffs.reduce((a, b) => a + b, 0) / diffs.length, barnDate };
}

function compareBlock(cmp, name, stateName) {
  if (!cmp) return "";
  const lead = `<div class="prose"><p>In ${cmp.n} weight groups that both reports cover, ${esc(name)} came in above the ${esc(stateName)} weekly auction average in ${cmp.above} and below it in ${cmp.n - cmp.above}, by ${cmp.avg >= 0 ? "+" : "−"}$${n2(Math.abs(cmp.avg))} per cwt on average. A barn that sells bigger, more even lots or more preconditioned calves often runs above the state number. See the full <a href="${cmp.page}">${esc(stateName)} cattle prices</a> page.</p></div>`;
  return lead + tbl(["CLASS AND WEIGHT", "THIS BARN", `${esc(stateName.toUpperCase())} AVG`, "DIFFERENCE"], cmp.rows.slice(0, 12), { foot: `Barn: sale of ${fmtD(cmp.barnDate)}. State: USDA weekly ${esc(stateName)} auction summary for the week ending ${esc(String(cmp.date).slice(0, 10))}. $/cwt, head-weighted.` });
}

// Special or themed sales named in the USDA reporter's comments.
const SPECIAL = /\b(special|weaned calf|vaccinated calf|preconditioned|bred (cow|heifer)s?|replacement|cow[- ]calf pairs?|pairs|graded|holiday|stock cow)\b/i;
function specialsBlock(ss) {
  const hits = [];
  for (const x of [...ss].reverse()) {
    const sent = String(x.narrative || "").split(/(?<=\.)\s+/).find((t) => SPECIAL.test(t) && /\bsales?\b/i.test(t) && t.length < 260);
    if (sent) hits.push([fmtDY(x.date), dow(x.date), sent.trim()]);
    if (hits.length >= 8) break;
  }
  if (hits.length < 2) return "";
  return `<ul class="slist">${hits.map(([d, w, t]) => `<li><b>${d}</b><span><strong>${w}</strong>${esc(t)}</span></li>`).join("")}</ul>`;
}

// Pick the first title or description that fits Rank Math length limits.
export const fit60 = (a) => a.find((t) => t.length <= 60) || a.at(-1);
export const fit160 = (a) => a.find((t) => t.length <= 160) || a.at(-1).slice(0, 157) + "...";

// USDA barn names come with a spelling slip, sale days, a repeated town and
// state, or only the town ("Brush"), which says nothing in a page heading.
export function barnName(raw, kw) {
  const n = raw.replace("Commision", "Commission").replace(/\s+-\s+[^-]+,\s*[A-Z]{2}$/, "").replace(/\s*\((mon|tue|wed|thu|fri|sat|sun)[a-z]*\)$/i, "").replace(/^Winter - /, "Winter Livestock - ").trim();
  return /livestock|stock ?yards?|auction|commission|market|exchange|barn|yards|sales?\b|stables/i.test(n) ? n : `${n} Livestock ${/commission/.test(kw || "") ? "Commission" : "Auction"}`;
}

async function renderBarn(env, path, sources, strip) {
  const series = [];
  for (const s of sources) {
    const ss = await livestockSeries(env, s.slug_id);
    if (ss.length) series.push({ src: s, ss, title: await catalogTitle(env, s.slug_id) });
  }
  if (!series.length) return null;
  // Main report: the one with the most head on its latest date.
  series.sort((a, b) => (b.ss.at(-1).receipts || 0) - (a.ss.at(-1).receipts || 0));
  const main = series[0];
  const latest = main.ss.at(-1);
  const h = latest.raw0;
  const name = barnName(h.market_location_name || main.title.split(" - ")[0], kwFor(path, ""));
  const town = h.market_location_city || "";
  const st = h.market_location_state || "";
  const stateName = STATES[st] || st;
  const lastDate = series.map((s) => s.ss.at(-1).date).sort().at(-1);
  // Head count for the newest sale comes from the report that holds that sale (barns with 2 reports).
  const lastSale = series.map((s) => s.ss.at(-1)).find((x) => x.date === lastDate) || latest;
  const kw = kbarn(kwFor(path, `${town} livestock auction`.toLowerCase()));
  // Sheep and goat sales (e.g. Centennial, Fort Collins CO) need their own wording.
  const sg = series.every((s) => /sheep|goat/i.test(s.title));
  const stock = sg ? "sheep and goats" : "cattle";

  // Latest report panels: every class from each source's latest report.
  const panels = [];
  for (const s of series) {
    const lt = s.ss.at(-1);
    for (const [k, rs] of groupClasses(lt.rows)) {
      panels.push([`c${panels.length}`, esc(k), reportTable(rs), `${fmtDY(lt.date)}${series.length > 1 ? " · " + esc(s.src.label || "") : ""} · ${rs.some(perCwt) ? "price per hundredweight" : "price per head"}`]);
      if (panels.length >= 8) break;
    }
  }

  const bench = pickBench(main.ss);
  const pts = main.ss.map((x) => ({ d: x.date, v: benchVal(bench, x.rows) })).filter((x) => x.v != null);
  const bNow = pts.at(-1), bPrev = pts.at(-2);
  const sd = saleDays(main.ss.map((x) => x.date)); if (sd) sd.dates0 = main.ss[0].date;
  const yrPct = pct(lastSale.receipts, lastSale.yr);

  const factsHtml = facts([
    ["LAST SALE", fmtD(lastDate), `${dow(lastDate)}${lastSale.receipts ? " · " + n0(lastSale.receipts) + " head" : ""}`, false],
    bench && bNow ? [bench.short, "$" + n2(bNow.v), bPrev ? `${chg(bNow.v - bPrev.v)[0]} on the last sale` : "per cwt", true] : null,
    lastSale.wk ? ["VS LAST SALE", (lastSale.receipts - lastSale.wk >= 0 ? "+" : "−") + n0(Math.abs(lastSale.receipts - lastSale.wk)), `head, ${n0(lastSale.wk)} last time`, false] : null,
    yrPct != null ? ["VS YEAR AGO", sgn(yrPct) + "%", `head sold, ${n0(lastSale.yr)} a year ago`, false] : sd && sd.next ? ["NEXT SALE", fmtD(sd.next), `${sd.day.slice(0, 3)} · expected`, false] : null,
  ]);

  const trend = pts.length >= 3 ? lineChart("ch1", `${bench.label}, weighted average by sale`, pts.map((x) => fmtD(x.d)), [[bench.label, pts.map((x) => +x.v.toFixed(2))]], { note: "Move across the chart to read each sale." }) : "";
  const rc = main.ss.filter((x) => x.receipts);
  const receiptsHtml = rc.length >= 2 ? `<div class="panel days"><h3 style="margin:0;font-size:16px">Head sold per sale</h3><p class="note" style="margin-top:4px">Receipts as reported by USDA</p>${cols(rc.map((x) => fmtD(x.date)), rc.map((x) => x.receipts))}</div>` : "";

  // Nearby: other MVP barns in the same state.
  const { results: others } = await env.DB.prepare("SELECT path, meta FROM pages WHERE kind = 'barn' AND path != ? AND meta IS NOT NULL").bind(path).all();
  const near = others.map((o) => ({ path: o.path, m: JSON.parse(o.meta) })).filter((o) => o.m.state === st);
  const nearHtml = near.length ? tbl(["SALE BARN", "LAST SALE", "HEAD", "HEADLINE PRICE"], near.map((o) => [`<a href="${o.path}">${esc(o.m.name)}</a><span>${esc(o.m.town)}, ${esc(o.m.state)}</span>`, fmtD(o.m.last), o.m.head ? n0(o.m.head) : "–", o.m.bench ? [`${n2(o.m.bench.v)}<span>${esc(o.m.bench.label)}</span>`, "avg"] : "–"])) : "";

  const calcOpts = [];
  for (const [k, rs] of groupClasses(latest.rows)) {
    const c = rs.filter(perCwt); if (!c.length) continue;
    const top = [...c].sort((a, b) => b.hc - a.hc)[0];
    if (top.p && top.w) calcOpts.push([`${k}, ${weightLabel(top)}`, top.p.toFixed(2), Math.round(top.w)]);
    if (calcOpts.length >= 6) break;
  }

  // Past sales archive (newest first).
  const arch = [...main.ss].reverse().slice(0, 14);
  const archHtml = arch.length >= 2 ? tbl(["SALE", "HEAD", "VS LAST SALE", bench ? bench.short : "HEADLINE", "CHANGE"], arch.map((x, i) => {
    const v = benchVal(bench, x.rows), pv = arch[i + 1] ? benchVal(bench, arch[i + 1].rows) : null;
    return [`${fmtDY(x.date)}<span>${dow(x.date)}</span>`, x.receipts ? n0(x.receipts) : "–", x.receipts && x.wk ? sgn(x.receipts - x.wk) : "–", v != null ? [n2(v), "avg"] : "–", chg(v != null && pv != null ? v - pv : null)];
  }), { foot: "Every USDA-reported sale we hold for this barn. $/cwt, head-weighted." }) : "";
  const prevSale = main.ss.at(-2);
  const wt = sg ? [] : barnWeights(latest.rows, prevSale && prevSale.rows);
  const cmp = sg ? null : await stateCompare(env, stateName, wt, latest.date);
  const sSlide = slideOf(wt, "s");
  const mid = wt.filter((x) => x.s && x.s.hc >= 5).sort((a, b) => b.s.hc - a.s.hc)[0];
  const spr = wt.filter((x) => x.s && x.h);

  const qs = [];
  if (sd) qs.push([`When is the ${esc(name)} sale?`, `USDA reports for this barn have come from a ${sd.day} sale in ${sd.n} of the last ${sd.total} reports${sd.next ? `, so the next sale is likely ${dow(sd.next)}, ${fmtD(sd.next)}` : ""}. Start times, special sales and holiday breaks are set by the barn, so check its own website before you haul.`]);
  if (latest.receipts) qs.push([`How many ${stock} sold at the last ${esc(name)} sale?`, `The ${fmtDY(latest.date)} report counted ${n0(latest.receipts)} head${latest.wk ? `, against ${n0(latest.wk)} at the sale before` : ""}${latest.yr ? ` and ${n0(latest.yr)} a year ago` : ""}.`]);
  if (bench && bNow) qs.push([`What did ${lc(bench.label)} bring at the last sale?`, `At the ${fmtD(bNow.d)} sale, ${lc(bench.label)} averaged $${n2(bNow.v)} per hundredweight${bPrev ? `, ${chg(bNow.v - bPrev.v)[0].replace("▲", "up").replace("▼", "down")} from the sale before` : ""}. This is a head-weighted average of the USDA report rows.`]);
  if (mid) qs.push([`What is a ${n0(mid.k)}–${n0(mid.wbh)} lb steer worth at ${esc(name)}?`, `At the ${fmtD(latest.date)} sale, ${n0(mid.k)}–${n0(mid.wbh)} lb feeder steers averaged $${n2(mid.s.p)} per cwt at ${n0(mid.s.w)} lb, or about $${n0((mid.s.p * mid.s.w) / 100)} a head before commission, yardage and brand fees.`]);
  if (spr.length >= 2) { const d = spr.reduce((t, x) => t + (x.s.p - x.h.p), 0) / spr.length; qs.push([`How much less do heifers bring than steers at ${esc(name)}?`, `Across ${spr.length} weight groups at the ${fmtD(latest.date)} sale, heifers averaged $${n2(Math.abs(d))} per cwt ${d >= 0 ? "less" : "more"} than steers of the same weight. Part of the gap is that buyers expect heifers to gain a little slower in the feedyard.`]); }
  qs.push([`Where do the ${esc(kmid(kw))} prices come from?`, "From the USDA AMS Market News report for this barn. We publish each report after USDA releases it and never fill in a missing sale."]);

  const stSl = stateSlug(stateName);
  const crumbsArr = AUCTION_STATES[stSl] ? [["Home", "/"], ["Livestock auctions", "/livestock-auctions/"], [esc(stateName), `/livestock-auctions/${stSl}/`], [esc(name), path]] : [["Home", "/"], ["Livestock auctions", "/livestock-auctions/"], [esc(name), path]];
  const heroHtml = hero({
    cr: crumbsArr, kick: `SALE BARN · ${esc(town.toUpperCase())}, ${esc(stateName.toUpperCase())} · USDA-REPORTED`,
    h1: esc(name), em: /market$/i.test(name) ? "report" : "market report",
    lede: `${esc(ksent(kw))} results from every USDA-reported sale at ${esc(name)} in ${esc(town)}, ${esc(stateName)}: prices by class and weight, head counts and sale days.`,
    upd: `<span>Updated <b>${fmtDY(lastDate)}</b></span><span>From the USDA AMS sale report</span>`,
    factsHtml,
  });
  const srcList = series.map((s) => esc(s.title)).join("; ");
  const blocks = [
    ["report", `Latest ${esc(kmid(kw))} report`, tabs(sg ? "Class" : "Cattle class", panels), `${dow(lastDate)}, ${fmtDY(lastDate)}${lastSale.receipts ? ` · ${n0(lastSale.receipts)} head` : ""}. Prices in dollars per hundredweight (cwt) of live weight unless marked per head.`, `Source: USDA AMS Market News, ${srcList}.`],
    ["says", "What the report says", (narrBlock(latest.narrative, `USDA AMS reporter's comments, ${fmtD(latest.date)} sale`) + mixBar(groupClasses(latest.rows))), null, "The reporter's comments are copied from the USDA report. Head counts by class are added up from the report rows."],
    ["weights", "Steer and heifer prices by weight", weightsBlock(wt), `Feeder cattle at the ${fmtD(latest.date)} sale, side by side, with the steer-heifer spread and the dollars per head.`],
    ["slide", "Price slide by weight", slideBlock(wt, name), "How much the price per cwt drops as calves get heavier at this barn."],
    ["state", `Compared with the ${esc(stateName)} average`, compareBlock(cmp, name, stateName), null],
    ["trend", "Price trend", trend, "Head-weighted average for the headline class, sale by sale."],
    ["receipts", "Head count by sale", receiptsHtml],
    ["supply", "What came to town", supplyMix(latest.rows), `Share of the ${fmtD(latest.date)} offering by class, from the head counts in the USDA report.`],
    ["archive", "Past sales", archHtml, "One line per USDA-reported sale, newest first."],
    ["specials", "Special sales in the USDA reports", specialsBlock(main.ss), "Lines from the reporter's comments that mention a special, weaned, bred or replacement sale, newest first.", "Quoted from USDA reports. Ask the barn for its own special sale dates."],
    ["schedule", "Sale days", salesBlock(sd, "reports"), "Worked out from the dates of USDA reports for this barn.", "Sale days can change; the barn's own site has the final word."],
    ["nearby", `Other ${esc(stateName)} sale barns`, nearHtml, `Other barns we track in ${esc(stateName)}, from their latest USDA report.`],
    ["value", `What your ${stock} would bring`, calcBlock(calcOpts, 20, sg), `Starts from this barn's ${fmtD(latest.date)} averages. Change any number to fit your ${stock}.`],
    ["read", "How to read this report", sg ? HOW_GOAT : HOW_CATTLE],
    ["faq", "Questions", faq(qs)],
    ["sources", "Sources and method", `<div class="prose"><p>Prices, head counts and the reporter's comments come from the USDA AMS Market News report${series.length > 1 ? "s" : ""} for this barn: ${reportLinks(series.map((s) => [s.src.slug_id, s.title]))}. Averages are weighted by head count.</p><p>Sale days are worked out from the dates of USDA reports. We do not copy prices, schedules or photos from the barn's own website.</p></div>`],
  ];
  applyPlace(path, blocks, qs);
  addRelated(blocks, { path, kind: "barn", state: stateName, slug: stSl, paths: await statePaths(env, stSl), sheep: sg });
  const ld = [crumbsLd(crumbsArr), { "@type": "LocalBusiness", "@id": DOM + path + "#barn", name, address: { "@type": "PostalAddress", addressLocality: town, addressRegion: st, addressCountry: "US" }, mainEntityOfPage: DOM + path }, dataset({ path, name: `${name} sale prices`, description: `${sg ? "Sheep and goat" : "Cattle"} prices by class and weight from each USDA-reported sale at ${name} in ${town}, ${stateName}.`, place: `${town}, ${stateName}`, from: main.ss[0].date, modified: lastDate, based: series.map((s) => `https://mymarketnews.ams.usda.gov/viewReport/${s.src.slug_id}`) }), faqLd(qs)];
  const barnImgs = imageSet(sg ? "barn_sg" : "barn", path, st, kmid(kw));
  const html = page({
    title: fit60([...(/cattle prices/i.test(kw) ? [`${kcap(kw)} by Weight and Class | BarnTicker`, `${kcap(kw)} by Weight | BarnTicker`] : []), `${kcap(kw)} Report & ${sg ? "Sheep and Goat" : "Cattle"} Prices | BarnTicker`, `${kcap(kw)} ${sg ? "Sheep & Goat" : "Cattle"} Prices | BarnTicker`, `${kcap(kw)} Prices | BarnTicker`, `${kcap(kw)} Prices`]),
    desc: fit160([`${ksent(kw)} report from USDA: latest ${sg ? "sheep and goat" : "cattle"} prices at ${name} in ${town}, ${st} by class and weight, with head counts, trend and sale days.`, `${ksent(kw)} report from USDA: latest ${sg ? "sheep and goat" : "cattle"} prices in ${town}, ${st} by class and weight, with head counts and sale days.`, `${ksent(kw)} report from USDA: ${sg ? "sheep and goat" : "cattle"} prices in ${town}, ${st} by class and weight, with head counts.`]),
    path, ld, body: heroHtml + "\n" + doc(blocks), strip, imgs: barnImgs, modified: lastDate,
  });
  return { html, meta: { imgs: barnImgs.map((i) => i.slug), kind: "barn", name, town, state: st, last: lastDate, head: latest.receipts, bench: bNow ? { label: bench.label, key: bench.key, v: bNow.v, chg: bPrev ? bNow.v - bPrev.v : null } : null, goat: series.some((s) => s.ss.at(-1).rows.some((r) => /goat|sheep/i.test(r.com))), sg: sgPrice(latest.rows, prevSale && prevSale.rows), sgr: sgRows(series.map((s) => s.ss.at(-1))), board: boardRows(latest.rows, prevSale && prevSale.rows), sday: sd ? sd.day : null, next: sd ? sd.next : null } };
}

// ---------- state cattle ----------

function weightTable(rows, prevRows, cls) {
  const sel = (rs) => rs.filter((r) => perCwt(r) && /feeder/i.test(r.com) && r.cls === cls && r.wbl != null && /1/.test(r.mg) && /large/i.test(r.fr));
  const cur = sel(rows), prev = sel(prevRows || []);
  const keys = [...new Set(cur.map((r) => r.wbl))].sort((a, b) => a - b);
  const body = [];
  for (const k of keys) {
    const rs = cur.filter((r) => r.wbl === k);
    const hc = rs.reduce((s, r) => s + r.hc, 0);
    if (hc < 5) continue;
    const p = wavg(rs), w = wavg(rs, "w");
    const pr = prev.filter((r) => r.wbl === k);
    const pp = pr.reduce((t, r) => t + r.hc, 0) >= 5 ? wavg(pr) : null;
    body.push({ k, wbh: rs[0].wbh, hc, p, w, ch: pp != null ? p - pp : null });
  }
  return body;
}

async function renderStateCattle(env, path, src, strip) {
  const ss = await livestockSeries(env, src.slug_id);
  if (!ss.length) return null;
  const title = await catalogTitle(env, src.slug_id);
  const latest = ss.at(-1), prev = ss.at(-2);
  const stName = Object.values(STATES).find((n) => title.startsWith(n)) || title.split(" ")[0];
  const st = Object.keys(STATES).find((k) => STATES[k] === stName) || "";
  const wkEnd = latest.raw0.report_end_date || "";
  const kw = kwFor(path, `${stName} cattle prices`.toLowerCase());
  const steers = weightTable(latest.rows, prev?.rows, "Steers");
  const heif = weightTable(latest.rows, prev?.rows, "Heifers");
  const back4 = ss.length >= 5 ? ss.at(-5) : null;
  const s4 = back4 ? weightTable(back4.rows, null, "Steers") : [], h4 = back4 ? weightTable(back4.rows, null, "Heifers") : [];
  const H = ["WEIGHT", "HEAD", "AVG WT", "AVG $/CWT", "$/HEAD", "WEEK", ...(back4 ? ["4 WEEKS"] : [])];
  const rowsOf = (b, b4) => b.map((x) => { const o = (b4 || []).find((y) => y.k === x.k); return [`${n0(x.k)}–${n0(x.wbh)} lb`, n0(x.hc), n0(x.w), [n2(x.p), "avg"], "$" + n0((x.p * x.w) / 100), chg(x.ch), ...(back4 ? [chg(o ? x.p - o.p : null)] : [])]; });
  const foot = `Head-weighted average of all ${esc(stName)} auctions in the USDA weekly summary · medium and large 1`;
  const panels = [];
  if (steers.length) panels.push(["st", "Feeder steers", tbl(H, rowsOf(steers, s4), { foot })]);
  if (heif.length) panels.push(["hf", "Feeder heifers", tbl(H, rowsOf(heif, h4), { foot })]);

  const b56 = (rows) => wavg(rows.filter((r) => perCwt(r) && /feeder/i.test(r.com) && r.cls === "Steers" && r.wbl >= 500 && r.wbh <= 600 && /1/.test(r.mg) && /large/i.test(r.fr)));
  const b78 = (rows) => wavg(rows.filter((r) => perCwt(r) && /feeder/i.test(r.com) && r.cls === "Steers" && r.wbl >= 700 && r.wbh <= 800 && /1/.test(r.mg) && /large/i.test(r.fr)));
  const pts = ss.map((x) => ({ d: x.date, v: b56(x.rows) })).filter((x) => x.v != null);
  const now56 = b56(latest.rows), prev56 = prev ? b56(prev.rows) : null;
  const now78 = b78(latest.rows), prev78 = prev ? b78(prev.rows) : null;

  const slideRows = steers.filter((x) => x.k >= 300 && x.k < 1000);
  const slide = slideRows.length >= 3 ? `<div class="pair"><div class="panel" style="padding:18px"><h3 style="margin:0;font-size:16px">Steer price by weight, $/cwt</h3><p class="note" style="margin-top:4px">Lighter calves bring more per pound</p>${cols(slideRows.map((x) => `${x.k / 100}–${x.wbh / 100}`), slideRows.map((x) => x.p), { fmt: (v) => "$" + n0(v), hi: slideRows.findIndex((x) => x.k === 500) })}</div>
<div class="prose">${(() => { const a = steers.find((x) => x.k === 500), b = steers.find((x) => x.k === 700); return a && b ? `<p>At this week's averages a ${n0(a.w)} lb steer brought <b>$${n0((a.p * a.w) / 100)}</b> and a ${n0(b.w)} lb steer <b>$${n0((b.p * b.w) / 100)}</b>.</p><p>So the extra ${n0(b.w - a.w)} lb was worth about <b>$${n0((b.p * b.w - a.p * a.w) / 100)}</b>, or $${n2((b.p * b.w - a.p * a.w) / 100 / (b.w - a.w))} per pound. Compare that with your cost of gain before you keep calves longer.</p>` : ""; })()}</div></div>` : "";

  const slaughter = groupClasses(latest.rows.filter((r) => /slaughter/i.test(r.com)));
  const cowRows = [];
  for (const [k, rs] of slaughter) {
    const byQ = new Map();
    for (const r of rs.filter(perCwt)) { const q = r.qg || (r.yg ? `Yield grade ${r.yg}` : ""); if (!byQ.has(q)) byQ.set(q, []); byQ.get(q).push(r); }
    for (const [q, qr] of byQ) {
      const hc = qr.reduce((s, r) => s + r.hc, 0); if (hc < 5) continue;
      const p = wavg(qr), w = wavg(qr, "w");
      const pq = prev ? wavg(prev.rows.filter((r) => perCwt(r) && /slaughter/i.test(r.com) && classLabel(r.com, r.cls) === k && (r.qg || (r.yg ? `Yield grade ${r.yg}` : "")) === q)) : null;
      cowRows.push([`${esc(k)}${q ? `<span>${esc(q)}</span>` : ""}`, n0(hc), n0(w), [n2(p), "avg"], "$" + n0((p * w) / 100), chg(pq != null ? p - pq : null)]);
    }
  }
  const cowsHtml = cowRows.length ? tbl(["CLASS", "HEAD", "AVG WT", "AVG $/CWT", "$/HEAD", "WEEK"], cowRows, { foot: "All dressing levels combined, head-weighted" }) : "";

  const { results: barns } = await env.DB.prepare("SELECT path, meta FROM pages WHERE kind = 'barn' AND meta IS NOT NULL").all();
  const myBarns = barns.map((o) => ({ path: o.path, m: JSON.parse(o.meta) })).filter((o) => o.m.state === st);
  const barnsHtml = myBarns.length ? tbl(["SALE BARN", "LAST SALE", "HEAD", "HEADLINE PRICE"], myBarns.map((o) => [`<a href="${o.path}">${esc(o.m.name)}</a><span>${esc(o.m.town)}</span>`, fmtD(o.m.last), o.m.head ? n0(o.m.head) : "–", o.m.bench ? [`${n2(o.m.bench.v)}<span>${esc(o.m.bench.label)}</span>`, "avg"] : "–"])) : "";

  const calcOpts = [];
  for (const [lbl, x] of [["Steers", steers.find((x) => x.k === 500)], ["Steers", steers.find((x) => x.k === 700)], ["Heifers", heif.find((x) => x.k === 500)], ["Heifers", heif.find((x) => x.k === 600)]]) if (x) calcOpts.push([`${lbl} ${n0(x.k)}–${n0(x.wbh)} lb`, x.p.toFixed(2), Math.round(x.w)]);

  const yrPct = pct(latest.receipts, latest.yr);
  const factsHtml = facts([
    now56 != null ? ["STEERS 5–6 CWT", "$" + n2(now56), prev56 != null ? `${chg(now56 - prev56)[0]} on the week` : "per cwt", true] : null,
    now78 != null ? ["STEERS 7–8 CWT", "$" + n2(now78), prev78 != null ? `${chg(now78 - prev78)[0]} on the week` : "per cwt", false] : null,
    latest.receipts ? ["HEAD THIS WEEK", n0(latest.receipts), latest.wk ? `${n0(latest.wk)} last week` : "", false] : null,
    yrPct != null ? ["VS YEAR AGO", sgn(yrPct) + "%", "head sold", false] : null,
  ]);
  const qs = [];
  if (now56 != null) qs.push([`What are ${esc(kmid(kw))} this week?`.replace("are oklahoma cattle market report", "does the Oklahoma cattle market report say"), `In the USDA weekly summary for the week of ${fmtDY(latest.date)}, medium and large 1 steers weighing 500–600 lb averaged $${n2(now56)} per cwt across ${esc(stName)} auctions${now78 != null ? `, and 700–800 lb steers averaged $${n2(now78)}` : ""}.`]);
  if (latest.receipts) qs.push([`How many cattle sold at ${esc(stName)} auctions this week?`, `USDA counted ${n0(latest.receipts)} head${latest.wk ? `, against ${n0(latest.wk)} the week before` : ""}${latest.yr ? ` and ${n0(latest.yr)} a year ago` : ""}.`]);
  qs.push(["How often is this page updated?", `When USDA releases the ${esc(title)}, usually once a week. We check for it several times a day.`]);

  const crumbsArr = [["Home", "/"], ["Cattle prices", "/cattle-prices/"], [esc(stName), path]];
  const heroHtml = hero({
    cr: crumbsArr, kick: `CATTLE PRICES · ${esc(stName.toUpperCase())} · WEEKLY`, h1: `${esc(stName)} cattle prices`, em: "this week",
    lede: `${esc(ksent(kw))} this week: feeder steer, heifer and cull cow prices from USDA-reported auctions in ${esc(stName)}, by weight, with the trend and the barns we track.`,
    upd: `<span>Updated <b>${fmtDY(latest.date)}</b></span><span>From the USDA AMS weekly summary</span>`, factsHtml,
  });
  const blocks = [
    ["prices", `${esc(ksent(kw))} by weight`, tabs("Cattle class", panels), `Week of ${fmtDY(latest.date)}${latest.receipts ? ` · ${n0(latest.receipts)} head` : ""}. $/cwt = dollars per 100 lb live weight.`, `Source: USDA AMS ${esc(title)}.`],
    ["weight", "Price by weight and per head", slide],
    ["slide", "Price slide and value of gain", slideTable(steers), "What each extra 100 lb did to the steer price this week, and what the added pounds were worth.", "Worked out from this week's USDA weight-break averages; the idea follows university extension price-slide guides."],
    ["supply", "What came to town", supplyMix(latest.rows), `Share of this week's ${esc(stName)} auction offering by class.`],
    ["says", "What moved the market", narrBlock(latest.narrative, `USDA AMS ${esc(title)}, week of ${fmtD(latest.date)}`) + mixBar(groupClasses(latest.rows))],
    ["trend", "Price trend", pts.length >= 3 ? lineChart("ch1", `Steers 500–600 lb, ${esc(stName)} weekly average`, pts.map((x) => fmtD(x.d)), [["Steers 500–600 lb", pts.map((x) => +x.v.toFixed(2))]], { note: "Move across the chart for each week." }) : "", "Medium and large 1 steers, 500–600 lb, week by week."],
    ["cows", "Cull cows and bulls", cowsHtml, "Slaughter classes, weekly state average."],
    ["barns", `${esc(stName)} sale barns`, barnsHtml, "Barns we track with their own USDA report page."],
    ["value", "What your cattle would bring", calcBlock(calcOpts), `Uses this week's ${esc(stName)} averages. Your barn may differ.`],
    ["slides", "How price slides work", HOW_SLIDE],
    ["read", "How to read this report", HOW_CATTLE],
    ["faq", "Questions", faq(qs)],
    ["sources", "Sources and method", `<div class="prose"><p>Weekly prices are head-weighted averages of the rows in the USDA AMS ${reportLinks([[src.slug_id, title]])}. Per-head values are average weight times average price.</p><p>We do not show futures or private cash bids.</p></div>`],
  ];
  applyPlace(path, blocks, qs);
  addRelated(blocks, { path, kind: "state_cattle", state: stName, slug: stateSlug(stName), paths: await statePaths(env, stateSlug(stName)) });
  const ld = [crumbsLd(crumbsArr), dataset({ path, name: `${stName} weekly cattle auction prices`, description: `Weekly average feeder and slaughter cattle prices by weight for ${stName} livestock auctions.`, place: stName, modified: latest.date, based: "https://mymarketnews.ams.usda.gov/" }), faqLd(qs)];
  const scImgs = imageSet("state_cattle", path, st, kmid(kw));
  const html = page({ title: (() => { const t = `${kcap(kw)} This Week: Steers & Heifers | BarnTicker`; return t.length <= 60 ? t : `${kcap(kw)} This Week | BarnTicker`; })(), desc: `${ksent(kw)} this week from the USDA auction summary: feeder steer and heifer prices by weight, cull cows, head counts and the price trend.`, path, ld, body: heroHtml + "\n" + doc(blocks), strip, imgs: scImgs, modified: latest.date });
  return { html, meta: { imgs: scImgs.map((i) => i.slug), kind: "state_cattle", name: stName, state: st, last: latest.date, head: latest.receipts, bench: now56 != null ? { label: "Steers 500–600 lb", key: "st56", v: now56, chg: prev56 != null ? now56 - prev56 : null } : null, st78: now78,
    narr: String(latest.narrative || "").slice(0, 700), wk: latest.wk,
    series: ss.map((x) => ({ d: x.date, rc: x.receipts, s56: bq(x.rows, (r) => perCwt(r) && /feeder/i.test(r.com) && r.cls === "Steers" && r.wbl >= 500 && r.wbh <= 600 && /1/.test(r.mg) && /large/i.test(r.fr)), s78: bq(x.rows, (r) => perCwt(r) && /feeder/i.test(r.com) && r.cls === "Steers" && r.wbl >= 700 && r.wbh <= 800 && /1/.test(r.mg) && /large/i.test(r.fr)), h56: bq(x.rows, (r) => perCwt(r) && /feeder/i.test(r.com) && r.cls === "Heifers" && r.wbl >= 500 && r.wbh <= 600 && /1/.test(r.mg) && /large/i.test(r.fr)), h78: bq(x.rows, (r) => perCwt(r) && /feeder/i.test(r.com) && r.cls === "Heifers" && r.wbl >= 700 && r.wbh <= 800 && /1/.test(r.mg) && /large/i.test(r.fr)), cl: bq(x.rows, BOARD[4][1]), bu: bq(x.rows, BOARD[5][1]) })) } };
}

// ---------- hay (direct state reports and hay auctions) ----------

const hayKey = (r) => `${r.cls}|${r.q}|${r.pkg}|${r.pu}`;
const hayLabel = (r) => `${r.cls}${r.pkg ? ", " + lc(r.pkg) : ""}`;

// ---------- hay auction extras: quality premium, state comparison, hay mix ----------

const tonRows = (rows) => rows.filter((r) => /ton/i.test(r.pu) && r.p != null);
const hayType = (r) => (/straw|stalk|stover/i.test(r.cls + " " + r.desc + " " + (r.com || "")) ? "Straw and stalks" : /mix/i.test(r.cls) ? "Mixed" : /alfalfa/i.test(r.cls) ? "Alfalfa" : /grass/i.test(r.cls) ? "Grass" : cap(lc(r.cls || "Other")));
const baleWord = (pkg) => (pkg ? lc(pkg) + (/bale/i.test(pkg) ? "" : " bales") : "");
const QORD = ["Supreme", "Premium/Supreme", "Premium", "Good/Premium", "Good", "Fair/Good", "Fair", "Utility/Fair", "Utility"];
const avgP = (rs) => wavg(rs, "p", "qty") ?? rs.reduce((t, x) => t + x.p, 0) / rs.length;

// Best vs lowest grade inside each hay type and bale, per ton.
function qualityPremium(rows) {
  const g = new Map();
  for (const r of tonRows(rows)) {
    if (!QORD.includes(r.q)) continue;
    const k = hayType(r) + "|" + (r.pkg || "");
    if (!g.has(k)) g.set(k, new Map());
    const m = g.get(k);
    if (!m.has(r.q)) m.set(r.q, []);
    m.get(r.q).push(r);
  }
  const out = [];
  for (const [k, m] of g) {
    const qs = [...m.keys()].sort((a, b) => QORD.indexOf(a) - QORD.indexOf(b));
    if (qs.length < 2) continue;
    const hi = avgP(m.get(qs[0])), lo = avgP(m.get(qs.at(-1)));
    if (!(hi > lo)) continue;
    const [t, pkg] = k.split("|");
    out.push({ t, pkg, qh: qs[0], ql: qs.at(-1), hi, lo, d: hi - lo, pc: lo ? Math.round(((hi - lo) / lo) * 100) : null });
  }
  return out.sort((a, b) => b.d - a.d).slice(0, 6);
}

function premiumBlock(qp, name) {
  if (!qp.length) return "";
  const top = qp[0];
  const lead = `<div class="prose"><p>At the latest sale here, ${esc(top.qh.toLowerCase())} ${esc(top.t === "Mixed" ? "mixed hay" : top.t === "Grass" ? "grass hay" : lc(top.t))}${top.pkg ? ` in ${esc(baleWord(top.pkg))}` : ""} brought <b>$${n2(top.d)} a ton more</b> than ${esc(top.ql.toLowerCase())}${top.pc != null ? `, about ${top.pc}% more` : ""}. Most of that gap comes from the forage test: higher protein and feed value mean less grain or supplement to buy. If your hay tests well, bringing the test report to the sale gives buyers a reason to bid up.</p></div>`;
  return lead + tbl(["HAY AND BALE", "TOP GRADE", "LOWEST GRADE", "GAP $/TON"], qp.map((x) => [`${esc(x.t)}${x.pkg ? `<span>${esc(x.pkg)}</span>` : ""}`, [`${n2(x.hi)}<span>${esc(x.qh)}</span>`, "avg"], [`${n2(x.lo)}<span>${esc(x.ql)}</span>`, "avg"], "$" + n2(x.d) + (x.pc != null ? ` (${x.pc}%)` : "")]), { foot: "Per-ton rows only, weighted by tons sold. Grades as USDA reported them." });
}

function hayMix(rows) {
  const tr = tonRows(rows).filter((r) => r.qty && hayType(r) !== "Straw and stalks");
  const tot = tr.reduce((s, r) => s + r.qty, 0);
  if (tot < 10) return "";
  const m = new Map();
  for (const r of tr) m.set(hayType(r), (m.get(hayType(r)) || 0) + r.qty);
  const items = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v], i) => [k.toUpperCase(), Math.round((v / tot) * 100) + "%", `${n0(v)} of ${n0(tot)} tons`, i === 0]);
  return items.length >= 2 ? facts(items) : "";
}

// Compare with the state direct hay report, from that page's stored meta (no extra query).
function hayStateCompare(sib, st, aAvg, gAvg, latestRows) {
  const sp = sib.map((o) => ({ path: o.path, m: JSON.parse(o.meta) })).find((o) => o.m.kind === "state_hay" && o.m.state === st);
  if (!sp) return null;
  const rows = [];
  if (aAvg != null && sp.m.alfalfa != null) rows.push(["Alfalfa, all grades", aAvg, sp.m.alfalfa]);
  if (gAvg != null && sp.m.grass != null) rows.push(["Grass hay, all grades", gAvg, sp.m.grass]);
  const mine = tonRows(latestRows);
  for (const [lab, key] of [["Alfalfa", "alfRows"], ["Grass", "grassRows"]]) {
    for (const q of QORD) {
      const a = mine.filter((r) => hayType(r) === lab && r.q === q);
      const b = (sp.m[key] || []).filter((x) => x[0] === q && /ton/i.test(x[3] || "") && x[2] != null);
      if (a.length && b.length) rows.push([`${lab}, ${q}`, avgP(a), b.reduce((t, x) => t + x[2], 0) / b.length]);
    }
  }
  return rows.length ? { path: sp.path, name: sp.m.name, last: sp.m.last, rows: rows.slice(0, 8) } : null;
}

function hayCompareBlock(c, name) {
  if (!c) return "";
  const d0 = c.rows[0][1] - c.rows[0][2];
  return `<div class="prose"><p>${esc(c.rows[0][0])} at this auction ran $${n2(Math.abs(d0))} a ton ${d0 >= 0 ? "above" : "below"} the USDA ${esc(c.name)} direct hay average. Auction hay sells load by load in front of buyers, while the direct report covers farm-to-buyer sales across the state, so the two rarely match. See <a href="${c.path}">${esc(c.name)} hay prices</a> for the full state report.</p></div>`
    + tbl(["HAY", "THIS AUCTION", "STATE AVG", "DIFFERENCE"], c.rows.map((r) => [esc(r[0]), [n2(r[1]), "avg"], [n2(r[2]), "avg"], chg(r[1] - r[2])]), { foot: `Auction: latest sale. State: USDA ${esc(c.name)} direct hay report of ${fmtD(c.last)}. $/ton.` });
}

async function renderHay(env, path, srcs, kind, strip) {
  // A market can have more than one USDA report (e.g. a seasonal Saturday sale); merge them by sale date.
  srcs = [...srcs].sort((a, b) => (a.slug_id < b.slug_id ? -1 : 1));
  const reps = [];
  const titles = [];
  for (const s of srcs) { reps.push(...(await loadReports(env, s.slug_id))); titles.push(await catalogTitle(env, s.slug_id)); }
  const title = titles.join("; ");
  const byDate = new Map();
  for (const rep of reps) {
    const raw = expand(rep.body);
    if (!raw.length) continue;
    const e = byDate.get(rep.report_date) || { date: rep.report_date, rows: [], vol: null, h: null };
    if (raw.some((r) => r.average_Price !== undefined || r.wtd_Avg_Price !== undefined)) {
      e.rows.push(...raw.map(hayRow).filter((r) => r.p != null));
      e.h = e.h || raw[0];
    } else if (raw[0].total_Ton !== undefined) {
      e.vol = { tons: num(raw[0].total_Ton), last: num(raw[0].total_Ton_LastReported), yr: num(raw[0].total_Ton_LastYearReported) };
    } else if (raw[0].thisWeek_Volume !== undefined) {
      e.vol = { tons: raw.reduce((s, r) => s + (/ton/i.test(r.price_Unit || "") ? num(r.thisWeek_Volume) || 0 : 0), 0) || null, detail: raw };
    } else if (raw[0].report_narrative !== undefined) {
      e.narr = raw[0].report_narrative;
    }
    byDate.set(rep.report_date, e);
  }
  const dates = [...byDate.values()].filter((e) => e.rows.length).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!dates.length) return null;
  const latest = dates.at(-1), prev = dates.at(-2);
  const h = latest.h || {};
  const narr = latest.narr || latest.rows.length && (latest.h && latest.h.report_narrative) || "";
  const isAuction = kind === "hay_auction";
  // State pages take their state from the URL: USDA files some reports under the
  // office's state (the Idaho report comes from Moses Lake, WA).
  const st = (!isAuction && Object.keys(STATES).find((k) => stateSlug(STATES[k]) === path.split("/")[2])) || h.market_location_state || "";
  const stName = STATES[st] || st;
  const name = isAuction ? (h.market_location_name || titles[0].split(" - ")[0]) : `${stName} hay prices`;
  const town = h.market_location_city || "";

  // Group latest rows by class + package + unit; table rows by quality.
  const sortQ = (q) => { const o = ["Supreme", "Premium/Supreme", "Premium", "Good/Premium", "Good", "Fair/Good", "Fair", "Utility/Fair", "Utility"]; const i = o.indexOf(q); return i < 0 ? 99 : i; };
  const rowsSorted = [...latest.rows].sort((a, b) => a.cls.localeCompare(b.cls) || a.pkg.localeCompare(b.pkg) || sortQ(a.q) - sortQ(b.q));
  const prevMap = new Map();
  if (prev) for (const r of prev.rows) { const k = hayKey(r); if (!prevMap.has(k)) prevMap.set(k, []); prevMap.get(k).push(r); }
  const agg = new Map();
  for (const r of rowsSorted) { const k = hayKey(r); if (!agg.has(k)) agg.set(k, { r, rows: [] }); agg.get(k).rows.push(r); }
  const unitLbl = (pu) => (/bale/i.test(pu) ? "/bale" : /ton/i.test(pu) ? "/ton" : "");
  const body = [...agg.values()].map(({ r, rows }) => {
    const p = wavg(rows, "p", "qty") ?? rows.reduce((t, x) => t + x.p, 0) / rows.length;
    const pmin = Math.min(...rows.map((x) => x.pmin ?? x.p)), pmax = Math.max(...rows.map((x) => x.pmax ?? x.p));
    const pr = prevMap.get(hayKey(r)); const pp = pr ? wavg(pr, "p", "qty") ?? pr.reduce((t, x) => t + x.p, 0) / pr.length : null;
    const qty = rows.reduce((s, x) => s + x.qty, 0);
    const extra = [r.q, r.crop, r.desc, r.use].filter(Boolean).join(" · ");
    return [`${esc(hayLabel(r))}${extra ? `<span>${esc(extra)}</span>` : ""}`, qty ? n0(qty) : "–", pmin === pmax ? n2(pmin) : `${n2(pmin)}–${n2(pmax)}`, [`${n2(p)}${unitLbl(r.pu) === "/bale" ? "<span>per bale</span>" : ""}`, "avg"], chg(pp != null ? p - pp : null)];
  });
  const qtyHead = isAuction ? "TONS" : "QTY";
  const resultsHtml = tbl(["DESCRIPTION", qtyHead, "PRICE RANGE", "AVG $/TON", "LAST REPORT"], body, { foot: `${isAuction ? "Sale of" : "Week of"} ${fmtDY(latest.date)} · prices per ton unless marked per bale · F.O.B.${latest.rows.some((r) => r.mid) ? " · USDA gave asking-price ranges with no average, so AVG is the middle of each range" : ""}` });

  // Trend: the hay type with the most reports, per ton.
  const counts = new Map();
  for (const d of dates) for (const k of new Set(d.rows.filter((r) => /ton/i.test(r.pu)).map(hayKey))) counts.set(k, (counts.get(k) || 0) + 1);
  const tops = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  let trend = "";
  const benchK = tops[0]?.[0];
  let bNow = null, bPrev = null, bLabel = "";
  if (benchK) {
    const [c, q, pkg] = benchK.split("|");
    bLabel = `${q ? q + " " : ""}${lc(c)}${pkg ? ", " + lc(pkg) : ""}`;
    const pts = dates.map((d) => { const rs = d.rows.filter((r) => hayKey(r) === benchK); return { d: d.date, v: rs.length ? wavg(rs, "p", "qty") ?? rs[0].p : null }; }).filter((x) => x.v != null);
    bNow = pts.at(-1); bPrev = pts.at(-2);
    if (pts.length >= 3) trend = lineChart("ch1", `${cap(bLabel)}, avg $/ton by ${isAuction ? "sale" : "report"}`, pts.map((x) => fmtD(x.d)), [[cap(bLabel), pts.map((x) => +x.v.toFixed(2))]], { note: `Last ${pts.length} reports.` });
  }
  const vols = dates.filter((d) => d.vol && d.vol.tons);
  const matrix = gradeMatrix(latest.rows.filter((r) => /alfalfa/i.test(r.cls)), `Alfalfa, ${fmtDY(latest.date)} · weighted average $/ton by grade and bale · F.O.B.`);
  const gmatrix = gradeMatrix(latest.rows.filter((r) => /grass/i.test(r.cls)), `Grass hay, ${fmtDY(latest.date)} · weighted average $/ton · F.O.B.`);
  const lvx = latest.vol;
  const loadsHtml = isAuction && lvx && lvx.tons ? facts([["THIS SALE", n0(lvx.tons), "tons", true], lvx.last ? ["LAST SALE", n0(lvx.last), "tons", false] : null, lvx.yr ? ["YEAR AGO", n0(lvx.yr), "tons", false] : null, lvx.last ? ["CHANGE", sgn(Math.round(((lvx.tons - lvx.last) / lvx.last) * 100)) + "%", "vs last sale", false] : null]) : "";
  const straw = latest.rows.filter((r) => /straw|stalk|stover/i.test(r.cls + " " + r.desc + " " + (r.com || "")));
  const volHtml = isAuction && vols.length >= 2 ? `<div class="panel" style="padding:18px"><h3 style="margin:0;font-size:16px">Tons sold per sale</h3>${cols(vols.map((x) => fmtD(x.date)), vols.map((x) => x.vol.tons))}</div>` : "";
  const sd = saleDays(dates.map((d) => d.date)); if (sd) sd.dates0 = dates[0].date;

  const alfalfa = latest.rows.filter((r) => hayType(r) === "Alfalfa" && /ton/i.test(r.pu));
  const grass = latest.rows.filter((r) => hayType(r) === "Grass" && /ton/i.test(r.pu));
  const aAvg = alfalfa.length ? wavg(alfalfa, "p", "qty") ?? alfalfa[0].p : null;
  const gAvg = grass.length ? wavg(grass, "p", "qty") ?? grass[0].p : null;
  const aBale = aAvg == null ? baleSum(latest.rows, /alfalfa/i) : null;
  const gBale = gAvg == null ? baleSum(latest.rows, /grass/i) : null;
  const baleFact = (lbl, b, hot) => b ? [`${lbl}, ${(b.pkg || "per bale").toUpperCase()}`.slice(0, 28), b.lo === b.hi ? "$" + n2(b.lo) : `$${n0(b.lo)}–${n0(b.hi)}`, `per bale${b.ask ? ", asking price" : ""}`, hot] : null;
  const lv = latest.vol;
  const factsHtml = facts([
    [isAuction ? "LAST SALE" : "LAST REPORT", fmtD(latest.date), lv && lv.tons ? `${n0(lv.tons)} tons` : dow(latest.date), false],
    aAvg != null ? ["ALFALFA, ALL GRADES", "$" + n2(aAvg), "per ton, weighted", true] : baleFact("ALFALFA", aBale, true),
    gAvg != null ? ["GRASS, ALL GRADES", "$" + n2(gAvg), "per ton, weighted", aAvg == null && !aBale] : baleFact("GRASS", gBale, false),
    bNow && bPrev ? [cap(bLabel).toUpperCase().slice(0, 28), "$" + n2(bNow.v), `${chg(bNow.v - bPrev.v)[0]} on the last report`, false] : sd && sd.next && isAuction ? ["NEXT SALE", fmtD(sd.next), "expected", false] : null,
  ]);

  const { results: sib } = await env.DB.prepare("SELECT path, meta FROM pages WHERE kind IN ('state_hay','hay_auction') AND path != ? AND meta IS NOT NULL").bind(path).all();
  const sibs = sib.map((o) => ({ path: o.path, m: JSON.parse(o.meta) })).filter((o) => o.m.kind === kind);
  const nearHtml = sibs.length ? tbl([isAuction ? "HAY AUCTION" : "STATE", "LAST REPORT", "ALFALFA $/TON", "GRASS $/TON"], sibs.map((o) => [`<a href="${o.path}">${esc(o.m.name)}</a>${o.m.town ? `<span>${esc(o.m.town)}, ${esc(o.m.state)}</span>` : ""}`, fmtD(o.m.last), hayCell(o.m, "alfalfa"), hayCell(o.m, "grass")])) : "";

  const qp = isAuction ? qualityPremium(latest.rows) : [];
  const hcmp = isAuction ? hayStateCompare(sib, st, aAvg, gAvg, latest.rows) : null;
  const qs = [];
  if (isAuction && sd) qs.push([`When is the ${esc(name)}?`, `USDA reports for this auction have come from a ${sd.day} sale in ${sd.n} of the last ${sd.total} reports. Check the auction's own website before you haul.`]);
  if (aAvg != null || gAvg != null) qs.push([isAuction ? `What did hay bring at the last sale in ${esc(town || name)}?` : `What is hay selling for in ${esc(stName)}?`, `In the USDA report for ${fmtDY(latest.date)}${aAvg != null ? `, alfalfa averaged $${n2(aAvg)} a ton across all grades` : ""}${gAvg != null ? `${aAvg != null ? " and" : ","} grass hay averaged $${n2(gAvg)} a ton` : ""}. Prices vary a lot with quality and bale type, so check the table for your hay.`]);
  if (aAvg == null && gAvg == null && (aBale || gBale)) qs.push([`What is hay selling for in ${esc(stName)}?`, `The USDA report for ${fmtDY(latest.date)} lists prices per bale${(aBale || gBale).ask ? ", as asking prices," : ""} with no per-ton average${aBale ? `. Alfalfa in ${esc(lc(aBale.pkg) || "small")} bales ran $${n2(aBale.lo)} to $${n2(aBale.hi)} a bale` : ""}${gBale ? `${aBale ? ", and grass" : ". Grass"} hay in ${esc(lc(gBale.pkg) || "small")} bales ran $${n2(gBale.lo)} to $${n2(gBale.hi)} a bale` : ""}. Check the table for each quality and bale type.`]);
  if (qp.length) qs.push([`How much more does top-grade hay bring at this auction?`, `At the ${fmtD(latest.date)} sale, ${esc(qp[0].qh.toLowerCase())} ${esc(qp[0].t === "Mixed" ? "mixed hay" : qp[0].t === "Grass" ? "grass hay" : lc(qp[0].t))}${qp[0].pkg ? ` in ${esc(baleWord(qp[0].pkg))}` : ""} averaged $${n2(qp[0].hi)} a ton against $${n2(qp[0].lo)} for ${esc(qp[0].ql.toLowerCase())}, a gap of $${n2(qp[0].d)} a ton.`]);
  if (hcmp) { const d = hcmp.rows[0][1] - hcmp.rows[0][2]; qs.push([`Is hay at this auction cheaper than the ${esc(hcmp.name)} average?`, `${esc(hcmp.rows[0][0])} at the latest sale was $${n2(Math.abs(d))} a ton ${d >= 0 ? "above" : "below"} the USDA ${esc(hcmp.name)} direct hay average of ${fmtD(hcmp.last)}. Quality and bale mix change from sale to sale, so compare the same grade.`]); }
  qs.push(["What do the quality grades mean?", "USDA grades hay from Supreme to Utility mainly by its forage test (relative feed value and crude protein). Better tests bring more per ton."]);

  const kw = kwFor(path, isAuction ? name.toLowerCase() : `${stName} hay prices`.toLowerCase());
  qs.unshift([isAuction ? `What is the ${esc(kmid(kw))}?` : `Where do the ${esc(kmid(kw))} come from?`, isAuction ? `A hay auction in ${esc(town)}, ${esc(stName)} that USDA AMS Market News reports on. This page shows its prices by hay type, quality and bale from each USDA report.` : `From the USDA AMS ${esc(title)}, which lists sales of alfalfa, grass and mixed hay by quality and bale type. We add each report after USDA releases it.`]);
  const crumbsArr = isAuction ? [["Home", "/"], ["Hay prices", "/hay-prices/"], [esc(name), path]] : [["Home", "/"], ["Hay prices", "/hay-prices/"], [esc(stName), path]];
  const heroHtml = hero({
    cr: crumbsArr,
    kick: isAuction ? `HAY AUCTION · ${esc(stName.toUpperCase())} · USDA-REPORTED` : `HAY PRICES · ${esc(stName.toUpperCase())} · USDA DIRECT HAY REPORT`,
    h1: isAuction ? esc(name) : `${esc(stName)} hay prices`, em: isAuction ? "results" : "this week",
    lede: isAuction ? `${esc(ksent(kw))} results from every USDA-reported sale in ${esc(town)}, ${esc(stName)}: hay prices by type, bale and quality, with the price trend.` : `${esc(ksent(kw))} this week: what alfalfa, grass and mixed hay sold for, by quality and bale type, from the USDA direct hay report.`,
    upd: `<span>Updated <b>${fmtDY(latest.date)}</b></span><span>From USDA AMS</span>`, factsHtml,
  });
  const blocks = [
    ["results", isAuction ? `Latest ${esc(kmid(kw))} results` : `${esc(ksent(kw))} by type and quality`, resultsHtml, `${dow(latest.date)}, ${fmtDY(latest.date)}.`, `Source: USDA AMS ${esc(title)}.`],
    ["grades", "Prices by grade and bale", (matrix || gmatrix) ? `${matrix}${gmatrix ? (matrix ? '<div style="height:14px"></div>' : "") + gmatrix : ""}` : "", "Same report, laid out by USDA quality grade and bale type so you can find your hay fast."],
    ["premium", "What quality is worth here", premiumBlock(qp, name), "The gap between the best and lowest USDA grade for the same hay and bale."],
    ["mix", "What sold by hay type", hayMix(latest.rows), `Share of tons sold at the ${fmtD(latest.date)} sale, by hay type.`],
    ["statecmp", `Compared with the ${esc(stName)} average`, hayCompareBlock(hcmp, name), null],
    ["volume", "Tons this sale vs last sale and a year ago", loadsHtml, "From the volume section of the USDA auction report."],
    ["straw", "Straw and stalks", straw.length ? tbl(["TYPE", "PRICE RANGE", "AVG"], straw.map((r) => [`${esc(hayLabel(r))}${r.desc ? `<span>${esc(r.desc)}</span>` : ""}`, r.pmin != null ? `${n2(r.pmin)}–${n2(r.pmax)}` : "–", [`${n2(r.p)}${/bale/i.test(r.pu) ? "<span>per bale</span>" : ""}`, "avg"]])) : "", "Bedding and roughage reported in the same report."],
    ["notes", "Market notes", narrBlock(narr, `USDA AMS report, ${fmtD(latest.date)}`)],
    ["trend", "Price trend", trend],
    ["loads", "Tons sold", volHtml],
    ["schedule", isAuction ? "Sale days" : "Report days", salesBlock(sd, "reports"), "Worked out from the dates of USDA reports."],
    ["nearby", isAuction ? "Other hay auctions" : "Hay prices in other states", nearHtml],
    ["qual", "USDA hay quality grades", HAY_GRADES, "What Supreme, Premium, Good, Fair and Utility mean in a forage test."],
    ["read", "How to read hay prices", HOW_HAY],
    ["faq", "Questions", faq(qs)],
    ["sources", "Sources and method", `<div class="prose"><p>Prices come from the USDA AMS ${reportLinks(srcs.map((s, i) => [s.slug_id, titles[i]]))}. Averages are weighted by the quantity USDA reports for each row. We do not copy schedules, prices or photos from the market's own website.</p></div>`],
  ];
  applyPlace(path, blocks, qs);
  addRelated(blocks, { path, kind, state: stName, slug: stateSlug(stName), paths: await statePaths(env, stateSlug(stName)) });
  const inTown = [town, stName].filter(Boolean).join(", "); // some USDA reports leave the city blank
  const ld = [crumbsLd(crumbsArr), dataset({ path, name: isAuction ? `${name} results` : `${stName} hay prices`, description: isAuction ? `Hay prices by type, quality grade and bale from each USDA-reported sale at ${name} in ${inTown}.` : `Alfalfa, grass and mixed hay prices by quality grade and bale type in ${stName}, from the USDA AMS direct hay report.`, place: isAuction ? inTown : stName, modified: latest.date, based: srcs.map((s) => `https://mymarketnews.ams.usda.gov/viewReport/${s.slug_id}`) }), faqLd(qs)];
  const hayImgs = imageSet(kind, path, st, kmid(kw));
  const html = page({
    title: isAuction ? `${kcap(kw)} Results & Hay Prices | BarnTicker` : fit60([`${kcap(kw)} This Week: Alfalfa & Grass | BarnTicker`, `${kcap(kw)} This Week, Alfalfa & Grass`]),
    desc: isAuction ? `${ksent(kw)} results from USDA: alfalfa and grass hay prices per ton by bale type and quality, tons sold, sale days and the price trend.` : `${ksent(kw)} this week from the USDA direct hay report: alfalfa, grass and mixed hay per ton by quality and bale type, with the price trend.`,
    path, ld, body: heroHtml + "\n" + doc(blocks), strip, imgs: hayImgs, modified: latest.date,
  });
  return { html, meta: { imgs: hayImgs.map((i) => i.slug), kind, name: isAuction ? name : stName, town: isAuction ? town : "", state: st, last: latest.date, alfalfa: aAvg, grass: gAvg, alfBale: aBale, grassBale: gBale, tons: lv && lv.tons, alfRows: alfalfa.slice(0, 40).map((r) => [r.q, r.pkg, r.p, r.pu]), grassRows: grass.slice(0, 30).map((r) => [r.q, r.pkg, r.p, r.pu]), narr: String(narr || "").slice(0, 500), prevAlf: prev ? (() => { const a = prev.rows.filter((r) => /alfalfa/i.test(r.cls) && /ton/i.test(r.pu)); return a.length ? wavg(a, "p", "qty") ?? a[0].p : null; })() : null } };
}

// Every livestock auction with a recent USDA AMS report, from the report catalog.
// One row per town: the barns and report types USDA publishes there.
async function amsAuctions(env) {
  const { results } = await env.DB.prepare(
    `SELECT c.slug_id, c.report_title t, c.market_types mt, c.published_date pd, (SELECT s.page FROM sources s WHERE s.slug_id = c.slug_id AND s.active = 1 AND s.kind = 'barn' LIMIT 1) pg FROM catalog c
     WHERE c.market_types LIKE '%Livestock%' AND c.market_types NOT LIKE '%Direct%' AND c.report_title NOT LIKE '%Discontinued%'`
  ).all();
  const iso = (pd) => { const m = /^(\d\d)\/(\d\d)\/(\d{4})/.exec(pd || ""); return m ? `${m[3]}-${m[1]}-${m[2]}` : null; };
  const rows = results.map((r) => ({ ...r, d: iso(r.pd) })).filter((r) => r.d);
  const newest = rows.map((r) => r.d).sort().at(-1);
  const cut = new Date(isoToDate(newest).getTime() - 90 * 864e5).toISOString().slice(0, 10);
  const by = new Map();
  for (const r of rows) {
    if (r.d < cut) continue;
    const m = /^(.*?)\s+[-–]\s+([^-–]+?),\s*([A-Z]{2})\b(?:\s*\(([^)]*)\))?\s*$/.exec(r.t.replace(/\s+/g, " ").trim());
    if (!m || !STATES[m[3]]) continue;
    let [, name, town, st, note] = m;
    name = name.replace(/\s+[-–]\s+.*$/, "").trim();
    town = town.replace(/^Ft\.\s/, "Fort ").trim();
    const video = /video/i.test(r.mt) || /video/i.test(name);
    const type = video ? "Video" : /board sale/i.test(r.mt) || /board sale/i.test(name) ? "Board sale" : /sheep|goat/i.test(name) ? "Sheep & goats" : /special/i.test(r.mt) || /special/i.test(name) ? "Special sale" : "Cattle";
    let base = name.replace(/\s+/g, " ");
    const dm = /\s*\((Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*(-Seasonal)?\)/i.exec(base);
    if (dm) { base = base.replace(dm[0], " ").trim(); if (!note) note = dm[1][0].toUpperCase() + dm[1].slice(1, 3).toLowerCase(); }
    base = base.replace(/\s+(Graded Feeder|Graded Slaughter|Graded|Sheep\/Goat|Feeder\/Replacement Cattle|Slaughter\/Replacement Cattle|Slaughter Cattle|Feeder and Replacement|Stock Cow and Pair Special|Feeder Cattle Auction|Calf Auction|Special Feeder|Goat Sale)$/i, "").trim();
    for (let i = 0; i < 4; i++) base = base.replace(/\s*[-–]?\s*(\(Website Catalog\)|Feeder and Replacement Cattle Special|Replacement Cow and Heifer Special|Replacement Cattle Special|Special Feeder Calf Auction|Feeder Cattle Pot Load Sale|Feeder Cattle Board Sale|Cattle Video\/Board Sale|Video\/Board Sale|Cattle Video Auction|Sheep Video\/Internet Auction|Video\/Internet Auction|Cattle Video\/Internet Auction|Sheep (and|&) Goat (Auction|Sale)|Goat Auction|Cattle Special|Board Sale|Feeder Cattle|Cattle Auction|Cattle Sale|Cattle Video Auction)$/i, "").trim();
    base = base || name;
    const k = st + "|" + town.toLowerCase();
    if (!by.has(k)) by.set(k, { st, town, barns: new Set(), types: new Set(), days: new Set(), last: r.d, pg: null });
    const e = by.get(k);
    e.barns.add(base); e.types.add(type);
    if (note && /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/.test(note)) e.days.add(note);
    if (r.d > e.last) e.last = r.d;
    // Two barns in one town (La Junta): link the page named after the town.
    if (r.pg && (!e.pg || r.pg.endsWith(`/${stateSlug(town)}/`))) e.pg = r.pg;
  }
  const norm = (x) => x.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\b(llc|inc|co|company)\b/g, "").replace(/\s+/g, " ").trim();
  const dedupe = (xs) => { const out = []; for (const x of [...xs].sort((a, b) => b.length - a.length)) if (!out.some((y) => norm(y).startsWith(norm(x)))) out.push(x); return out; };
  const WK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return [...by.values()].map((e) => ({ ...e, barns: dedupe(e.barns), days: [...e.days].sort((a, b) => WK.indexOf(a) - WK.indexOf(b)), types: [...e.types], path: e.pg || `/livestock-auctions/${stateSlug(STATES[e.st])}/${stateSlug(e.town)}/` }))
    .sort((a, b) => (STATES[a.st]).localeCompare(STATES[b.st]) || a.town.localeCompare(b.town));
}
const TYPE_ORDER = ["Cattle", "Sheep & goats", "Special sale", "Board sale", "Video"];

// How far apart the state's barns were on the same class at their last sales.
function spreadBlock(stName, ourB, sc) {
  const by = new Map();
  for (const o of ourB) if (o.m.bench && o.m.head >= 50) { const k = o.m.bench.label; if (!by.has(k)) by.set(k, []); by.get(k).push(o); }
  const best = [...by.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  if (!best) return null;
  const newest = best[1].map((o) => o.m.last).sort().at(-1), cut = addDays(newest, -10);
  const xs = best[1].filter((o) => o.m.last >= cut).sort((a, b) => b.m.bench.v - a.m.bench.v);
  if (xs.length < 2) return null;
  const hi = xs[0], lo = xs.at(-1), gap = hi.m.bench.v - lo.m.bench.v, label = lc(best[0]), a = (o) => `<a href="${o.path}">${esc(o.m.name)}</a>`;
  const w = /(\d[\d,]*)\D+(\d[\d,]*) lb/.exec(best[0]), mid = w ? (Number(w[1].replace(",", "")) + Number(w[2].replace(",", ""))) / 2 : null;
  const big = [...ourB].filter((o) => o.m.head).sort((p, q) => q.m.head - p.m.head)[0];
  const up = xs.filter((o) => o.m.bench.chg > 0.5).length, dn = xs.filter((o) => o.m.bench.chg < -0.5).length;
  const bench = sc?.m.bench && sc.m.bench.label === best[0] ? sc.m.bench.v : null, over = bench ? xs.filter((o) => o.m.bench.v > bench).length : 0;
  return ["spread", `How ${stName} barns compare right now`, `<div class="prose"><p>For ${esc(label)}, ${a(hi)} had the highest average among the ${xs.length} barns we follow that sold them between ${fmtD(xs.map((o) => o.m.last).sort()[0])} and ${fmtD(newest)}, at $${n2(hi.m.bench.v)} per cwt. ${a(lo)} had the lowest, at $${n2(lo.m.bench.v)}. ${gap < 1 ? "That is almost no gap at all." : `That is a gap of $${n2(gap)} per cwt${mid ? `, or about $${n0((gap * mid) / 100)} on a ${n0(mid)} lb calf` : ""}.`} ${bench ? `${over === 0 ? "None" : over === xs.length ? "All" : `${over} of ${xs.length}`} came in above the state average of $${n2(bench)}.` : ""}</p><p>${up || dn ? `Prices rose at ${up} of these barns and fell at ${dn} compared with their sale before. ` : ""}${big ? `The biggest run was at ${a(big)}, with ${n0(big.m.head)} head on ${fmtD(big.m.last)}. ` : ""}A gap between barns is not all profit. Grade, flesh, group size and the day's weather differ, so look at the same weight and grade on each barn's page and take off the extra haul.</p></div>`];
}

// ---------- hubs ----------

export async function renderHub(env, path, kind) {
  const strip = await stripInfo(env);
  const { results } = await env.DB.prepare("SELECT path, meta FROM pages WHERE meta IS NOT NULL AND kind IS NOT NULL").all();
  const all = results.map((o) => ({ path: o.path, m: JSON.parse(o.meta) })).filter((o) => o.m.kind);
  if (GRAIN_HUBS[path]) return renderGrainHub(path, kind, all, strip);
  if (SG_HUBS[path]) return renderSgHub(path, kind, all, strip);
  const barns = all.filter((o) => o.m.kind === "barn").sort((a, b) => (b.m.last > a.m.last ? 1 : -1));
  const states = all.filter((o) => o.m.kind === "state_cattle").sort((a, b) => (b.m.bench?.v || 0) - (a.m.bench?.v || 0));
  const hayS = all.filter((o) => o.m.kind === "state_hay");
  const hayA = all.filter((o) => o.m.kind === "hay_auction");
  const grainS = all.filter((o) => o.m.kind === "state_grain");
  let cr, title, desc, kick, h1, em, lede, blocks, factsHtml = "";
  const barnRow = (o) => [`<a href="${o.path}">${esc(o.m.name)}</a><span>${esc(o.m.town)}, ${esc(o.m.state)}</span>`, `${fmtD(o.m.last)}<span>${dow(o.m.last).slice(0, 3)}</span>`, o.m.head ? n0(o.m.head) : "–", o.m.bench ? [`${n2(o.m.bench.v)}<span>${esc(o.m.bench.label)}</span>`, "avg"] : "–", chg(o.m.bench?.chg)];
  const hayRowH = (o) => [`<a href="${o.path}">${esc(o.m.name)}</a>${o.m.town ? `<span>${esc(o.m.town)}, ${esc(o.m.state)}</span>` : ""}`, fmtD(o.m.last), hayCell(o.m, "alfalfa"), hayCell(o.m, "grass")];
  const sgRow = (o) => [barnRow(o)[0], barnRow(o)[1], barnRow(o)[2], o.m.sg ? [`${n2(o.m.sg.v)}<span>${esc(o.m.sg.label)} · ${n0(o.m.sg.hc)} hd</span>`, "avg"] : "–", chg(o.m.sg?.chg)];
  const latestOf = (xs) => xs.map((o) => o.m.last).sort().at(-1);

  if (kind === "hub_auctions") {
    cr = [["Home", "/"], ["Livestock auctions", path]];
    title = "Livestock Auctions: Sale Barn Market Reports | BarnTicker";
    desc = "Livestock auctions with USDA market reports: the last sale, head count, sale day and headline cattle price at each sale barn we track, newest first.";
    kick = "SALE BARNS · UNITED STATES · USDA-REPORTED"; h1 = "Livestock auction"; em = "market reports";
    lede = "Livestock auctions we track, each with its last USDA-reported sale, head count and headline price. Select a sale barn for its full market report.";
    const head = barns.reduce((s, o) => s + (o.m.head || 0), 0);
    factsHtml = facts([["BARNS TRACKED", String(barns.length), "with a USDA reporter", true], ["NEWEST REPORT", barns[0] ? fmtD(barns[0].m.last) : "–", barns[0] ? esc(barns[0].m.name) : "", false], ["HEAD, LAST SALES", n0(head), "latest sale at each barn", false]]);
    const byState = new Map(); for (const o of barns) { const s = STATES[o.m.state] || o.m.state; if (!byState.has(s)) byState.set(s, []); byState.get(s).push(o); }
    for (const c of Object.values(AUCTION_STATES)) if (!byState.has(STATES[c])) byState.set(STATES[c], []);
    blocks = [
      ["latest", "Latest sales at livestock auctions", tbl(["SALE BARN", "LAST SALE", "HEAD", "HEADLINE PRICE", "CHANGE"], barns.map(barnRow), { foot: "Headline price: feeder steers 500–600 lb where reported, else the main class. $/cwt." }), "Newest report first."],
      ["days", "Sale barns by sale day", (() => { const by = new Map(); for (const o of barns) { const d = o.m.sday || dow(o.m.last); if (!by.has(d)) by.set(d, []); by.get(d).push(o); } const order = DAY.filter((d) => by.has(d)); return order.length ? tbl(["DAY", "SALE BARNS", "NEXT EXPECTED"], order.map((d) => [`<b>${d}</b>`, by.get(d).map((o) => `<a href="${o.path}">${esc(o.m.name)}</a> <span style="display:inline">${esc(o.m.state)}</span>`).join("<br>"), by.get(d).map((o) => (o.m.next ? fmtD(o.m.next) : "–")).join("<br>")]), { foot: "Sale day worked out from each barn's USDA report dates. Holiday weeks often skip a sale." }) : ""; })(), "Find a sale on the day you can haul."],
      ["states", "Sale barns by state", `<p class="note">Looking for a sale close to home? <a href="/livestock-auctions/near-me/">Find a livestock auction near you</a>, with every USDA-reported auction by state. Selling by the load? See the latest <a href="/livestock-auctions/superior-livestock-auction/">Superior Livestock Auction</a> video sale.</p><ul class="rel">${[...byState.entries()].sort().map(([s, xs]) => `<li>${AUCTION_STATES[stateSlug(s)] ? `<a href="/livestock-auctions/${stateSlug(s)}/">${esc(s)}</a>` : esc(s)}<small>${xs.map((o) => `<a href="${o.path}">${esc(o.m.name)}</a>`).join(" · ") || "USDA-reported auction list"}</small></li>`).join("")}</ul>`],
      ["sources", "Sources and method", '<div class="prose"><p>Each barn page is built from the <a href="https://mymarketnews.ams.usda.gov/" target="_blank" rel="noopener">USDA AMS Market News</a> report for that barn. Averages are weighted by head count.</p></div>'],
    ];
  } else if (kind === "hub_cattle") {
    cr = [["Home", "/"], ["Cattle prices", path]];
    title = "Feeder Cattle Prices This Week by State | BarnTicker";
    desc = "Feeder cattle prices this week by state from USDA weekly auction summaries: steers 500–600 and 700–800 lb, head counts and the trend across states.";
    kick = "CATTLE PRICES · UNITED STATES · WEEKLY"; h1 = "Feeder cattle prices"; em = "this week";
    lede = "Feeder cattle prices by state from the USDA weekly auction summaries. Select a state for prices by weight, cull cows and its sale barns.";
    const vs = states.filter((o) => o.m.bench);
    const hi = vs[0], lo = vs.at(-1);
    factsHtml = facts([hi ? ["HIGHEST, STEERS 5–6", "$" + n2(hi.m.bench.v), esc(hi.m.name), true] : null, lo ? ["LOWEST, STEERS 5–6", "$" + n2(lo.m.bench.v), esc(lo.m.name), false] : null, ["STATES TRACKED", String(states.length), "USDA weekly summaries", false]]);
    blocks = [
      ["bystate", "Feeder cattle prices by state", tbl(["STATE", "STEERS 5–6", "STEERS 7–8", "HEAD THIS WEEK", "WEEK"], states.map((o) => [`<a href="${o.path}">${esc(o.m.name)}</a><span>week of ${fmtD(o.m.last)}</span>`, o.m.bench ? [n2(o.m.bench.v), "avg"] : "–", o.m.st78 != null ? n2(o.m.st78) : "–", o.m.head ? n0(o.m.head) : "–", chg(o.m.bench?.chg)]), { foot: "$/cwt, medium and large 1, head-weighted state averages from USDA AMS weekly summaries." }), "Highest steer price first."],
      ["receipts", "Head sold this week by state", tbl(["STATE", "THIS WEEK", "WEEK AGO", "CHANGE"], states.filter((o) => o.m.head).sort((a, b) => b.m.head - a.m.head).map((o) => [`<a href="${o.path}">${esc(o.m.name)}</a>`, n0(o.m.head), o.m.wk ? n0(o.m.wk) : "–", o.m.wk ? [sgn(Math.round(((o.m.head - o.m.wk) / o.m.wk) * 100)) + "%", "chg"] : "–"]), { foot: "Receipts from each state's USDA weekly auction summary." }), "Big runs often mean softer prices."],
      ["trend", "All-state steer average, week by week", (() => { const wk = new Map(); for (const o of states) for (const x of o.m.series || []) { if (!x.s56) continue; const k = weekKey(x.d); const e = wk.get(k) || { s: 0, n: 0 }; e.s += x.s56[0] * x.s56[1]; e.n += x.s56[1]; wk.set(k, e); } const ks = [...wk.keys()].sort().slice(-12).filter((k) => wk.get(k).n); return ks.length >= 3 ? lineChart("ch1", "Steers 500–600 lb, all tracked states", ks.map(fmtD), [["Steers 500–600 lb", ks.map((k) => +(wk.get(k).s / wk.get(k).n).toFixed(2))]], { note: "Head-weighted across the state summaries we track." }) : ""; })(), "Medium and large 1 steers, head-weighted across states."],
      ["barns", "Latest sale barn reports", tbl(["SALE BARN", "LAST SALE", "HEAD", "HEADLINE PRICE", "CHANGE"], barns.slice(0, 12).map(barnRow), { foot: `<a href="/livestock-auctions/">All ${barns.length} sale barns →</a>` })],
      ["slides", "How price slides work", HOW_SLIDE],
      ["sources", "Sources and method", '<div class="prose"><p>State prices are head-weighted averages from the weekly cattle auction summary for each state in <a href="https://mymarketnews.ams.usda.gov/" target="_blank" rel="noopener">USDA AMS Market News</a>. We do not show futures or private cash bids.</p></div>'],
    ];
  } else if (kind === "hub_hay" || kind === "hub_alfalfa") {
    const alf = kind === "hub_alfalfa";
    cr = alf ? [["Home", "/"], ["Hay prices", "/hay-prices/"], ["Alfalfa", path]] : [["Home", "/"], ["Hay prices", path]];
    title = alf ? "Alfalfa Hay Prices per Ton This Week | BarnTicker" : "Hay Prices This Week: Alfalfa & Grass by State | BarnTicker";
    desc = alf ? "Alfalfa hay prices per ton this week by quality grade and bale type, from USDA direct hay reports and the hay auctions we track, with each market's average." : "Hay prices this week from USDA direct hay reports and hay auctions: alfalfa and grass per ton by state and auction, by grade and bale type.";
    kick = alf ? "HAY PRICES · ALFALFA · USDA" : "HAY PRICES · UNITED STATES · USDA"; h1 = alf ? "Alfalfa hay prices" : "Hay prices"; em = "this week";
    lede = alf ? "Alfalfa hay prices: what alfalfa sold for per ton in the states and hay auctions we track, by quality and bale type." : "Alfalfa and grass hay prices per ton from USDA state reports and hay auctions. Select a state or auction for prices by quality and bale.";
    const src = [...hayS, ...hayA];
    const alfAll = src.filter((o) => o.m.alfalfa != null);
    factsHtml = facts([["NEWEST REPORT", latestOf(src) ? fmtD(latestOf(src)) : "–", "", true], ["STATE REPORTS", String(hayS.length), "USDA direct hay", false], ["HAY AUCTIONS", String(hayA.length), "USDA-reported", false]]);
    const alfRows = [];
    if (alf) for (const o of alfAll) for (const [q, pkg, p, pu] of o.m.alfRows || []) if (/ton/i.test(pu)) alfRows.push([`<a href="${o.path}">${esc(o.m.name)}</a><span>${esc(q || "")}${pkg ? " · " + esc(lc(pkg)) : ""}</span>`, fmtD(o.m.last), [n2(p), "avg"]]);
    const allAlf = src.flatMap((o) => (o.m.alfRows || []).map(([q, pkg, p, pu]) => ({ q, pkg, p, pu, qty: 0 })));
    const natMatrix = gradeMatrix(allAlf, "Alfalfa, simple average of the latest report from each market we track · $/ton · F.O.B.");
    blocks = alf ? [
      ["grades", "Alfalfa by grade and bale", natMatrix, "Across all states and auctions we track."],
      ["alfalfa", "Alfalfa prices by market", tbl(["MARKET", "LAST REPORT", "$/TON"], alfRows.slice(0, 60), { foot: "Per ton, F.O.B., from the latest USDA report of each market." })],
      ["markets", "Average across all grades", tbl(["MARKET", "LAST REPORT", "ALFALFA $/TON", "GRASS $/TON"], alfAll.map(hayRowH))],
      ["qual", "USDA hay quality grades", HAY_GRADES],
      ["read", "How to read hay prices", HOW_HAY],
      ["sources", "Sources and method", '<div class="prose"><p>From <a href="https://mymarketnews.ams.usda.gov/" target="_blank" rel="noopener">USDA AMS Market News</a> direct hay reports and hay auction reports. Averages are weighted by the quantity reported. To turn a per-ton price into a per-bale price, see <a href="/learn/hay-prices/how-much-does-a-round-bale-of-hay-weigh/">how much a round bale of hay weighs</a>.</p></div>'],
    ] : [
      ["states", "Hay prices by state", tbl(["STATE", "LAST REPORT", "ALFALFA $/TON", "GRASS $/TON"], hayS.map(hayRowH), { foot: "All grades, weighted by quantity · per ton" })],
      ["auctions", "Hay auctions", tbl(["HAY AUCTION", "LAST SALE", "ALFALFA $/TON", "GRASS $/TON"], hayA.map(hayRowH))],
      ["grades", "Alfalfa by grade and bale", natMatrix, "Across all states and auctions we track."],
      ["qual", "USDA hay quality grades", HAY_GRADES],
      ["read", "How to read hay prices", HOW_HAY],
      ["perbale", "Hay prices per bale", HAY_PER_BALE, "USDA mostly reports hay per ton. Here is how to turn that into a price per bale."],
      ["more", "Alfalfa prices", '<ul class="rel"><li><a href="/hay-prices/alfalfa/">Alfalfa hay prices by market and grade</a></li><li><a href="/learn/hay-prices/">Hay price guides</a></li></ul>'],
      ["sources", "Sources and method", '<div class="prose"><p>From <a href="https://mymarketnews.ams.usda.gov/" target="_blank" rel="noopener">USDA AMS Market News</a> direct hay reports (by state) and hay auction reports. Averages are weighted by the quantity reported.</p></div>'],
    ];
  } else if (kind === "hub_states") {
    const STATE_N = new Set([...states, ...hayS, ...barns, ...hayA, ...grainS].map((o) => o.m.state).filter(Boolean)).size;
    cr = [["Home", "/"], ["States", path]];
    title = `Cattle and Hay Prices by State (${STATE_N} States) | BarnTicker`;
    desc = "Cattle and hay prices by state: each state we track with its USDA weekly cattle summary, hay report, sale barns and hay auctions on one list.";
    kick = "STATES · CATTLE · HAY · USDA"; h1 = "Cattle and hay prices"; em = "by state";
    lede = "Every state BarnTicker tracks, with its weekly feeder cattle price, its hay price and the sale barns and hay auctions we report on. Select a state page for the full report.";
    const by = new Map();
    const slot = (code) => { if (!by.has(code)) by.set(code, { cattle: null, hay: null, grain: null, barns: [], hayA: [] }); return by.get(code); };
    for (const o of states) slot(o.m.state).cattle = o;
    for (const o of hayS) slot(o.m.state).hay = o;
    for (const o of grainS) slot(o.m.state).grain = o;
    for (const o of barns) slot(o.m.state).barns.push(o);
    for (const o of hayA) slot(o.m.state).hayA.push(o);
    const codes = [...by.keys()].filter((c) => c).sort((a, b) => (STATES[a] || a).localeCompare(STATES[b] || b));
    const nm = (c) => esc(STATES[c] || c);
    factsHtml = facts([["STATES", String(codes.length), "with at least one page", true], ["CATTLE STATES", String(states.length), "USDA weekly summaries", false], ["HAY STATES", String(hayS.length), "USDA direct hay reports", false], ["SALE BARNS", String(barns.length), "USDA-reported", false]]);
    const rows = codes.map((c) => { const e = by.get(c); return [
      `<b>${nm(c)}</b><span>${esc(c)}</span>`,
      e.cattle ? (e.cattle.m.bench ? [`<a href="${e.cattle.path}">${n2(e.cattle.m.bench.v)}</a><span>steers 5–6, $/cwt</span>`, "avg"] : `<a href="${e.cattle.path}">Cattle prices</a>`) : "–",
      e.hay ? (e.hay.m.alfalfa != null || e.hay.m.grass != null ? [`<a href="${e.hay.path}">${e.hay.m.alfalfa != null ? n2(e.hay.m.alfalfa) : n2(e.hay.m.grass)}</a><span>${e.hay.m.alfalfa != null ? "alfalfa" : "grass"}, $/ton</span>`, "avg"] : e.hay.m.alfBale || e.hay.m.grassBale ? (() => { const b = e.hay.m.alfBale || e.hay.m.grassBale; return `<a href="${e.hay.path}">${n2(b.lo)}–${n2(b.hi)}</a><span>${e.hay.m.alfBale ? "alfalfa" : "grass"}, per bale</span>`; })() : `<a href="${e.hay.path}">Hay prices</a>`) : "–",
      e.grain?.m.crops.corn ? [`<a href="${e.grain.path}">${n2(e.grain.m.crops.corn.avg)}</a><span>corn, $/bu</span>`, "avg"] : e.grain ? `<a href="${e.grain.path}">Grain prices</a>` : "–",
      e.barns.length ? String(e.barns.length) : "–",
      e.hayA.length ? String(e.hayA.length) : "–",
    ]; });
    const weather = (c) => { const s = ST[c]; return s ? [`<a href="/drought-monitor/${s.slug}/">${esc(s.name)} drought map</a>`, `<a href="/rainfall-totals/${s.slug}/">${esc(s.name)} rainfall totals</a>`, SOILS[c] ? `<a href="/soil-temperature/${s.slug}/">${esc(s.name)} soil temperature</a>` : ""].filter(Boolean) : []; };
    const list = codes.map((c) => { const e = by.get(c); const links = [
      e.cattle ? `<a href="${e.cattle.path}">${nm(c)} cattle prices</a>` : "",
      e.hay ? `<a href="${e.hay.path}">${nm(c)} hay prices</a>` : "",
      e.grain ? `<a href="${e.grain.path}">${nm(c)} grain prices</a>` : "",
      AUCTION_STATES[stateSlug(STATES[c] || c)] ? `<a href="/livestock-auctions/${stateSlug(STATES[c])}/">${nm(c)} livestock auctions</a>` : "",
      ...e.barns.map((o) => `<a href="${o.path}">${esc(o.m.name)}</a>`),
      ...e.hayA.map((o) => `<a href="${o.path}">${esc(o.m.name)}</a>`),
    ].filter(Boolean); return `<li>${nm(c)}<small>${[...links, ...weather(c)].join(" · ")}</small></li>`; }).join("")
      + Object.keys(ST).filter((c) => !by.has(c)).map((c) => `<li>${esc(ST[c].name)}<small>${weather(c).join(" · ")}</small></li>`).join("");
    blocks = [
      ["bystate", "Latest prices in each state", tbl(["STATE", "FEEDER STEERS", "HAY", "CORN", "SALE BARNS", "HAY AUCTIONS"], rows, { foot: "Feeder steers: medium and large 1, 500–600 lb, head-weighted weekly state average. Hay: all grades, weighted by quantity, from the latest USDA report. Corn: average country elevator cash bid. A dash means we have no page of that kind for the state yet." }), "States in alphabetical order. Select a price for the state's full page."],
      ["pages", "Every page by state", `<ul class="rel">${list}</ul>`, "Cattle, hay, grain, sale barn and hay auction pages for each state, plus drought and rainfall for all 50."],
      ["what", "How cattle and hay prices by state are reported", `<div class="prose"><p><b>Cattle prices by state</b> come from the USDA weekly cattle auction summary for that state: feeder steers and heifers by weight, slaughter cows and bulls, and the week's head count. <b>Hay prices by state</b> come from the USDA direct hay report: alfalfa and grass hay by quality grade and bale type, per ton. <b>Sale barn pages</b> show one barn's latest USDA-reported sale, and <b>hay auction pages</b> show one hay auction's latest sale.</p><p>Not every state has every kind of report. USDA publishes weekly cattle summaries and hay reports for some states and not others, so a state can have a hay page and no cattle page, or the other way round.</p></div>`],
      ["sources", "Sources and method", '<div class="prose"><p>All figures come from <a href="https://mymarketnews.ams.usda.gov/" target="_blank" rel="noopener">USDA AMS Market News</a> reports. We refresh each page when USDA publishes a new report. See <a href="/about/data/">our data</a> for how we calculate averages.</p></div>'],
    ];
  } else if (kind === "hub_near" || kind === "hub_astate") {
    const ams = await amsAuctions(env);
    const tracked = new Map(barns.map((o) => [o.path, o]));
    const sorted = (xs) => TYPE_ORDER.filter((t) => xs.includes(t));
    const amsRow = (a, withState) => {
      const ours = tracked.get(a.path);
      const nm = a.barns.map(esc).join("<br>");
      return [
        `${ours ? `<a href="${a.path}">${nm}</a>` : `<b>${nm}</b>`}<span>${esc(a.town)}, ${esc(a.st)}${withState ? "" : ""}</span>`,
        sorted(a.types).join(", "),
        ours?.m.sday ? esc(ours.m.sday) : a.days.length ? a.days.join(", ") : "–",
        fmtD(a.last),
        ours ? (ours.m.bench ? [`<a href="${a.path}">${n2(ours.m.bench.v)}</a><span>${esc(ours.m.bench.label)}</span>`, "avg"] : `<a href="${a.path}">Report</a>`) : "–",
      ];
    };
    const foot = (kind === "hub_near" ? "Livestock auction near me list: every" : "Every") + " auction with a USDA AMS Market News report in the last 90 days. Sale day comes from the barn's own USDA reports where we track it. Price: headline class at the last sale, $/cwt, on barns BarnTicker tracks. Always call the barn before you haul.";
    const typesUsed = TYPE_ORDER.filter((t) => ams.some((a) => a.types.includes(t)));
    if (kind === "hub_near") {
      cr = [["Home", "/"], ["Livestock auctions", "/livestock-auctions/"], ["Near me", path]];
      const stN = new Set(ams.map((a) => a.st)).size;
      title = `Livestock Auction Near Me: ${ams.length} Barns by State | BarnTicker`;
      desc = `Find a livestock auction near me: ${ams.length} USDA-reported sale barns and video auctions in ${stN} states, with the sale day, what they sell and the latest prices.`;
      kick = "SALE BARNS · FIND ONE NEAR YOU · USDA-REPORTED"; h1 = "Livestock auction"; em = "near me";
      lede = "Pick your state to see every livestock auction near you that files a USDA market report, what it sells and when. Barns we track link to their full price report.";
      factsHtml = facts([["AUCTION TOWNS", String(ams.length), "with a recent USDA report", true], ["STATES", String(stN), "", false], ["FULL PRICE PAGES", String(ams.filter((a) => tracked.has(a.path)).length), "barns BarnTicker tracks", false]]);
      const codes = [...new Set(ams.map((a) => a.st))].sort((a, b) => STATES[a].localeCompare(STATES[b]));
      const opts = codes.map((c) => `<option value="${c}">${esc(STATES[c])} (${ams.filter((a) => a.st === c).length})</option>`).join("");
      const topts = typesUsed.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("");
      const rowsHtml = ams.map((a) => { const r = amsRow(a, true); return `<tr data-st="${a.st}" data-ty="${esc(sorted(a.types).join("|"))}"><th scope="row">${r[0]}</th><td class="r">${r[1]}</td><td class="r">${r[2]}</td><td class="r">${r[3]}</td>${Array.isArray(r[4]) ? `<td class="r ${r[4][1]}">${r[4][0]}</td>` : `<td class="r">${r[4]}</td>`}</tr>`; }).join("");
      const finder = `<form class="finder" onsubmit="return false" style="display:flex;flex-wrap:wrap;gap:12px;margin:0 0 14px"><label>State <select id="nm-st"><option value="">All states</option>${opts}</select></label><label>Sells <select id="nm-ty"><option value="">Everything</option>${topts}</select></label><output id="nm-n" aria-live="polite"></output></form>
<div class="panel scroll"><table class="tbl minw" id="nm-t"><thead><tr><th scope="col">AUCTION</th><th scope="col" class="r">SELLS</th><th scope="col" class="r">SALE DAY</th><th scope="col" class="r">LAST REPORT</th><th scope="col" class="r">HEADLINE PRICE</th></tr></thead><tbody>${rowsHtml}</tbody><tfoot><tr><td colspan="5">${foot}</td></tr></tfoot></table></div>
<script>(function(){var s=document.getElementById("nm-st"),t=document.getElementById("nm-ty"),o=document.getElementById("nm-n"),rs=document.querySelectorAll("#nm-t tbody tr");function f(){var n=0;rs.forEach(function(r){var ok=(!s.value||r.dataset.st===s.value)&&(!t.value||r.dataset.ty.split("|").indexOf(t.value)>=0);r.hidden=!ok;if(ok)n++});o.textContent=n+" auction"+(n===1?"":"s");try{localStorage.setItem("bt-st",s.value)}catch(e){}}try{var v=localStorage.getItem("bt-st");if(v)s.value=v}catch(e){}s.onchange=t.onchange=f;f()})();</script>`;
      const stLinks = Object.entries(AUCTION_STATES).map(([sl, c]) => `<li><a href="/livestock-auctions/${sl}/">${esc(STATES[c])} livestock auctions</a><small>${ams.filter((a) => a.st === c).length} USDA-reported auction towns</small></li>`).join("");
      blocks = [
        ["finder", "Find a livestock auction near me", finder, "Searching for a livestock auction near me? Choose your state. Your pick is remembered on this device."],
        ["bystate", "Livestock auctions by state", `<ul class="rel">${stLinks}</ul>`, "State pages with every USDA-reported barn and the state's cattle prices."],
        ["days", "Sale barns we track, by sale day", (() => { const by = new Map(); for (const o of barns) { const d = o.m.sday || dow(o.m.last); if (!by.has(d)) by.set(d, []); by.get(d).push(o); } return tbl(["DAY", "SALE BARNS"], DAY.filter((d) => by.has(d)).map((d) => [`<b>${d}</b>`, by.get(d).map((o) => `<a href="${o.path}">${esc(o.m.town)}, ${esc(o.m.state)}</a>`).join(" · ")])); })()],
        ["sources", "Sources and method", '<div class="prose"><p>The list is built from the report catalog of <a href="https://mymarketnews.ams.usda.gov/" target="_blank" rel="noopener">USDA AMS Market News</a>. Many smaller barns have no USDA reporter, so they are not on it; if no livestock auction near me shows up for your county, ask your county Extension office for the local sale barns. Prices come from each barn\'s USDA report.</p></div>'],
      ];
    } else {
      const sl = path.split("/")[2], code = AUCTION_STATES[sl], stName = STATES[code];
      const mine = ams.filter((a) => a.st === code);
      const ourB = barns.filter((o) => o.m.state === code);
      const sc = states.find((o) => o.m.state === code);
      const hs = hayS.find((o) => o.m.state === code);
      cr = [["Home", "/"], ["Livestock auctions", "/livestock-auctions/"], [esc(stName), path]];
      const kwS = kwFor(path, HUB_KW[kind]);
      const kwD = kwS.replace(stName.toLowerCase(), stName).replace(/^sc /, "SC ");
      title = /cattle auction/.test(kwS) ? `${stName} Cattle Auctions: ${mine.length} Sale Barns | BarnTicker` : code === "SC" ? `SC Livestock Auctions: ${mine.length} South Carolina Barns | BarnTicker` : `${stName} Livestock Auctions: ${mine.length} Sale Barns | BarnTicker`;
      desc = `${kwD[0].toUpperCase() + kwD.slice(1)} with USDA reports: ${mine.length} sale barn towns, what each sells, sale days and the latest ${stName} feeder cattle prices.`;
      kick = `LIVESTOCK AUCTIONS · ${esc(stName.toUpperCase())} · USDA-REPORTED`; h1 = `${esc(stName)} livestock`; em = "auctions";
      lede = `${esc(kwD[0].toUpperCase() + kwD.slice(1))} that file a USDA market report, with what each one sells and its last report. Barns we track link to full price reports.`;
      factsHtml = facts([
        ["AUCTION TOWNS", String(mine.length), "USDA-reported", true],
        sc?.m.bench ? ["STEERS 5–6, STATE", "$" + n2(sc.m.bench.v), `week of ${fmtD(sc.m.last)}`, false] : null,
        sc?.m.head ? ["HEAD THIS WEEK", n0(sc.m.head), "state summary", false] : null,
        ["FULL PRICE PAGES", String(ourB.length), "barns we track", false],
      ]);
      const priceLinks = [sc ? `<li><a href="${sc.path}">${esc(stName)} cattle prices this week</a><small>${sc.m.bench ? `Steers 500–600 lb averaged $${n2(sc.m.bench.v)}/cwt in the week of ${fmtD(sc.m.last)}` : "USDA weekly state summary"}</small></li>` : "", hs ? `<li><a href="${hs.path}">${esc(stName)} hay prices</a><small>USDA direct hay report</small></li>` : "", `<li><a href="/livestock-auctions/near-me/">Livestock auctions in other states</a><small>Find one near you</small></li>`].join("");
      blocks = [
        ["list", `${stName} sale barns with USDA reports`, tbl(["AUCTION", "SELLS", "SALE DAY", "LAST REPORT", "HEADLINE PRICE"], mine.map((a) => amsRow(a, false)), { foot }), "Alphabetical by town."],
        ourB.length ? ["latest", `Latest sales at ${stName} barns we track`, tbl(["SALE BARN", "LAST SALE", "HEAD", "HEADLINE PRICE", "CHANGE"], ourB.map(barnRow), { foot: "Headline price: feeder steers 500–600 lb where reported, else the main class. $/cwt." })] : null,
        spreadBlock(stName, ourB, sc),
        ["prices", `${stName} cattle and hay prices`, `<ul class="rel">${priceLinks}</ul>`],
        ["sources", "Sources and method", `<div class="prose"><p>The auction list comes from the report catalog of <a href="https://mymarketnews.ams.usda.gov/" target="_blank" rel="noopener">USDA AMS Market News</a>. A ${esc(stName)} barn without a USDA reporter is not listed, so the list is not every sale barn in the state.</p></div>`],
      ].filter(Boolean);
    }
  } else {
    cr = [["Home", "/"], ["Sheep and goat prices", path]];
    title = "Sheep and Goat Prices at Auction This Week | BarnTicker";
    desc = "Sheep and goat prices from USDA-reported livestock auctions: the latest sale at each barn that sells lambs and goats, how they are graded and priced.";
    kick = "SHEEP & GOATS · USDA-REPORTED"; h1 = "Sheep and goat prices"; em = "this week";
    lede = "Sheep and goat prices from the sale barns we track that sell lambs and goats, with each barn's latest USDA-reported sale and how to read the report.";
    const g = barns.filter((o) => o.m.goat);
    factsHtml = facts([["BARNS", String(g.length), "selling sheep or goats", true], ["NEWEST REPORT", g[0] ? fmtD(g[0].m.last) : "–", g[0] ? esc(g[0].m.name) : "", false]]);
    blocks = [
      ["barns", "Sheep and goat prices by sale barn", tbl(["SALE BARN", "LAST SALE", "HEAD, ALL CLASSES", "KIDS OR LAMBS $/CWT", "CHANGE"], g.map(sgRow), { foot: "Goat kids where the barn reports them per cwt, else slaughter lambs. A dash means the report gave no per-cwt price for either. Weighted average, $/cwt." }), "Newest report first. Each barn page has the full sheep and goat report."],
      ["more", "Prices by class and weight", '<ul class="rel"><li><a href="/goat-prices/">Goat prices this week</a><small>Kids, does, bucks and pygmies, per head and per pound</small></li><li><a href="/sheep-prices/">Sheep and lamb prices this week</a><small>Hair and wool lambs by weight, ewes and rams</small></li></ul>'],
      ["read", "How sheep and goats are priced", HOW_GOAT],
      ["sources", "Sources and method", `<div class="prose"><p>From the sheep and goat sections of each barn's report in <a href="https://mymarketnews.ams.usda.gov/" target="_blank" rel="noopener">USDA AMS Market News</a>.</p></div>`],
    ];
  }
  const newest = latestOf(all) || new Date().toISOString().slice(0, 10);
  const heroHtml = hero({ cr, kick, h1, em, lede, upd: `<span>Updated <b>${fmtDY(newest)}</b></span><span>From USDA AMS</span>`, factsHtml });
  const hubImgs = imageSet(kind, path, kind === "hub_astate" ? AUCTION_STATES[path.split("/")[2]] : "", kwFor(path, HUB_KW[kind]));
  const placeLd = applyPlace(path, blocks, null);
  if (kind === "hub_astate") {
    const sl = path.split("/")[2];
    addRelated(blocks, { path, kind, state: STATES[AUCTION_STATES[sl]], slug: sl, paths: await statePaths(env, sl) });
  } else if (kind !== "hub_states") addRelated(blocks, { path, kind, paths: new Set(), sheep: kind === "hub_goat" });
  const html = page({ title, desc, path, ld: [crumbsLd(cr), placeLd].filter(Boolean), body: heroHtml + "\n" + doc(blocks), strip, imgs: hubImgs, modified: newest });
  return { html, meta: { kind, last: newest, imgs: hubImgs.map((i) => i.slug) } };
}

// <urlset> of all rendered pages; lastmod is the page's last build day.
function pageSitemap(rows) {
  const loc = (p) => DOM + p.replace(/&/g, "&amp;");
  const urls = rows.map((r) => ` <url><loc>${loc(r.path)}</loc>${r.updated_at ? `<lastmod>${String(r.updated_at).slice(0, 10)}</lastmod>` : ""}</url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}
