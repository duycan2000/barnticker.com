// BarnTicker Worker.
// Static files in ./public are served before this code runs, so they never
// invoke the Worker. Data pages are rendered by the cron into D1 and served
// by fetch() below with one D1 read and a cache header.
// The cron below pulls USDA AMS MyMarketNews (MARS API) data into D1.
// The API key is read only from the AMS_API_KEY secret. Never log or store it.

import { renderPages, servePage, stripInfo, contentDate } from "./pages.js";
import { runWeather } from "./weather.js";
import { runCities } from "./raincity.js";
import { runSoil } from "./soil.js";
import { indexNow } from "./ai.js";

const API = "https://marsapi.ams.usda.gov/services/v1.2";
const CATALOG_MAX_AGE_DAYS = 7;   // refresh the report list weekly
const MAX_SOURCES_PER_RUN = 18;   // keep each run short and cheap
const FIRST_LOOKBACK_DAYS = 98;   // first fetch of a source: ~14 weeks for trends
const LOOKBACK_DAYS = 15;         // later fetches only need the last two weeks
const GRAIN_LOOKBACK_DAYS = 6;    // grain bids come out every business day

export default {
  // Only runs when no static file matches (data pages and 404s).
  async fetch(request, env) {
    return servePage(request, env);
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(run(env, event.cron));
  },
};

function auth(env) {
  return { Authorization: "Basic " + btoa(env.AMS_API_KEY + ":") };
}

