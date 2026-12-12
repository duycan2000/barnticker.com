// Renders BarnTicker data pages from the USDA AMS reports stored in D1 and
// serves them. Rendering runs in the cron, only for pages whose data changed,
// so a page view costs one D1 read and no USDA call.
import {
  page, crumbsLd, facts, doc, hero, lineChart, cols, faq, faqLd, tbl, chg, tabs, calcBlock,
  esc, n0, n2, DOM,
} from "./html.js";

const MAX_PAGES_PER_RUN = 60;
const STATES = { AL: "Alabama", AR: "Arkansas", AZ: "Arizona", CA: "California", CO: "Colorado", FL: "Florida", GA: "Georgia", IA: "Iowa", ID: "Idaho", IL: "Illinois", IN: "Indiana", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", MN: "Minnesota", MO: "Missouri", MS: "Mississippi", MT: "Montana", NC: "North Carolina", ND: "North Dakota", NE: "Nebraska", NM: "New Mexico", NY: "New York", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VA: "Virginia", WA: "Washington", WI: "Wisconsin", WV: "West Virginia", WY: "Wyoming" };
const HUBS = {
  "/livestock-auctions/": "hub_auctions",
  "/cattle-prices/": "hub_cattle",
  "/hay-prices/": "hub_hay",
  "/hay-prices/alfalfa/": "hub_alfalfa",
  "/sheep-goat-prices/": "hub_goat",
};
const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// ---------- serving ----------

export async function servePage(request, env) {
  const url = new URL(request.url);
  let path = url.pathname;
  if (request.method === "GET" || request.method === "HEAD") {
    if (!path.endsWith("/") && !/\.[a-z0-9]+$/i.test(path)) {
      return Response.redirect(url.origin + path + "/" + url.search, 301);
    }
    const row = await env.DB.prepare("SELECT html, updated_at FROM pages WHERE path = ? AND html IS NOT NULL").bind(path).first();
    if (row) {
      return new Response(request.method === "HEAD" ? null : row.html, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "public, max-age=300, s-maxage=1800",
          "x-robots-tag": "noindex, nofollow",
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
const fmtD = (iso) => { const d = isoToDate(iso); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; };
const fmtDY = (iso) => { const d = isoToDate(iso); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`; };
const dow = (iso) => DAY[isoToDate(iso).getUTCDay()];
const addDays = (iso, n) => new Date(isoToDate(iso).getTime() + n * 864e5).toISOString().slice(0, 10);
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");
const lc = (s) => String(s || "").toLowerCase();
const pct = (a, b) => (a && b ? Math.round(((a - b) / b) * 100) : null);
const sgn = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v);

// Expand a stored { h, c, r } body back into row objects.
function expand(body) {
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
function lsRow(r) {
  return {
    com: r.commodity || "", cls: r.class || "", fr: r.frame || "", mg: r.muscle_grade || "",
    qg: r.quality_grade_name && r.quality_grade_name !== "N/A" ? r.quality_grade_name : "", lot: r.lot_desc && r.lot_desc !== "None" ? r.lot_desc : "",
    dr: r.dressing || "", yg: r.yield_grade || "", age: r.age || "", preg: r.pregnancy_stage || "",
    hc: num(r.head_count) || 0, wmin: num(r.avg_weight_min), wmax: num(r.avg_weight_max), w: num(r.avg_weight),
    pmin: num(r.avg_price_min), pmax: num(r.avg_price_max), p: num(r.avg_price),
    wbl: num(r.weight_break_low), wbh: num(r.weight_break_high), pu: r.price_unit || "",
  };
}
// Normalised hay row (auction "Price" section or direct "Report Details").
function hayRow(r) {
  return {
    cls: r.class || r.commodity || "", q: r.quality || "", pkg: r.pkg || r.package || "",
    crop: r.crop || r.crop_Age || "", desc: r.desc && r.desc !== "None" ? r.desc : "",
    pu: r.price_Unit || r.price_unit || "", pmin: num(r.min_Price ?? r.price_Min), pmax: num(r.max_Price ?? r.price_Max),
    p: num(r.average_Price ?? r.wtd_Avg_Price), qty: num(r.current_Quantity ?? r.quantity) || 0,
    use: r.use || "", sale: r.sale_Type || "",
  };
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
async function catalogTitle(env, slug) {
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
  const { results } = await env.DB.prepare("SELECT path FROM pages WHERE dirty = 1 LIMIT ?").bind(MAX_PAGES_PER_RUN).all();
  const leaf = results.map((r) => r.path).filter((p) => !HUBS[p]);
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
        await env.DB.prepare(
          `INSERT INTO pages (path, html, meta, kind, updated_at, dirty) VALUES (?,?,?,?,?,0)
           ON CONFLICT(path) DO UPDATE SET html=excluded.html, meta=excluded.meta, kind=excluded.kind, updated_at=excluded.updated_at, dirty=0`
        ).bind(path, out.html, JSON.stringify(out.meta), kind, new Date().toISOString()).run();
      } catch (e) {
        done.push(path + " error " + (e && e.message));
      }
    }
  }
  return done.length ? `rendered ${done.length}: ${done.join(", ")}${pending.n ? ` | ${pending.n} left` : ""}` : "";
}

async function stripInfo(env) {
  const r = await env.DB.prepare("SELECT MAX(last_report_date) d, COUNT(DISTINCT page) n FROM sources WHERE active = 1 AND last_report_date IS NOT NULL").first();
  if (!r || !r.d) return {};
  return {
    html: `<div class="strip" role="note"><div class="wrap"><span>USDA reports through <b>${fmtD(r.d)}</b></span><span><b>${r.n}</b> markets tracked</span><span>noindex preview</span><a href="/templates/about-data.html">How we report</a></div></div>`,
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
  if (kind === "state_hay" || kind === "hay_auction") return renderHay(env, path, sources[0], kind, strip);
  return null;
}

// ---------- shared livestock pieces ----------

function reportTable(rows, { compare = null } = {}) {
  // rows from one class group, one date
  const cwt = rows.some(perCwt);
  const sorted = [...rows].sort((a, b) => (a.wbl ?? a.w ?? 0) - (b.wbl ?? b.w ?? 0) || (b.hc - a.hc));
  const head = ["DESCRIPTION", "HEAD", "WT RANGE", "AVG WT", "PRICE RANGE", cwt ? "AVG $/CWT" : "AVG $/HEAD"];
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
    ];
  });
  return tbl(head, body);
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

function narrBlock(text, footer) {
  if (!text) return "";
  const paras = String(text).split(/\n+|(?<=\.)\s{2,}/).map((s) => s.trim()).filter(Boolean);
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

// ---------- barn ----------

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
  const name = h.market_location_name || main.title.split(" - ")[0];
  const town = h.market_location_city || "";
  const st = h.market_location_state || "";
  const stateName = STATES[st] || st;
  const lastDate = series.map((s) => s.ss.at(-1).date).sort().at(-1);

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
  const yrPct = pct(latest.receipts, latest.yr);

  const factsHtml = facts([
    ["LAST SALE", fmtD(lastDate), `${dow(lastDate)}${latest.receipts ? " · " + n0(latest.receipts) + " head" : ""}`, false],
    bench && bNow ? [bench.short, "$" + n2(bNow.v), bPrev ? `${chg(bNow.v - bPrev.v)[0]} on the last sale` : "per cwt", true] : null,
    latest.wk ? ["VS LAST SALE", (latest.receipts - latest.wk >= 0 ? "+" : "−") + n0(Math.abs(latest.receipts - latest.wk)), `head, ${n0(latest.wk)} last time`, false] : null,
    yrPct != null ? ["VS YEAR AGO", sgn(yrPct) + "%", `head sold, ${n0(latest.yr)} a year ago`, false] : sd && sd.next ? ["NEXT SALE", fmtD(sd.next), `${sd.day.slice(0, 3)} · expected`, false] : null,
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

  const qs = [];
  if (sd) qs.push([`When is the ${esc(name)} sale?`, `USDA reports for this barn have come from a ${sd.day} sale in ${sd.n} of the last ${sd.total} reports${sd.next ? `, so the next sale is likely ${dow(sd.next)}, ${fmtD(sd.next)}` : ""}. Start times, special sales and holiday breaks are set by the barn, so check its own website before you haul.`]);
  if (latest.receipts) qs.push([`How many cattle sold at the last ${esc(name)} sale?`, `The ${fmtDY(latest.date)} report counted ${n0(latest.receipts)} head${latest.wk ? `, against ${n0(latest.wk)} at the sale before` : ""}${latest.yr ? ` and ${n0(latest.yr)} a year ago` : ""}.`]);
  if (bench && bNow) qs.push([`What did ${lc(bench.label)} bring at the last sale?`, `At the ${fmtD(bNow.d)} sale, ${lc(bench.label)} averaged $${n2(bNow.v)} per hundredweight${bPrev ? `, ${chg(bNow.v - bPrev.v)[0].replace("▲", "up").replace("▼", "down")} from the sale before` : ""}. This is a head-weighted average of the USDA report rows.`]);
  qs.push(["Where do these numbers come from?", "From the USDA AMS Market News report for this barn. We publish each report after USDA releases it and never fill in a missing sale."]);

  const crumbsArr = [["Home", "/"], ["Livestock auctions", "/livestock-auctions/"], [esc(name), path]];
  const heroHtml = hero({
    cr: crumbsArr, kick: `SALE BARN · ${esc(town.toUpperCase())}, ${esc(stateName.toUpperCase())} · USDA-REPORTED`,
    h1: esc(name), em: "market report",
    lede: `Prices from every USDA-reported sale at ${esc(name)} in ${esc(town)}, ${esc(stateName)}, by class and weight, plus head counts and sale days.`,
    upd: `<span>Updated <b>${fmtDY(lastDate)}</b></span><span>From the USDA AMS sale report</span>`,
    factsHtml,
  });
  const srcList = series.map((s) => esc(s.title)).join("; ");
  const blocks = [
    ["report", "Latest market report", tabs("Cattle class", panels), `${dow(lastDate)}, ${fmtDY(lastDate)}${latest.receipts ? ` · ${n0(latest.receipts)} head` : ""}. Prices in dollars per hundredweight (cwt) of live weight unless marked per head.`, `Source: USDA AMS Market News, ${srcList}.`],
    ["says", "What the report says", (narrBlock(latest.narrative, `USDA AMS reporter's comments, ${fmtD(latest.date)} sale`) + mixBar(groupClasses(latest.rows))), null, "The reporter's comments are copied from the USDA report. Head counts by class are added up from the report rows."],
    ["trend", "Price trend", trend, "Head-weighted average for the headline class, sale by sale."],
    ["receipts", "Head count by sale", receiptsHtml],
    ["schedule", "Sale days", salesBlock(sd, "reports"), "Worked out from the dates of USDA reports for this barn.", "Sale days can change; the barn's own site has the final word."],
    ["nearby", `Other ${esc(stateName)} sale barns`, nearHtml, `Other barns we track in ${esc(stateName)}, from their latest USDA report.`],
    ["value", "What your cattle would bring", calcBlock(calcOpts), `Starts from this barn's ${fmtD(latest.date)} averages. Change any number to fit your cattle.`],
    ["faq", "Questions", faq(qs)],
    ["sources", "Sources and method", `<div class="prose"><p>Prices, head counts and the reporter's comments come from the USDA AMS Market News report${series.length > 1 ? "s" : ""} for this barn: ${srcList}. Averages are weighted by head count.</p><p>Sale days are worked out from the dates of USDA reports. We do not copy prices, schedules or photos from the barn's own website.</p></div>`],
  ];
  const ld = [crumbsLd(crumbsArr), { "@type": "LocalBusiness", "@id": DOM + path + "#barn", name, address: { "@type": "PostalAddress", addressLocality: town, addressRegion: st, addressCountry: "US" }, url: DOM + path }, faqLd(qs)];
  const html = page({
    title: `${name} Market Report & Cattle Prices | BarnTicker`,
    desc: `Latest ${name} (${town}, ${st}) market report from USDA: prices by class and weight, head counts and sale days.`,
    path, ld, body: heroHtml + "\n" + doc(blocks), strip,
  });
  return { html, meta: { kind: "barn", name, town, state: st, last: lastDate, head: latest.receipts, bench: bNow ? { label: bench.label, key: bench.key, v: bNow.v, chg: bPrev ? bNow.v - bPrev.v : null } : null, goat: series.some((s) => s.ss.at(-1).rows.some((r) => /goat|sheep/i.test(r.com))) } };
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
    const pp = wavg(prev.filter((r) => r.wbl === k));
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
  const steers = weightTable(latest.rows, prev?.rows, "Steers");
  const heif = weightTable(latest.rows, prev?.rows, "Heifers");
  const H = ["WEIGHT", "HEAD", "AVG WT", "AVG $/CWT", "$/HEAD", "WEEK"];
  const rowsOf = (b) => b.map((x) => [`${n0(x.k)}–${n0(x.wbh)} lb`, n0(x.hc), n0(x.w), [n2(x.p), "avg"], "$" + n0((x.p * x.w) / 100), chg(x.ch)]);
  const foot = `Head-weighted average of all ${esc(stName)} auctions in the USDA weekly summary · medium and large 1`;
  const panels = [];
  if (steers.length) panels.push(["st", "Feeder steers", tbl(H, rowsOf(steers), { foot })]);
  if (heif.length) panels.push(["hf", "Feeder heifers", tbl(H, rowsOf(heif), { foot })]);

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
  if (now56 != null) qs.push([`What are cattle prices in ${esc(stName)} this week?`, `In the USDA weekly summary for the week of ${fmtDY(latest.date)}, medium and large 1 steers weighing 500–600 lb averaged $${n2(now56)} per cwt across ${esc(stName)} auctions${now78 != null ? `, and 700–800 lb steers averaged $${n2(now78)}` : ""}.`]);
  if (latest.receipts) qs.push([`How many cattle sold at ${esc(stName)} auctions this week?`, `USDA counted ${n0(latest.receipts)} head${latest.wk ? `, against ${n0(latest.wk)} the week before` : ""}${latest.yr ? ` and ${n0(latest.yr)} a year ago` : ""}.`]);
  qs.push(["How often is this page updated?", `When USDA releases the ${esc(title)}, usually once a week. We check for it several times a day.`]);

  const crumbsArr = [["Home", "/"], ["Cattle prices", "/cattle-prices/"], [esc(stName), path]];
  const heroHtml = hero({
    cr: crumbsArr, kick: `CATTLE PRICES · ${esc(stName.toUpperCase())} · WEEKLY`, h1: `${esc(stName)} cattle prices`, em: "this week",
    lede: `Feeder steer, heifer and cull cow prices from USDA-reported auctions in ${esc(stName)}, by weight, with the trend and the barns we track.`,
    upd: `<span>Updated <b>${fmtDY(latest.date)}</b></span><span>From the USDA AMS weekly summary</span>`, factsHtml,
  });
  const blocks = [
    ["prices", "Prices by weight", tabs("Cattle class", panels), `Week of ${fmtDY(latest.date)}${latest.receipts ? ` · ${n0(latest.receipts)} head` : ""}. $/cwt = dollars per 100 lb live weight.`, `Source: USDA AMS ${esc(title)}.`],
    ["weight", "Price by weight and per head", slide],
    ["says", "What moved the market", narrBlock(latest.narrative, `USDA AMS ${esc(title)}, week of ${fmtD(latest.date)}`) + mixBar(groupClasses(latest.rows))],
    ["trend", "Price trend", pts.length >= 3 ? lineChart("ch1", `Steers 500–600 lb, ${esc(stName)} weekly average`, pts.map((x) => fmtD(x.d)), [["Steers 500–600 lb", pts.map((x) => +x.v.toFixed(2))]], { note: "Move across the chart for each week." }) : "", "Medium and large 1 steers, 500–600 lb, week by week."],
    ["cows", "Cull cows and bulls", cowsHtml, "Slaughter classes, weekly state average."],
    ["barns", `${esc(stName)} sale barns`, barnsHtml, "Barns we track with their own USDA report page."],
    ["value", "What your cattle would bring", calcBlock(calcOpts), `Uses this week's ${esc(stName)} averages. Your barn may differ.`],
    ["faq", "Questions", faq(qs)],
    ["sources", "Sources and method", `<div class="prose"><p>Weekly prices are head-weighted averages of the rows in the USDA AMS ${esc(title)}. Per-head values are average weight times average price.</p><p>We do not show futures or private cash bids.</p></div>`],
  ];
  const ld = [crumbsLd(crumbsArr), { "@type": "Dataset", name: `${stName} weekly cattle auction prices`, description: `Weekly average feeder and slaughter cattle prices by weight for ${stName} livestock auctions.`, url: DOM + path, spatialCoverage: { "@type": "Place", name: `${stName}, United States` }, isBasedOn: "https://mymarketnews.ams.usda.gov/", creator: { "@type": "Organization", name: "BarnTicker" }, dateModified: latest.date }, faqLd(qs)];
  const html = page({ title: `${stName} Cattle Prices This Week: Steers, Heifers & Cows | BarnTicker`, desc: `${stName} cattle market report from USDA: feeder steer and heifer prices by weight, cull cows, head counts and trend.`, path, ld, body: heroHtml + "\n" + doc(blocks), strip });
  return { html, meta: { kind: "state_cattle", name: stName, state: st, last: latest.date, head: latest.receipts, bench: now56 != null ? { label: "Steers 500–600 lb", key: "st56", v: now56, chg: prev56 != null ? now56 - prev56 : null } : null, st78: now78 } };
}

// ---------- hay (direct state reports and hay auctions) ----------

const hayKey = (r) => `${r.cls}|${r.q}|${r.pkg}|${r.pu}`;
const hayLabel = (r) => `${r.cls}${r.pkg ? ", " + lc(r.pkg) : ""}`;

async function renderHay(env, path, src, kind, strip) {
  const reps = await loadReports(env, src.slug_id);
  const title = await catalogTitle(env, src.slug_id);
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
  const st = h.market_location_state || "";
  const stName = STATES[st] || st;
  const isAuction = kind === "hay_auction";
  const name = isAuction ? (h.market_location_name || title.split(" - ")[0]) : `${stName} hay prices`;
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
    const p = wavg(rows, "p", "qty") ?? rows[0].p;
    const pmin = Math.min(...rows.map((x) => x.pmin ?? x.p)), pmax = Math.max(...rows.map((x) => x.pmax ?? x.p));
    const pp = prevMap.has(hayKey(r)) ? wavg(prevMap.get(hayKey(r)), "p", "qty") ?? prevMap.get(hayKey(r))[0].p : null;
    const qty = rows.reduce((s, x) => s + x.qty, 0);
    const extra = [r.q, r.crop, r.desc, r.use].filter(Boolean).join(" · ");
    return [`${esc(hayLabel(r))}${extra ? `<span>${esc(extra)}</span>` : ""}`, qty ? n0(qty) : "–", pmin === pmax ? n2(pmin) : `${n2(pmin)}–${n2(pmax)}`, [`${n2(p)}${unitLbl(r.pu) === "/bale" ? "<span>per bale</span>" : ""}`, "avg"], chg(pp != null ? p - pp : null)];
  });
  const qtyHead = isAuction ? "TONS" : "QTY";
  const resultsHtml = tbl(["DESCRIPTION", qtyHead, "PRICE RANGE", "AVG $/TON", "LAST REPORT"], body, { foot: `${isAuction ? "Sale of" : "Week of"} ${fmtDY(latest.date)} · prices per ton unless marked per bale · F.O.B.` });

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
  const volHtml = isAuction && vols.length >= 2 ? `<div class="panel" style="padding:18px"><h3 style="margin:0;font-size:16px">Tons sold per sale</h3>${cols(vols.map((x) => fmtD(x.date)), vols.map((x) => x.vol.tons))}</div>` : "";
  const sd = saleDays(dates.map((d) => d.date)); if (sd) sd.dates0 = dates[0].date;

  const alfalfa = latest.rows.filter((r) => /alfalfa/i.test(r.cls) && /ton/i.test(r.pu));
  const grass = latest.rows.filter((r) => /grass/i.test(r.cls) && /ton/i.test(r.pu));
  const aAvg = alfalfa.length ? wavg(alfalfa, "p", "qty") ?? alfalfa[0].p : null;
  const gAvg = grass.length ? wavg(grass, "p", "qty") ?? grass[0].p : null;
  const lv = latest.vol;
  const factsHtml = facts([
    [isAuction ? "LAST SALE" : "LAST REPORT", fmtD(latest.date), lv && lv.tons ? `${n0(lv.tons)} tons` : dow(latest.date), false],
    aAvg != null ? ["ALFALFA, ALL GRADES", "$" + n2(aAvg), "per ton, weighted", true] : null,
    gAvg != null ? ["GRASS, ALL GRADES", "$" + n2(gAvg), "per ton, weighted", aAvg == null] : null,
    bNow && bPrev ? [cap(bLabel).toUpperCase().slice(0, 28), "$" + n2(bNow.v), `${chg(bNow.v - bPrev.v)[0]} on the last report`, false] : sd && sd.next && isAuction ? ["NEXT SALE", fmtD(sd.next), "expected", false] : null,
  ]);

  const { results: sib } = await env.DB.prepare("SELECT path, meta FROM pages WHERE kind IN ('state_hay','hay_auction') AND path != ? AND meta IS NOT NULL").bind(path).all();
  const sibs = sib.map((o) => ({ path: o.path, m: JSON.parse(o.meta) })).filter((o) => o.m.kind === kind);
  const nearHtml = sibs.length ? tbl([isAuction ? "HAY AUCTION" : "STATE", "LAST REPORT", "ALFALFA $/TON", "GRASS $/TON"], sibs.map((o) => [`<a href="${o.path}">${esc(o.m.name)}</a>${o.m.town ? `<span>${esc(o.m.town)}, ${esc(o.m.state)}</span>` : ""}`, fmtD(o.m.last), o.m.alfalfa != null ? [n2(o.m.alfalfa), "avg"] : "–", o.m.grass != null ? n2(o.m.grass) : "–"])) : "";

  const qs = [];
  if (isAuction && sd) qs.push([`When is the ${esc(name)}?`, `USDA reports for this auction have come from a ${sd.day} sale in ${sd.n} of the last ${sd.total} reports. Check the auction's own website before you haul.`]);
  if (aAvg != null || gAvg != null) qs.push([isAuction ? `What did hay bring at the last ${esc(name)}?` : `What is hay selling for in ${esc(stName)}?`, `In the USDA report for ${fmtDY(latest.date)}${aAvg != null ? `, alfalfa averaged $${n2(aAvg)} a ton across all grades` : ""}${gAvg != null ? `${aAvg != null ? " and" : ","} grass hay averaged $${n2(gAvg)} a ton` : ""}. Prices vary a lot with quality and bale type, so check the table for your hay.`]);
  qs.push(["What do the quality grades mean?", "USDA grades hay from Supreme to Utility mainly by its forage test (relative feed value and crude protein). Better tests bring more per ton."]);

  const crumbsArr = isAuction ? [["Home", "/"], ["Hay prices", "/hay-prices/"], [esc(name), path]] : [["Home", "/"], ["Hay prices", "/hay-prices/"], [esc(stName), path]];
  const heroHtml = hero({
    cr: crumbsArr,
    kick: isAuction ? `HAY AUCTION · ${esc(stName.toUpperCase())} · USDA-REPORTED` : `HAY PRICES · ${esc(stName.toUpperCase())} · USDA DIRECT HAY REPORT`,
    h1: isAuction ? esc(name) : `${esc(stName)} hay prices`, em: isAuction ? "results" : "this week",
    lede: isAuction ? `Hay prices from every USDA-reported sale at ${esc(name)}, by hay type, bale and quality, with the price trend.` : `What alfalfa, grass and mixed hay sold for in ${esc(stName)}, by quality and bale type, from the USDA direct hay report.`,
    upd: `<span>Updated <b>${fmtDY(latest.date)}</b></span><span>From USDA AMS</span>`, factsHtml,
  });
  const blocks = [
    ["results", isAuction ? "Latest hay auction results" : "Hay prices by type and quality", resultsHtml, `${dow(latest.date)}, ${fmtDY(latest.date)}.`, `Source: USDA AMS ${esc(title)}.`],
    ["notes", "Market notes", narrBlock(narr, `USDA AMS report, ${fmtD(latest.date)}`)],
    ["trend", "Price trend", trend],
    ["loads", "Tons sold", volHtml],
    ["schedule", isAuction ? "Sale days" : "Report days", salesBlock(sd, "reports"), "Worked out from the dates of USDA reports."],
    ["nearby", isAuction ? "Other hay auctions" : "Hay prices in other states", nearHtml],
    ["faq", "Questions", faq(qs)],
    ["sources", "Sources and method", `<div class="prose"><p>Prices come from the USDA AMS ${esc(title)}. Averages are weighted by the quantity USDA reports for each row. We link to the market's own website and do not copy its schedule or photos.</p></div>`],
  ];
  const ld = [crumbsLd(crumbsArr), { "@type": "Dataset", name: isAuction ? `${name} results` : `${stName} hay prices`, url: DOM + path, description: "Hay prices from USDA AMS reports.", isBasedOn: "https://mymarketnews.ams.usda.gov/", creator: { "@type": "Organization", name: "BarnTicker" }, dateModified: latest.date }, faqLd(qs)];
  const html = page({
    title: isAuction ? `${name} Results & Hay Prices | BarnTicker` : `${stName} Hay Prices This Week: Alfalfa & Grass per Ton | BarnTicker`,
    desc: isAuction ? `Latest ${name} results from USDA: alfalfa and grass hay prices per ton by bale and quality, with the price trend.` : `${stName} hay prices from the USDA direct hay report: alfalfa, grass and mixed hay per ton by quality and bale type.`,
    path, ld, body: heroHtml + "\n" + doc(blocks), strip,
  });
  return { html, meta: { kind, name: isAuction ? name : stName, town: isAuction ? town : "", state: st, last: latest.date, alfalfa: aAvg, grass: gAvg, tons: lv && lv.tons, alfRows: alfalfa.slice(0, 40).map((r) => [r.q, r.pkg, r.p, r.pu]) } };
}

// ---------- hubs ----------

async function renderHub(env, path, kind) {
  const strip = await stripInfo(env);
  const { results } = await env.DB.prepare("SELECT path, meta FROM pages WHERE meta IS NOT NULL AND kind IS NOT NULL").all();
  const all = results.map((o) => ({ path: o.path, m: JSON.parse(o.meta) })).filter((o) => o.m.kind);
  const barns = all.filter((o) => o.m.kind === "barn").sort((a, b) => (b.m.last > a.m.last ? 1 : -1));
  const states = all.filter((o) => o.m.kind === "state_cattle").sort((a, b) => (b.m.bench?.v || 0) - (a.m.bench?.v || 0));
  const hayS = all.filter((o) => o.m.kind === "state_hay");
  const hayA = all.filter((o) => o.m.kind === "hay_auction");
  let cr, title, desc, kick, h1, em, lede, blocks, factsHtml = "";
  const barnRow = (o) => [`<a href="${o.path}">${esc(o.m.name)}</a><span>${esc(o.m.town)}, ${esc(o.m.state)}</span>`, `${fmtD(o.m.last)}<span>${dow(o.m.last).slice(0, 3)}</span>`, o.m.head ? n0(o.m.head) : "–", o.m.bench ? [`${n2(o.m.bench.v)}<span>${esc(o.m.bench.label)}</span>`, "avg"] : "–", chg(o.m.bench?.chg)];
  const hayRowH = (o) => [`<a href="${o.path}">${esc(o.m.name)}</a>${o.m.town ? `<span>${esc(o.m.town)}, ${esc(o.m.state)}</span>` : ""}`, fmtD(o.m.last), o.m.alfalfa != null ? [n2(o.m.alfalfa), "avg"] : "–", o.m.grass != null ? n2(o.m.grass) : "–"];
  const latestOf = (xs) => xs.map((o) => o.m.last).sort().at(-1);

  if (kind === "hub_auctions") {
    cr = [["Home", "/"], ["Livestock auctions", path]];
    title = "Livestock Auction Market Reports by Sale Barn | BarnTicker";
    desc = "Latest USDA market reports from US livestock auctions: last sale, head count and headline prices for each sale barn.";
    kick = "SALE BARNS · UNITED STATES · USDA-REPORTED"; h1 = "Livestock auction"; em = "market reports";
    lede = "Every sale barn we track, with its last USDA-reported sale, head count and headline price. Select a barn for its full report.";
    const head = barns.reduce((s, o) => s + (o.m.head || 0), 0);
    factsHtml = facts([["BARNS TRACKED", String(barns.length), "with a USDA reporter", true], ["NEWEST REPORT", barns[0] ? fmtD(barns[0].m.last) : "–", barns[0] ? esc(barns[0].m.name) : "", false], ["HEAD, LAST SALES", n0(head), "latest sale at each barn", false]]);
    const byState = new Map(); for (const o of barns) { const s = STATES[o.m.state] || o.m.state; if (!byState.has(s)) byState.set(s, []); byState.get(s).push(o); }
    blocks = [
      ["latest", "Latest sales", tbl(["SALE BARN", "LAST SALE", "HEAD", "HEADLINE PRICE", "LAST SALE"], barns.map(barnRow), { foot: "Headline price: feeder steers 500–600 lb where reported, else the main class. $/cwt." }), "Newest report first."],
      ["states", "Sale barns by state", `<ul class="rel">${[...byState.entries()].sort().map(([s, xs]) => `<li>${esc(s)}<small>${xs.map((o) => `<a href="${o.path}">${esc(o.m.name)}</a>`).join(" · ")}</small></li>`).join("")}</ul>`],
      ["sources", "Sources and method", '<div class="prose"><p>Each barn page is built from the USDA AMS Market News report for that barn. Averages are weighted by head count.</p></div>'],
    ];
  } else if (kind === "hub_cattle") {
    cr = [["Home", "/"], ["Cattle prices", path]];
    title = "Feeder Cattle Prices This Week by State | BarnTicker";
    desc = "Feeder steer prices this week by state from USDA weekly auction summaries, with links to every state and sale barn we track.";
    kick = "CATTLE PRICES · UNITED STATES · WEEKLY"; h1 = "Feeder cattle prices"; em = "this week";
    lede = "Steer prices by state from the USDA weekly auction summaries. Select a state for prices by weight, cull cows and its sale barns.";
    const vs = states.filter((o) => o.m.bench);
    const hi = vs[0], lo = vs.at(-1);
    factsHtml = facts([hi ? ["HIGHEST, STEERS 5–6", "$" + n2(hi.m.bench.v), esc(hi.m.name), true] : null, lo ? ["LOWEST, STEERS 5–6", "$" + n2(lo.m.bench.v), esc(lo.m.name), false] : null, ["STATES TRACKED", String(states.length), "USDA weekly summaries", false]]);
    blocks = [
      ["bystate", "Prices by state", tbl(["STATE", "STEERS 5–6", "STEERS 7–8", "HEAD THIS WEEK", "WEEK"], states.map((o) => [`<a href="${o.path}">${esc(o.m.name)}</a><span>week of ${fmtD(o.m.last)}</span>`, o.m.bench ? [n2(o.m.bench.v), "avg"] : "–", o.m.st78 != null ? n2(o.m.st78) : "–", o.m.head ? n0(o.m.head) : "–", chg(o.m.bench?.chg)]), { foot: "$/cwt, medium and large 1, head-weighted state averages from USDA AMS weekly summaries." }), "Highest steer price first."],
      ["barns", "Latest sale barn reports", tbl(["SALE BARN", "LAST SALE", "HEAD", "HEADLINE PRICE", "LAST SALE"], barns.slice(0, 12).map(barnRow), { foot: `<a href="/livestock-auctions/">All ${barns.length} sale barns →</a>` })],
      ["sources", "Sources and method", '<div class="prose"><p>State prices are head-weighted averages from the USDA AMS weekly cattle auction summary for each state. We do not show futures or private cash bids.</p></div>'],
    ];
  } else if (kind === "hub_hay" || kind === "hub_alfalfa") {
    const alf = kind === "hub_alfalfa";
    cr = alf ? [["Home", "/"], ["Hay prices", "/hay-prices/"], ["Alfalfa", path]] : [["Home", "/"], ["Hay prices", path]];
    title = alf ? "Alfalfa Hay Prices per Ton This Week | BarnTicker" : "Hay Prices This Week: Alfalfa & Grass per Ton by State | BarnTicker";
    desc = alf ? "Alfalfa hay prices per ton by quality and bale type from USDA direct hay reports and hay auctions." : "Hay prices this week from USDA direct hay reports and hay auctions: alfalfa and grass per ton by state and auction.";
    kick = alf ? "HAY PRICES · ALFALFA · USDA" : "HAY PRICES · UNITED STATES · USDA"; h1 = alf ? "Alfalfa hay prices" : "Hay prices"; em = "this week";
    lede = alf ? "What alfalfa sold for per ton in the states and hay auctions we track, by quality and bale type." : "Alfalfa and grass hay prices per ton from USDA state reports and hay auctions. Select a state or auction for prices by quality and bale.";
    const src = [...hayS, ...hayA];
    const alfAll = src.filter((o) => o.m.alfalfa != null);
    factsHtml = facts([["NEWEST REPORT", latestOf(src) ? fmtD(latestOf(src)) : "–", "", true], ["STATE REPORTS", String(hayS.length), "USDA direct hay", false], ["HAY AUCTIONS", String(hayA.length), "USDA-reported", false]]);
    const alfRows = [];
    if (alf) for (const o of alfAll) for (const [q, pkg, p, pu] of o.m.alfRows || []) if (/ton/i.test(pu)) alfRows.push([`<a href="${o.path}">${esc(o.m.name)}</a><span>${esc(q || "")}${pkg ? " · " + esc(lc(pkg)) : ""}</span>`, fmtD(o.m.last), [n2(p), "avg"]]);
    blocks = alf ? [
      ["alfalfa", "Alfalfa prices by market", tbl(["MARKET", "LAST REPORT", "$/TON"], alfRows.slice(0, 60), { foot: "Per ton, F.O.B., from the latest USDA report of each market." })],
      ["markets", "Average across all grades", tbl(["MARKET", "LAST REPORT", "ALFALFA $/TON", "GRASS $/TON"], alfAll.map(hayRowH))],
      ["sources", "Sources and method", '<div class="prose"><p>From USDA AMS direct hay reports and hay auction reports. Averages are weighted by the quantity reported.</p></div>'],
    ] : [
      ["states", "Hay prices by state", tbl(["STATE", "LAST REPORT", "ALFALFA $/TON", "GRASS $/TON"], hayS.map(hayRowH), { foot: "All grades, weighted by quantity · per ton" })],
      ["auctions", "Hay auctions", tbl(["HAY AUCTION", "LAST SALE", "ALFALFA $/TON", "GRASS $/TON"], hayA.map(hayRowH))],
      ["more", "Alfalfa prices", '<ul class="rel"><li><a href="/hay-prices/alfalfa/">Alfalfa hay prices by market and grade</a></li></ul>'],
      ["sources", "Sources and method", '<div class="prose"><p>From USDA AMS direct hay reports (by state) and hay auction reports. Averages are weighted by the quantity reported.</p></div>'],
    ];
  } else {
    cr = [["Home", "/"], ["Sheep and goat prices", path]];
    title = "Sheep & Goat Auction Prices This Week | BarnTicker";
    desc = "Goat and sheep prices from USDA-reported livestock auctions: latest sale at each barn that sells small ruminants.";
    kick = "SHEEP & GOATS · USDA-REPORTED"; h1 = "Sheep and goat prices"; em = "this week";
    lede = "The barns we track that sell sheep and goats, with their latest USDA-reported sale.";
    const g = barns.filter((o) => o.m.goat);
    factsHtml = facts([["BARNS", String(g.length), "selling sheep or goats", true], ["NEWEST REPORT", g[0] ? fmtD(g[0].m.last) : "–", g[0] ? esc(g[0].m.name) : "", false]]);
    blocks = [
      ["barns", "Barns that sell sheep and goats", tbl(["SALE BARN", "LAST SALE", "HEAD", "HEADLINE PRICE", "LAST SALE"], g.map(barnRow)), "Each barn page has the full sheep and goat report."],
      ["sources", "Sources and method", '<div class="prose"><p>From USDA AMS sheep and goat auction reports for each barn.</p></div>'],
    ];
  }
  const newest = latestOf(all) || new Date().toISOString().slice(0, 10);
  const heroHtml = hero({ cr, kick, h1, em, lede, upd: `<span>Updated <b>${fmtDY(newest)}</b></span><span>From USDA AMS</span>`, factsHtml });
  const html = page({ title, desc, path, ld: [crumbsLd(cr)], body: heroHtml + "\n" + doc(blocks), strip });
  return { html, meta: { kind, last: newest } };
}
