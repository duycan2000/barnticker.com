// BarnTicker Worker.
// Pages are served from ./public as static assets *before* this code runs,
// so normal page views never invoke the Worker.
// The cron below pulls USDA AMS MyMarketNews (MARS API) data into D1.
// The API key is read only from the AMS_API_KEY secret. Never log or store it.

const API = "https://marsapi.ams.usda.gov/services/v1.2";
const CATALOG_MAX_AGE_DAYS = 7;   // refresh the report list weekly
const MAX_SOURCES_PER_RUN = 8;    // keep each run short and cheap
const LOOKBACK_DAYS = 35;         // how much history each fetch pulls

export default {
  async fetch() {
    return new Response("Not found", { status: 404 });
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
  if (!env.AMS_API_KEY) return note(env, cron, "missing AMS_API_KEY");
  const log = [];
  try {
    log.push(await refreshCatalog(env));
    log.push(await fetchDueSources(env));
  } catch (e) {
    log.push("error: " + (e && e.message ? e.message : e));
  }
  await note(env, cron, log.filter(Boolean).join(" | "));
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

async function fetchDueSources(env) {
  const { results } = await env.DB.prepare(
    `SELECT slug_id, min_hours FROM sources
     WHERE active = 1 AND (last_fetch IS NULL OR (julianday('now') - julianday(last_fetch)) * 24 >= min_hours)
     ORDER BY last_fetch IS NOT NULL, last_fetch LIMIT ?`
  ).bind(MAX_SOURCES_PER_RUN).all();
  if (!results.length) return "";
  const end = new Date();
  const start = new Date(end.getTime() - LOOKBACK_DAYS * 864e5);
  const q = `report_begin_date=${mdy(start)}:${mdy(end)}`;
  const out = [];
  for (const s of results) {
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
            const d = r.report_date || r.report_begin_date || r.published_date || "unknown";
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
          batch.push(ins.bind(s.slug_id, iso, g.name, JSON.stringify(g.rows), now));
        }
        for (let i = 0; i < batch.length; i += 50) await env.DB.batch(batch.slice(i, i + 50));
        status = `ok ${groups.size} groups`;
      }
    } catch (e) {
      status = "error " + (e && e.message ? e.message : e);
    }
    await env.DB.prepare(
      "UPDATE sources SET last_fetch = ?, last_status = ?, last_report_date = COALESCE(?, last_report_date) WHERE slug_id = ?"
    ).bind(new Date().toISOString(), status.slice(0, 300), latest, s.slug_id).run();
    out.push(`${s.slug_id}:${status}`);
  }
  return out.join(", ");
}

// "12/05/2026" -> "2026-12-05"; anything else returned as-is.
function toIso(d) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(String(d));
  return m ? `${m[3]}-${m[1]}-${m[2]}` : String(d);
}