function mdy(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())}/${d.getUTCFullYear()}`;
}

async function note(env, cron, msg) {
  await env.DB.prepare("INSERT INTO runs (started_at, cron, note) VALUES (?, ?, ?)")
    .bind(new Date().toISOString(), cron || "", String(msg).slice(0, 2000)).run();
}

async function run(env, cron) {
  const since = new Date().toISOString();
  // Weather needs no key and its pages must exist before the sitemap is built.
  try {
    const w = await runWeather(env, await stripInfo(env));
    if (w) await note(env, cron, "weather: " + w);
    const c = await runCities(env, await stripInfo(env));
    if (c) await note(env, cron, "weather: " + c);
    const s = await runSoil(env, await stripInfo(env));
    if (s) await note(env, cron, "weather: " + s);
  } catch (e) {
    await note(env, cron, "weather error: " + (e && e.message));
  }
  if (!env.AMS_API_KEY) return note(env, cron, "missing AMS_API_KEY");
  const log = [];
  try {
    log.push(await refreshCatalog(env));
    const f = await fetchDueSources(env);
    log.push(f.note);
    log.push(await renderPages(env, f.changed));
  } catch (e) {
    log.push("error: " + (e && e.message ? e.message : e));
  }
  await note(env, cron, log.filter(Boolean).join(" | "));
  // Its own note, because the first successful call is what later runs look for.
  try {
    const x = await indexNow(env, since, contentDate);
    if (x) await note(env, cron, x);
  } catch (e) {
    await note(env, cron, "indexnow error " + (e && e.message));
  }
}

async function refreshCatalog(env) {
  const row = await env.DB.prepare("SELECT MAX(updated_at) AS t, COUNT(*) AS n FROM catalog").first();
  const fresh = row && row.n > 0 && Date.now() - Date.parse(row.t) < CATALOG_MAX_AGE_DAYS * 864e5;
  if (fresh) return "";
  const res = await fetch(`${API}/reports`, { headers: auth(env) });
  if (!res.ok) return `catalog http ${res.status}`;
  const data = await res.json();
  const list = Array.isArray(data) ? data : data.results || [];
  const now = new Date().toISOString();
  const j = (v) => (Array.isArray(v) ? v.join("; ") : v == null ? null : String(v));
  const stmt = env.DB.prepare(
    `INSERT INTO catalog (slug_id, slug_name, report_title, markets, market_types, offices, published_date, raw, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?)
     ON CONFLICT(slug_id) DO UPDATE SET slug_name=excluded.slug_name, report_title=excluded.report_title,
       markets=excluded.markets, market_types=excluded.market_types, offices=excluded.offices,
       published_date=excluded.published_date, raw=excluded.raw, updated_at=excluded.updated_at`
  );
  const rows = list.map((r) =>
    stmt.bind(
      String(r.slug_id), r.slug_name ?? null, r.report_title ?? r.report_name ?? null,
      j(r.markets), j(r.market_types), j(r.offices), r.published_date ?? null,
      JSON.stringify(r).slice(0, 4000), now
    )
  );
  for (let i = 0; i < rows.length; i += 100) await env.DB.batch(rows.slice(i, i + 100));
  return `catalog ${rows.length}`;
}

// A source is due when it has never been fetched, or when min_hours have
// passed AND its next report could be out (gap_days after the last report
// date: 5 for weekly sales, 10 for weekly state summaries, 12 for biweekly
// direct hay, 1 for daily grain bids, which go first because they age fastest).
// Barns on or just after their usual sale weekday go before other barns, so a
// long holiday gap at many barns does not hold up fresh reports.
// A weekly safety refetch catches USDA corrections. So most
// runs call USDA only for the few markets that just held a sale.
async function fetchDueSources(env) {
  const { results } = await env.DB.prepare(
    `SELECT slug_id, min_hours, last_fetch, page, kind FROM sources
     WHERE active = 1 AND (
       last_fetch IS NULL
       OR ((julianday('now') - julianday(last_fetch)) * 24 >= min_hours
           AND (last_report_date IS NULL OR date('now') >= date(last_report_date, '+' || gap_days || ' days')))
       OR (julianday('now') - julianday(last_fetch)) >= 7)
     ORDER BY last_fetch IS NOT NULL, kind != 'state_grain',
       (kind = 'barn' AND CAST(julianday(date('now')) - julianday(COALESCE(last_report_date, date('now'))) AS INTEGER) % 7 > 1),
       last_fetch LIMIT ?`
  ).bind(MAX_SOURCES_PER_RUN).all();
  if (!results.length) return { note: "", changed: new Set() };
  const end = new Date();
  const out = [];
  const changed = new Set();
  for (const s of results) {
    const days = !s.last_fetch ? FIRST_LOOKBACK_DAYS : s.kind === "state_grain" ? GRAIN_LOOKBACK_DAYS : LOOKBACK_DAYS;
    const q = `report_begin_date=${mdy(new Date(end.getTime() - days * 864e5))}:${mdy(end)}`;
    let status = "ok", latest = null;
    try {
      const res = await fetch(`${API}/reports/${encodeURIComponent(s.slug_id)}?allSections=true&q=${q}`, { headers: auth(env) });
      if (!res.ok) {
        status = `http ${res.status}`;
      } else {
        const data = await res.json();
        // Response is either { results: [...] } or an array of sections
        // [{ reportSection, results: [...] }]. Group rows by report date.
        const sections = Array.isArray(data)
          ? data.map((x) => ({ name: x.reportSection || x.report_section || "", rows: x.results || [] }))
          : [{ name: "", rows: data.results || [] }];
        const groups = new Map();
        for (const sec of sections) {
          for (const r of sec.rows) {
            const d = r.report_date || r.report_Date || r.report_begin_date || r.published_date || "unknown";
            const key = d + "\u0000" + sec.name;
            if (!groups.has(key)) groups.set(key, { d, name: sec.name, rows: [] });
            groups.get(key).rows.push(r);
          }
        }
        const now = new Date().toISOString();
        const ins = env.DB.prepare(
          `INSERT INTO reports (slug_id, report_date, section, body, fetched_at) VALUES (?,?,?,?,?)
           ON CONFLICT(slug_id, report_date, section) DO UPDATE SET body=excluded.body, fetched_at=excluded.fetched_at`
        );
        const batch = [];
        for (const g of groups.values()) {
          const iso = toIso(g.d);
          if (!latest || iso > latest) latest = iso;
          const body = JSON.stringify(compact(g.rows));
          batch.push(ins.bind(s.slug_id, iso, g.name, body, now));
        }
        for (let i = 0; i < batch.length; i += 50) await env.DB.batch(batch.slice(i, i + 50));
        status = `ok ${groups.size} groups`;
        if (groups.size) changed.add(s.page);
      }
    } catch (e) {
      status = "error " + (e && e.message ? e.message : e);
    }
    await env.DB.prepare(
      "UPDATE sources SET last_fetch = ?, last_status = ?, last_report_date = COALESCE(?, last_report_date) WHERE slug_id = ?"
    ).bind(new Date().toISOString(), status.slice(0, 300), latest, s.slug_id).run();
    out.push(`${s.slug_id}:${status}`);
  }
  return { note: out.join(", "), changed };
}

// Keys that say nothing a page needs.
const DROP = new Set(["slug_name", "office_code", "office_city", "office_state", "group", "category",
  "market_type_category", "report_end_date", "comments_commodity", "offspring_weight_est"]);

// Store a report as { h: keys shared by every row, c: other keys, r: rows of values }.
// Cuts the stored size several times over without guessing at the schema,
// which differs between cattle, hay auction and direct hay reports.
function compact(rows) {
  const keys = new Set();
  for (const r of rows) for (const k of Object.keys(r)) if (!DROP.has(k)) keys.add(k);
  const h = {}, c = [];
  for (const k of keys) {
    const v0 = JSON.stringify(rows[0][k] ?? null);
    if (rows.every((r) => JSON.stringify(r[k] ?? null) === v0)) { if (rows[0][k] != null) h[k] = rows[0][k]; }
    else c.push(k);
  }
  return { h, c, r: rows.map((r) => c.map((k) => r[k] ?? null)) };
}

// "12/05/2026" -> "2026-12-05"; anything else returned as-is.
function toIso(d) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(String(d));
  return m ? `${m[3]}-${m[1]}-${m[2]}` : String(d);
}

