// Grain price pages, built from the USDA AMS state grain bid reports.
// State pages (kind state_grain) read their own report; the four hubs read
// only the metadata those pages store, so they cost no extra report parsing.
import {
  page, crumbsLd, facts, doc, hero, lineChart, faq, faqLd, tbl, chg, tabs, esc, n0, n2, DOM,
} from "./html.js";
import { imageSet } from "./images.js";
import { kwFor, kcap, ksent, kmid, reportLinks } from "./seo.js";
import { applyPlace } from "./place.js";
import { addRelated, statePaths } from "./related.js";
import { STATES, expand, catalogTitle, narrBlock, stateSlug, fmtD, fmtDY, addDays, weekKey, fit60, fit160 } from "./pages.js";

const MAX_DAYS = 75;      // daily reports read per page: about 15 weeks
const SERIES_WEEKS = 14;  // weekly points kept in the page metadata

export const GRAIN_HUBS = {
  "/grain-prices/": "hub_grain",
  "/grain-prices/corn/": "hub_corn",
  "/grain-prices/soybean/": "hub_soybean",
  "/grain-prices/wheat/": "hub_wheat",
};

// key prefix -> name, legal bushel weight in lb
const CROPS = {
  corn: { name: "Corn", lb: 56 },
  soybeans: { name: "Soybeans", lb: 60 },
  wheat: { name: "Wheat", lb: 60 },
  sorghum: { name: "Sorghum", lb: 56 },
  oats: { name: "Oats", lb: 32 },
};
const ORDER = ["corn", "soybeans", "wheat", "sorghum", "oats"];
// Wheat states lead with wheat.
const LEAD = { KS: "wheat", ND: "wheat" };
// USDA covers only part of the state in these reports.
const SCOPE = { MN: "southern Minnesota" };
const FM = { F: "Jan", G: "Feb", H: "Mar", J: "Apr", K: "May", M: "Jun", N: "Jul", Q: "Aug", U: "Sep", V: "Oct", X: "Nov", Z: "Dec" };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const num = (v) => (v == null || v === "" || isNaN(Number(v)) ? null : Number(v));
const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const crop = (k) => k.split("_")[0];
const lbOf = (k) => (CROPS[crop(k)] || {}).lb || null;
const usd = (v) => "$" + n2(v);
const low1 = (s) => (s ? s[0].toLowerCase() + s.slice(1) : "");
const lowAll = (s) => String(s || "").toLowerCase();
const range = (lo, hi) => (lo == null ? "–" : n2(lo) === n2(hi) ? n2(lo) : `${n2(lo)}–${n2(hi)}`);
const sg = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + n0(Math.abs(v));
// A move under half a cent shows as steady.
const step = (v) => chg(v != null && Math.abs(v) < 0.005 ? 0 : v && v + Math.sign(v) * 1e-6);
const moved = (v) => (v == null ? "" : Math.abs(v) < 0.005 ? "unchanged" : `${v > 0 ? "up" : "down"} ${n0(Math.abs(v) * 100)} cent${n0(Math.abs(v) * 100) === "1" ? "" : "s"}`);

// ---------- report rows ----------

function cropKey(r) {
  const c = String(r.commodity || "").toLowerCase(), k = String(r.class || "").toLowerCase();
  if (/meal|oil|hull|distill|feed/.test(c)) return null;
  if (/corn/.test(c)) return /white/.test(k + c) ? ["corn_white", "White corn"] : ["corn", "Corn"];
  if (/soybean/.test(c)) return ["soybeans", "Soybeans"];
  if (/sorghum|milo/.test(c)) return ["sorghum", "Sorghum"];
  if (/oat/.test(c)) return ["oats", "Oats"];
  if (/wheat|durum/.test(c)) {
    const s = k + " " + c;
    if (/durum/.test(s)) return ["wheat_durum", "Durum wheat"];
    if (/hard red spring|dark northern|\bhrs\b/.test(s)) return ["wheat_hrs", "Hard red spring wheat"];
    if (/hard red winter|\bhrw\b/.test(s)) return ["wheat_hrw", "Hard red winter wheat"];
    if (/soft red|\bsrw\b/.test(s)) return ["wheat_srw", "Soft red winter wheat"];
    if (/hard white/.test(s)) return ["wheat_hwh", "Hard white wheat"];
    if (/soft white/.test(s)) return ["wheat_swh", "Soft white wheat"];
    return ["wheat", "Wheat"];
  }
  return null;
}

// One bid row, prices in $ per bushel. Returns null for rows with no price.
function bidRow(r) {
  const ck = cropKey(r);
  if (!ck || /organic|non-?gmo/i.test(r.conventional || "")) return null;
  const unit = String(r.price_unit || r["price Unit"] || ""), lb = lbOf(ck[0]);
  const conv = (v) => { v = num(v); return v == null || v <= 0 ? null : /¢|cent/i.test(unit) ? v / 100 : /cwt/i.test(unit) && lb ? (v * lb) / 100 : v; };
  let lo = conv(r["price Min"]), hi = conv(r["price Max"]);
  const p = conv(r.avg_price) ?? (lo != null && hi != null ? (lo + hi) / 2 : lo);
  if (p == null) return null;
  if (lo == null && hi != null) lo = hi;
  if (hi == null) hi = lo;
  const cents = /¢|cent/i.test(r.basis_unit || "");
  const fm = (v) => { const m = /\((\w)\)/.exec(v || ""); return m ? FM[m[1]] || "" : ""; };
  return {
    k: ck[0], label: ck[1], reg: String(r.trade_loc || r.location_City || r.location_State || "Statewide").trim(), dp: String(r.delivery_point || "").trim(),
    prot: String(r.protein ?? "").trim(), grade: String(r.grade || "").trim(), mode: String(r.trans_mode || "").trim(), cur: !/^no$/i.test(r.current || "") && !r.delivery_start, ds: r.delivery_start || "",
    p, lo, hi, ya: conv(r.avg_price_year_ago),
    b1: cents ? num(r["basis Min"]) : null, b2: cents ? num(r["basis Max"]) : null, m1: fm(r["basis Min Futures Month"]), m2: fm(r["basis Max Futures Month"]),
  };
}

const isCountry = (r) => /country/i.test(r.dp);
const rowId = (r) => `${r.reg}|${r.dp}`;
// USDA can quote one place twice, by grade or by truck and rail.
const fullId = (r) => `${rowId(r)}|${r.prot}|${r.grade}|${r.mode}`;
const place = (r) => (/^(north|south|east|west|central)/i.test(r.reg) && !/river|missouri/i.test(r.reg) ? `${r.reg} region` : r.reg);

const inPlace = (s) => (s === "Statewide" ? "statewide" : / region$/.test(s) ? `in the ${esc(s)}` : /River$/.test(s) && !/ - /.test(s) ? `on the ${esc(s)}` : `at ${esc(s)}`);

// Country elevators speak for the state when USDA quotes at least two regions
// of them, or quotes nobody else. Decided on the latest report, then kept for
// the older ones so every change and trend compares like with like.
function countryOnly(rows, k) {
  const xs = rows.filter((r) => r.k === k && r.cur), c = xs.filter(isCountry);
  return c.length > 0 && (c.length === xs.length || new Set(c.map(rowId)).size > 1);
}
// Rows that make up a crop's state figure, spot delivery.
function headline(rows, k, prot, country) {
  let xs = rows.filter((r) => r.k === k && r.cur);
  if (prot != null && xs.some((r) => r.prot === prot)) xs = xs.filter((r) => r.prot === prot);
  const use = country ? xs.filter(isCountry) : xs;
  // one value per region and delivery point
  const m = new Map();
  for (const r of use) { const id = rowId(r); if (!m.has(id)) m.set(id, []); m.get(id).push(r); }
  return { m: new Map([...m].map(([id, rs]) => [id, mean(rs.map((r) => r.p))])), rows: use };
}
const hAvg = (h) => mean([...h.m.values()]);
// Change between two dates, only across places quoted on both.
function matched(a, b) {
  const ids = [...a.m.keys()].filter((id) => b.m.has(id));
  return ids.length ? mean(ids.map((id) => a.m.get(id) - b.m.get(id))) : null;
}

function monthLabel(ds) {
  const s = String(ds);
  let m = /^(\d{4})-(\d{2})/.exec(s); if (m) return `${MON[+m[2] - 1]} ${m[1]}`;
  m = /^(\d{1,2})\/\d{1,2}\/(\d{4})/.exec(s); if (m) return `${MON[+m[1] - 1]} ${m[2]}`;
  return esc(s);
}
const basisText = (b1, b2, m) => (b1 == null ? "–" : `${b1 === b2 || b2 == null ? sg(b1) : `${sg(b1)} to ${sg(b2)}`}${m ? `<span class="tsub">vs ${m}</span>` : ""}`);

async function loadDays(env, slug) {
  const { results } = await env.DB.prepare(
    `SELECT report_date, section, body FROM reports WHERE slug_id = ? AND report_date >=
      (SELECT MIN(d) FROM (SELECT DISTINCT report_date d FROM reports WHERE slug_id = ? ORDER BY d DESC LIMIT ?)) ORDER BY report_date`
  ).bind(slug, slug, MAX_DAYS).all();
  const by = new Map();
  for (const rep of results) {
    const e = by.get(rep.report_date) || { date: rep.report_date, rows: [], narr: "" };
    const raw = expand(rep.body);
    for (const r of raw) {
      if (!e.narr && r.report_narrative) e.narr = r.report_narrative;
      const b = r.commodity ? bidRow(r) : null;
      if (b) e.rows.push(b);
    }
    by.set(rep.report_date, e);
  }
  return [...by.values()].filter((e) => e.rows.length);
}

// ---------- shared blocks ----------

const HOW_GRAIN = `<div class="prose"><p><b>Cash price</b> is what a buyer pays for grain delivered now, in dollars per bushel. It is not the futures price you see quoted on the news.</p>
<p><b>Basis</b> is the cash price minus a futures price, in cents. A basis of −30 against December means the bid is 30 cents under the December contract. University of Missouri Extension calls basis stronger as it gets less negative and weaker as it gets more negative.</p>
<p><b>Country elevators</b> buy from farmers close to the field. <b>Mills and processors</b> are ethanol plants, soybean crushers and flour or feed mills. <b>Barge loading elevators</b> sit on the river and load for export. Each has its own costs, so their bids differ on the same day.</p>
<p><b>Year ago</b> is USDA's average for the same place in last year's report. A dash means USDA did not print one.</p>
<p>These prices are for grain that meets the grade shown in the USDA report. Moisture, test weight, damage and foreign matter discounts come off at the scale, and each elevator posts its own schedule.</p></div>`;

function perTon(list) {
  const rows = list.filter((x) => lbOf(x.k) && x.avg != null);
  if (!rows.length) return "";
  return tbl(["GRAIN", "$/BUSHEL", "LB/BUSHEL", "$/CWT", "$/TON"], rows.map((x) => { const lb = lbOf(x.k); return [esc(x.label), [n2(x.avg), "avg"], String(lb), n2((x.avg / lb) * 100), "$" + n2((x.avg / lb) * 2000)]; }), { foot: "Per ton = price per bushel ÷ pounds per bushel × 2,000 lb. Standard bushel weights, before any feed processing or freight." });
}

function loadCalc(list) {
  const o = list.filter((x) => x.avg != null);
  if (!o.length) return "";
  return `<div class="calc"><form class="cform" id="gcalc" onsubmit="return false">
    <div class="full"><label for="g-crop">GRAIN</label><select id="g-crop">${o.map((x) => `<option value="${x.avg.toFixed(2)}">${esc(x.label)} · ${usd(x.avg)}</option>`).join("")}</select></div>
    <div><label for="g-bu">BUSHELS</label><input id="g-bu" type="number" inputmode="numeric" min="1" value="900"></div>
    <div><label for="g-pr">CASH PRICE, $/BU</label><input id="g-pr" type="number" inputmode="decimal" min="0" step="0.01" value="${o[0].avg.toFixed(2)}"></div>
    <div><label for="g-tr">TRUCKING, $/BU</label><input id="g-tr" type="number" inputmode="decimal" min="0" step="0.01" value="0"></div>
    <div><label for="g-di">DISCOUNTS, $/BU</label><input id="g-di" type="number" inputmode="decimal" min="0" step="0.01" value="0"><p class="hint">Moisture, test weight and other dockage from your scale ticket.</p></div>
   </form><div class="panel sheet" aria-live="polite"><p class="kick">LOAD SHEET · ESTIMATE</p><dl><dt>Gross</dt><dd id="g-gross">–</dd><dt>Trucking</dt><dd id="g-ot">–</dd><dt>Discounts</dt><dd id="g-od">–</dd><dt class="tot">Net to you</dt><dd class="tot" id="g-net">–</dd></dl></div></div>
<script>(function(){var g=function(i){return document.getElementById(i)},v=function(i){var x=parseFloat(g(i).value);return isFinite(x)&&x>0?x:0},m=function(x){return (x<0?"−$":"$")+Math.abs(x).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})};function f(){var b=v("g-bu"),p=b*v("g-pr"),t=b*v("g-tr"),d=b*v("g-di");g("g-gross").textContent=m(p);g("g-ot").textContent=m(-t);g("g-od").textContent=m(-d);g("g-net").textContent=m(p-t-d)}g("g-crop").addEventListener("change",function(){g("g-pr").value=this.value;f()});g("gcalc").addEventListener("input",f);f()})();</script>`;
}

const metaRows = (all) => all.filter((o) => o.m.kind === "state_grain").sort((a, b) => a.m.name.localeCompare(b.m.name));
const wheatOf = (m) => Object.entries(m.crops).filter(([k]) => crop(k) === "wheat").sort((a, b) => b[1].n - a[1].n)[0];
const cell = (c, span) => (c ? [`${n2(c.avg)}${span ? `<span class="tsub">${span}</span>` : ""}`, "avg"] : "–");

// ---------- state page ----------

export async function renderStateGrain(env, path, src, strip) {
  const days = await loadDays(env, src.slug_id);
  if (!days.length) return null;
  const slug = path.split("/")[2];
  const st = Object.keys(STATES).find((k) => stateSlug(STATES[k]) === slug) || "";
  const stName = STATES[st] || slug;
  const area = SCOPE[st] || stName;
  const title = await catalogTitle(env, src.slug_id);
  const latest = days.at(-1), prev = days.at(-2);
  const back = (n) => { const t = addDays(latest.date, -n); return days.filter((d) => d.date <= t && d.date >= addDays(t, -6)).at(-1); };
  const wk = back(7), m4 = back(28);
  const kw = kwFor(path, `${stName} grain prices`.toLowerCase());

  const labels = new Map(); for (const r of latest.rows) if (r.cur) labels.set(r.k, r.label);
  const lead = LEAD[st];
  const rank = (k) => { const i = ORDER.indexOf(crop(k)); return (lead && crop(k) === lead ? -1 : i < 0 ? 9 : i) + (/_/.test(k) ? 0.1 : 0); };
  const nRows = (k) => latest.rows.filter((r) => r.k === k && r.cur).length;
  const keys = [...labels.keys()].sort((a, b) => rank(a) - rank(b) || nRows(b) - nRows(a));
  if (!keys.length) return null;

  const crops = {};
  for (const k of keys) {
    // Some wheat is quoted at several protein levels: follow the most common one.
    const pc = new Map(); for (const r of latest.rows) if (r.k === k && r.cur) pc.set(r.prot, (pc.get(r.prot) || 0) + 1);
    const prot = pc.size > 1 ? [...pc].sort((a, b) => b[1] - a[1])[0][0] : null;
    const country = countryOnly(latest.rows, k);
    const h = headline(latest.rows, k, prot, country);
    if (!h.m.size) continue;
    const at = (d) => (d ? headline(d.rows, k, prot, country) : null);
    const hp = at(prev), hw = at(wk), h4 = at(m4);
    const wya = h.rows.filter((r) => r.ya != null);
    const bs = h.rows.filter((r) => r.b1 != null);
    const spot = latest.rows.filter((r) => r.k === k && r.cur).sort((a, b) => b.p - a.p);
    const dps = {}; for (const r of spot) (dps[r.dp || "Other"] = dps[r.dp || "Other"] || []).push(r.p);
    const mon = [...new Set(bs.flatMap((r) => [r.m1, r.m2]).filter(Boolean))];
    crops[k] = {
      label: labels.get(k) + (prot && /\d/.test(prot) ? `, ${prot}${/%/.test(prot) ? "" : "%"} protein` : ""),
      avg: hAvg(h), lo: Math.min(...h.rows.map((r) => r.lo ?? r.p)), hi: Math.max(...h.rows.map((r) => r.hi ?? r.p)), n: h.m.size, country,
      day: hp ? matched(h, hp) : null, week: hw ? matched(h, hw) : null, month: h4 ? matched(h, h4) : null,
      ya: wya.length * 2 >= h.rows.length ? mean(wya.map((r) => r.ya)) : null, yad: wya.length * 2 >= h.rows.length ? mean(wya.map((r) => r.p - r.ya)) : null,
      b1: bs.length ? Math.min(...bs.map((r) => r.b1)) : null, b2: bs.length ? Math.max(...bs.map((r) => r.b2 ?? r.b1)) : null, bm: mon.length === 1 ? mon[0] : "",
      best: spot[0] ? [place(spot[0]), spot[0].dp, spot[0].p] : null, worst: spot.length > 1 ? [place(spot.at(-1)), spot.at(-1).dp, spot.at(-1).p] : null,
      dps: Object.fromEntries(Object.entries(dps).map(([d, ps]) => [d, +mean(ps).toFixed(4)])), prot,
    };
  }
  // Two classes of the same grain (wheat) should not crowd out the other grains.
  const all = Object.keys(crops), ks = all.filter((k, i) => all.findIndex((x) => crop(x) === crop(k)) === i);
  ks.push(...all.filter((k) => !ks.includes(k)));
  if (!ks.length) return null;
  const list = ks.map((k) => ({ k, ...crops[k] }));

  // Bids by region, one tab per crop.
  const prevRow = (r) => prev && prev.rows.find((x) => x.k === r.k && x.cur && fullId(x) === fullId(r));
  // Name the grade or transport only where it tells two rows apart.
  const extra = (r, rs) => { const tw = rs.filter((x) => rowId(x) === rowId(r) && x.prot === r.prot); return ["grade", "mode"].filter((f) => new Set(tw.map((x) => x[f])).size > 1).map((f) => r[f]); };
  const panels = ks.map((k) => {
    const rs = latest.rows.filter((r) => r.k === k && r.cur).sort((a, b) => (isCountry(b) - isCountry(a)) || a.dp.localeCompare(b.dp) || b.p - a.p);
    return [k, esc(labels.get(k)), tbl(["REGION", "BID RANGE", "AVG $/BU", "CHANGE", "BASIS, ¢", "YEAR AGO"], rs.map((r) => {
      const q = prevRow(r);
      return [`${esc(r.reg)}<span>${esc([r.dp, r.prot && /\d/.test(r.prot) ? `${r.prot}${/%/.test(r.prot) ? "" : "%"} protein` : "", ...extra(r, rs)].filter(Boolean).join(" · "))}</span>`, range(r.lo, r.hi), [n2(r.p), "avg"], step(q ? r.p - q.p : null), basisText(r.b1, r.b2, r.m1 === r.m2 ? r.m1 : [r.m1, r.m2].filter(Boolean).join("/")), r.ya != null ? n2(r.ya) : "–"];
    }), { foot: `Spot bids for ${low1(esc(labels.get(k)))}, $ per bushel. Change is against ${prev ? `the ${fmtD(prev.date)} report` : "the last report"}.` })];
  });

  const sumT = tbl(["GRAIN", "AVG $/BU", "DAY", "WEEK", "4 WEEKS", "YEAR AGO"], list.map((x) => [`${esc(x.label)}<span>${x.n} ${x.country ? "country elevator region" : "location"}${x.n === 1 ? "" : "s"}</span>`, [n2(x.avg), "avg"], step(x.day), step(x.week), step(x.month), x.ya != null ? n2(x.ya) : "–"]), { foot: "Average = simple average of USDA's regional averages. Changes compare only the regions quoted on both dates." });

  const spread = list.filter((x) => x.best && x.worst && x.best[2] - x.worst[2] > 0.005);
  const s0 = spread[0];
  const spreadHtml = s0 ? `<div class="prose"><p>The widest gap is worth a phone call. On ${fmtD(latest.date)} the top ${low1(esc(s0.label)).replace("soybeans", "soybean")} bid average was ${usd(s0.best[2])} ${inPlace(s0.best[0])}${s0.best[1] ? ` (${lowAll(esc(s0.best[1]))})` : ""}, against ${usd(s0.worst[2])} ${inPlace(s0.worst[0])}${s0.worst[1] && s0.worst[1] !== s0.best[1] ? ` (${lowAll(esc(s0.worst[1]))})` : ""}. That is ${n0((s0.best[2] - s0.worst[2]) * 100)} cents a bushel, or <b>$${n0((s0.best[2] - s0.worst[2]) * 1000)}</b> on 1,000 bushels before the extra trucking.</p></div>`
    + tbl(["GRAIN", "HIGHEST", "LOWEST", "GAP, ¢/BU"], spread.map((x) => [esc(x.label), [`${n2(x.best[2])}<span class="tsub">${esc(x.best[0])}${x.best[1] ? ", " + lowAll(esc(x.best[1])) : ""}</span>`, "avg"], [`${n2(x.worst[2])}<span class="tsub">${esc(x.worst[0])}${x.worst[1] ? ", " + lowAll(esc(x.worst[1])) : ""}</span>`, "avg"], n0((x.best[2] - x.worst[2]) * 100)]), { foot: "Averages for spot delivery, all buyer types in the USDA report." }) : "";

  const dpN = [...new Set(list.flatMap((x) => Object.keys(x.dps)))];
  const dpHtml = dpN.length >= 2 ? tbl(["BUYER", ...list.slice(0, 5).map((x) => esc(labels.get(x.k)).toUpperCase())], dpN.map((d) => [esc(d), ...list.slice(0, 5).map((x) => (x.dps[d] != null ? [n2(x.dps[d]), "avg"] : "–"))]), { foot: "Simple average of the regions USDA quotes for each buyer type, $ per bushel." }) : "";

  // Forward and new crop bids.
  const fw = new Map();
  for (const r of latest.rows.filter((x) => !x.cur && x.ds)) { const id = `${r.k}|${r.ds}`; if (!fw.has(id)) fw.set(id, []); fw.get(id).push(r); }
  const fwHtml = fw.size ? tbl(["GRAIN", "DELIVERY FROM", "BID RANGE", "AVG $/BU", "VS SPOT"], [...fw.values()].sort((a, b) => rank(a[0].k) - rank(b[0].k) || (String(a[0].ds) < String(b[0].ds) ? -1 : 1)).map((rs) => {
    const ids = new Map(latest.rows.filter((x) => x.cur && x.k === rs[0].k).map((x) => [rowId(x), x.p]));
    const both = rs.filter((r) => ids.has(rowId(r)));
    return [`${esc(rs[0].label)}<span>${rs.length} location${rs.length === 1 ? "" : "s"}</span>`, monthLabel(rs[0].ds), range(Math.min(...rs.map((r) => r.lo ?? r.p)), Math.max(...rs.map((r) => r.hi ?? r.p))), [n2(mean(rs.map((r) => r.p))), "avg"], chg(both.length ? mean(both.map((r) => r.p - ids.get(rowId(r)))) : null)];
  }), { foot: "Bids for grain delivered later. Versus spot compares the same locations." }) : "";

  // Weekly series: last report of each week.
  const wks = new Map(); for (const d of days) wks.set(weekKey(d.date), d);
  const series = [...wks.values()].slice(-SERIES_WEEKS).map((d) => ({ d: d.date, v: Object.fromEntries(ks.map((k) => { const v = hAvg(headline(d.rows, k, crops[k].prot, crops[k].country)); return [k, v == null ? null : +v.toFixed(4)]; }).filter((x) => x[1] != null)) }));
  const line = (k, id) => { const pts = series.filter((x) => x.v[k] != null); return pts.length >= 3 ? lineChart(id, `${esc(crops[k].label)}, ${esc(area)} average`, pts.map((x) => fmtD(x.d)), [[esc(labels.get(k)), pts.map((x) => x.v[k])]], { note: "Last USDA report of each week, $ per bushel." }) : ""; };
  const trend = ks.slice(0, 2).map((k, i) => line(k, "ch" + (i + 1))).filter(Boolean).join('<div style="height:14px"></div>');

  const { results: sib } = await env.DB.prepare("SELECT path, meta FROM pages WHERE kind IN ('state_grain','state_cattle','state_hay') AND path != ? AND meta IS NOT NULL").bind(path).all();
  const sibs = sib.map((o) => ({ path: o.path, m: JSON.parse(o.meta) }));
  const others = metaRows(sibs);
  const othersHtml = others.length ? tbl(["STATE", "CORN", "SOYBEANS", "WHEAT"], others.map((o) => { const w = wheatOf(o.m); return [`<a href="${o.path}">${esc(o.m.name)}</a><span>${fmtD(o.m.last)}</span>`, cell(o.m.crops.corn), cell(o.m.crops.soybeans), w ? cell(w[1], esc(w[1].label.replace(/ wheat.*/, ""))) : "–"]; }), { foot: "Average cash bid, $ per bushel, from each state's latest USDA report." }) : "";
  const local = sibs.filter((o) => o.m.state === st && o.m.kind !== "state_grain");
  const localHtml = `<ul class="rel">${local.map((o) => `<li><a href="${o.path}">${esc(stName)} ${o.m.kind === "state_cattle" ? "cattle" : "hay"} prices</a><small>${o.m.kind === "state_cattle" ? "Feeder steers, heifers and cull cows by weight" : "Alfalfa and grass hay by quality and bale"}</small></li>`).join("")}<li><a href="/grain-prices/corn/">Corn prices by state</a><small>Every state report side by side</small></li><li><a href="/grain-prices/soybean/">Soybean prices by state</a><small>Cash bids and basis</small></li><li><a href="/grain-prices/wheat/">Wheat prices by state and class</a><small>Hard red winter, spring and soft red</small></li></ul>`;

  const fact = (x, hot) => [esc(x.label.replace(/,.*/, "")).toUpperCase().replace(" WHEAT", " WHT"), usd(x.avg), x.day != null ? `${step(x.day)[0]} on the day` : "per bushel", hot];
  const factsHtml = facts([...list.slice(0, 3).map((x, i) => fact(x, i === 0)), ["USDA REPORT", fmtD(latest.date), "newest business day we hold", false]]);

  const c0 = list[0], qs = [];
  const names = list.map((x) => low1(labels.get(x.k)));
  const listText = (xs) => (xs.length > 1 ? xs.slice(0, -1).join(", ") + " and " + xs.at(-1) : xs[0]);
  qs.push([`What are ${esc(stName)} grain prices today?`, `In the USDA report for ${fmtDY(latest.date)}, ${listText(list.slice(0, 3).map((x) => `${low1(esc(x.label))} averaged ${usd(x.avg)}`))} a bushel across ${esc(area)}. Your elevator's bid can sit above or below that, so check the region table.`]);
  if (c0.week != null) qs.push([`Is ${low1(esc(labels.get(c0.k)))} up or down this week in ${esc(stName)}?`, `The average ${esc(area)} bid was ${moved(c0.week)}${Math.abs(c0.week) < 0.005 ? "" : " a bushel"} from the USDA report a week earlier${c0.month != null ? ` and ${moved(c0.month)} from four weeks earlier` : ""}, comparing the same regions on both dates.`]);
  if (c0.b1 != null) qs.push([`What is the ${low1(esc(labels.get(c0.k))).replace("soybeans", "soybean")} basis in ${esc(stName)}?`, `Bids on ${fmtD(latest.date)} ran from ${sg(c0.b1)} to ${sg(c0.b2)} cents against ${c0.bm ? c0.bm + " " : ""}futures at ${c0.country ? "country elevators" : "the locations USDA quotes"}. A number closer to zero is a stronger basis.`]);
  qs.push([`Where do these ${esc(stName)} grain prices come from?`, `From the USDA AMS ${esc(title)}, published on business days. USDA reporters collect bids from grain buyers, and we add each report after USDA releases it. We do not copy bids from any elevator's website.`]);

  const crumbsArr = [["Home", "/"], ["Grain prices", "/grain-prices/"], [esc(stName), path]];
  const heroHtml = hero({
    cr: crumbsArr, kick: `GRAIN PRICES · ${esc(stName.toUpperCase())} · DAILY USDA CASH BIDS`, h1: `${esc(stName)} grain prices`, em: "today",
    lede: `${esc(ksent(kw))} from the daily USDA cash bid report: ${esc(listText(names))} by region, with basis, the change on the day and the trend.`,
    upd: `<span>Updated <b>${fmtDY(latest.date)}</b></span><span>From USDA AMS</span>`, factsHtml,
  });
  const blocks = [
    ["prices", `${esc(ksent(kw))} at a glance`, sumT, `Report of ${fmtDY(latest.date)}${SCOPE[st] ? `. USDA's report covers ${esc(area)}` : ""}.`, `Source: USDA AMS ${esc(title)}.`],
    ["regions", `${esc(stName)} cash grain bids by region`, tabs("Grain", panels), "What buyers in each region offered for grain delivered now."],
    ["says", "What the report says", narrBlock(latest.narr, `USDA AMS ${esc(title)}, ${fmtD(latest.date)}`)],
    ["trend", "Price trend", trend, "Week by week, from the last USDA report of each week."],
    ["best", "Highest and lowest bids in the state", spreadHtml],
    ["buyers", "Bids by type of buyer", dpHtml, "Elevators, processors and river terminals often pay different prices on the same day."],
    ["forward", "Forward and new crop bids", fwHtml, "What buyers offered for later delivery."],
    ["value", "What a load would bring", loadCalc(list), `Starts from the ${fmtD(latest.date)} averages. Put in your own elevator's bid and costs.`],
    ["perton", "Price per ton and per cwt", perTon(list), "Handy when you compare grain with hay or other feed."],
    ["nearby", "Grain prices in other states", othersHtml],
    ["local", `More ${esc(stName)} prices`, localHtml],
    ["read", "How to read grain bids", HOW_GRAIN],
    ["faq", "Questions", faq(qs)],
    ["sources", "Sources and method", `<div class="prose"><p>Bids come from the USDA AMS ${reportLinks([[src.slug_id, title]])}. The ${esc(area)} average is the simple average of USDA's regional averages for country elevators, or for all the buyers quoted when USDA lists only one country elevator region, because USDA does not publish bushels sold. Organic and non-GMO bids are left out.</p><p>We do not show futures prices or copy any elevator's own bid sheet.</p></div>`],
  ];
  applyPlace(path, blocks, qs);
  addRelated(blocks, { path, kind: "state_grain", state: stName, slug, paths: await statePaths(env, slug) });
  const ld = [crumbsLd(crumbsArr), { "@type": "Dataset", name: `${stName} daily cash grain prices`, description: `Daily cash bids for ${listText(names)} by region in ${area}, from USDA AMS.`, url: DOM + path, spatialCoverage: { "@type": "Place", name: `${stName}, United States` }, isBasedOn: "https://mymarketnews.ams.usda.gov/", creator: { "@type": "Organization", name: "BarnTicker" }, dateModified: latest.date }, faqLd(qs)];
  const imgs = imageSet("state_grain", path, st, kmid(kw));
  const html = page({
    title: fit60([`${kcap(kw)} Today: Corn, Soybeans, Wheat | BarnTicker`, `${kcap(kw)} Today: Corn & Soybeans | BarnTicker`, `${kcap(kw)} Today: Cash Bids | BarnTicker`, `${kcap(kw)} Today | BarnTicker`]),
    desc: fit160([`${ksent(kw)} today from the USDA cash bid report: ${listText([...new Set(ks.map((k) => (CROPS[crop(k)] || { name: k }).name.toLowerCase()))])} by region, with basis, daily change and the price trend.`, `${ksent(kw)} today from the USDA cash bid report: corn, soybeans and wheat by region, with basis, daily change and trend.`]),
    path, ld, body: heroHtml + "\n" + doc(blocks), strip, imgs,
  });
  const r4 = (v) => (v == null ? null : +v.toFixed(4));
  const mc = Object.fromEntries(ks.map((k) => { const { prot, ...x } = crops[k]; for (const f of ["avg", "day", "week", "month", "ya", "yad"]) x[f] = r4(x[f]); return [k, x]; }));
  return { html, meta: { imgs: imgs.map((i) => i.slug), kind: "state_grain", name: stName, state: st, last: latest.date, crops: mc, series } };
}

// ---------- hubs ----------

const HUB = {
  hub_grain: { path: "/grain-prices/", kw: "grain prices", h1: "Grain prices" },
  hub_corn: { crop: "corn", path: "/grain-prices/corn/", kw: "corn prices", h1: "Corn prices" },
  hub_soybean: { crop: "soybeans", path: "/grain-prices/soybean/", kw: "soybean prices", h1: "Soybean prices" },
  hub_wheat: { crop: "wheat", path: "/grain-prices/wheat/", kw: "wheat prices", h1: "Wheat prices" },
};

// Average across states by week, using only states quoted in every week shown.
function weekly(states, k) {
  const has = states.filter((o) => o.m.series.some((x) => x.v[k] != null));
  const wk = new Map();
  for (const o of has) for (const x of o.m.series) if (x.v[k] != null) { const w = weekKey(x.d); if (!wk.has(w)) wk.set(w, new Map()); wk.get(w).set(o.path, x.v[k]); }
  const ws = [...wk.keys()].sort().slice(-12);
  const keep = has.filter((o) => ws.filter((w) => wk.get(w).has(o.path)).length >= ws.length - 1);
  return new Map(ws.map((w) => [w, mean(keep.filter((o) => wk.get(w).has(o.path)).map((o) => wk.get(w).get(o.path)))]));
}
function hubChart(states, defs, title) {
  const s = defs.map(([k, n]) => [n, weekly(states, k)]).filter(([, m]) => [...m.values()].filter((v) => v != null).length >= 3);
  if (!s.length) return "";
  const ws = [...new Set(s.flatMap(([, m]) => [...m.keys()]))].sort();
  return lineChart("ch1", title, ws.map(fmtD), s.map(([n, m]) => [n, ws.map((w) => (m.get(w) != null ? +m.get(w).toFixed(4) : null))]), { note: "Average of the state averages, last report of each week, $ per bushel. Weeks are labeled by their Monday." });
}

// all: [{ path, m }] of every rendered page. Returns null until a state page exists.
export function renderGrainHub(path, kind, all, strip) {
  const S = metaRows(all);
  if (!S.length) return null;
  const H = HUB[kind], kw = kwFor(path, H.kw);
  const newest = S.map((o) => o.m.last).sort().at(-1);
  const entries = (c) => S.flatMap((o) => Object.entries(o.m.crops).filter(([k]) => k === c || (c === "wheat" && crop(k) === "wheat")).map(([k, x]) => ({ o, k, x })));
  const avgOf = (c) => { const e = entries(c); return mean(e.map((y) => y.x.avg)); };
  const link = (o, sub) => `<a href="${o.path}">${esc(o.m.name)}</a><span>${sub || fmtD(o.m.last)}</span>`;
  const qs = [];
  let cr, title, desc, kick, lede, factsHtml, blocks;
  const srcP = `<div class="prose"><p>All prices come from the state cash grain bid reports of <a href="https://mymarketnews.ams.usda.gov/" target="_blank" rel="noopener">USDA AMS Market News</a>, published on business days. A state average is the simple average of USDA's regional averages for country elevators, or for all buyers quoted when USDA lists fewer than two country elevator regions beside other buyers. We do not show futures prices or copy bids from elevator websites. See <a href="/about/data/">our data</a> for the full method.</p></div>`;

  if (kind === "hub_grain") {
    const crops = [["corn", "Corn", "/grain-prices/corn/"], ["soybeans", "Soybeans", "/grain-prices/soybean/"], ["wheat", "Wheat", "/grain-prices/wheat/"]];
    cr = [["Home", "/"], ["Grain prices", path]];
    title = "Grain Prices Today: Corn, Soybeans & Wheat | BarnTicker";
    desc = `Grain prices today from USDA cash bid reports in ${S.length} states: corn, soybean, wheat and sorghum bids per bushel, with basis, daily change and trend.`;
    kick = "GRAIN PRICES · CASH BIDS · USDA";
    lede = "Grain prices from the daily USDA cash bid reports: what country elevators bid for corn, soybeans and wheat, state by state. Select a state for bids by region.";
    const row = (c, n, u) => { const e = entries(c); if (!e.length) return null; const hi = e.reduce((a, b) => (b.x.avg > a.x.avg ? b : a)), lo = e.reduce((a, b) => (b.x.avg < a.x.avg ? b : a)); return [u ? `<a href="${u}">${n}</a><span>${new Set(e.map((y) => y.o.path)).size} states</span>` : `${n}<span>${e.length} state${e.length === 1 ? "" : "s"}</span>`, [n2(avgOf(c)), "avg"], step(mean(e.filter((y) => y.x.day != null).map((y) => y.x.day))), step(mean(e.filter((y) => y.x.week != null).map((y) => y.x.week))), `${n2(hi.x.avg)}<span class="tsub">${esc(hi.o.m.name)}</span>`, `${n2(lo.x.avg)}<span class="tsub">${esc(lo.o.m.name)}</span>`]; };
    factsHtml = facts([...crops.map(([c, n], i) => { const v = avgOf(c); return v != null ? [n.toUpperCase(), usd(v), c === "wheat" ? "all classes, state average" : "average of state averages", i === 0] : null; }), ["STATES", String(S.length), `newest report ${fmtD(newest)}`, false]]);
    const c = avgOf("corn"), s = avgOf("soybeans"), w = avgOf("wheat");
    if (c != null && s != null) qs.push(["What are grain prices today?", `Across the ${S.length} states we track, cash corn averaged ${usd(c)} a bushel, soybeans ${usd(s)}${w != null ? ` and wheat ${usd(w)}` : ""} in the USDA reports through ${fmtDY(newest)}. Those are averages of country elevator bids, not futures.`]);
    qs.push(["How often do these grain prices change?", "USDA publishes the state bid reports on business days, usually in the afternoon Central time. We check for new ones every evening, so the page shows the last business day's bids."]);
    qs.push(["Can I see bids from my own elevator?", "Not here. USDA reports bids by region and buyer type, without naming the elevator. Use the regional average to judge the bid your own elevator gives you."]);
    blocks = [
      ["today", "Grain prices today by crop", tbl(["GRAIN", "AVG $/BU", "DAY", "WEEK", "HIGHEST STATE", "LOWEST STATE"], [...crops.map((x) => row(...x)), row("sorghum", "Sorghum"), row("oats", "Oats")].filter(Boolean), { foot: "Average of the state averages, spot delivery. Wheat combines all classes; see the wheat page for each class." }), `USDA reports through ${fmtDY(newest)}.`],
      ["states", "Cash grain prices by state", tbl(["STATE", "CORN", "SOYBEANS", "WHEAT", "SORGHUM"], S.map((o) => { const wh = wheatOf(o.m); return [link(o), cell(o.m.crops.corn), cell(o.m.crops.soybeans), wh ? cell(wh[1], esc(wh[1].label.replace(/ wheat.*/, ""))) : "–", cell(o.m.crops.sorghum)]; }), { foot: "Country elevator averages, or all buyers where few elevators are quoted, $ per bushel. For wheat, the class with the most regions in that state's report." }), "Select a state for every region, basis and the trend."],
      ["trend", "Corn price trend", hubChart(S, [["corn", "Corn"]], "Cash corn, average of tracked states"), "Week by week."],
      ["perton", "Grain price per ton", perTon([["corn", "Corn"], ["soybeans", "Soybeans"], ["wheat", "Wheat"], ["sorghum", "Sorghum"], ["oats", "Oats"]].map(([k, l]) => ({ k, label: l, avg: avgOf(k) }))), 'Compare with <a href="/hay-prices/">hay prices per ton</a> when you price feed.'],
      ["read", "How to read grain bids", HOW_GRAIN],
      ["faq", "Questions", faq(qs)],
      ["sources", "Sources and method", srcP],
    ];
  } else {
    const N = CROPS[H.crop].name, n = N.toLowerCase(), wheat = H.crop === "wheat";
    const E = entries(H.crop).sort((a, b) => b.x.avg - a.x.avg);
    if (!E.length) return null;
    const avg = avgOf(H.crop), hi = E[0], lo = E.at(-1);
    const nSt = new Set(E.map((y) => y.o.path)).size;
    const cls = (y) => (wheat ? esc(y.x.label) : fmtD(y.o.m.last));
    const md = mean(E.filter((y) => y.x.day != null).map((y) => y.x.day)), mw = mean(E.filter((y) => y.x.week != null).map((y) => y.x.week));
    cr = [["Home", "/"], ["Grain prices", "/grain-prices/"], [N, path]];
    title = `${kcap(kw)} Today per Bushel by State | BarnTicker`;
    desc = `${ksent(kw)} today per bushel in ${nSt} states from USDA cash bid reports: state averages${wheat ? " by wheat class" : ""}, basis, highest regional bids, daily change and trend.`;
    kick = `GRAIN PRICES · ${N.toUpperCase()} · USDA CASH BIDS`;
    lede = `Current ${kmid(kw)} per bushel at country elevators, state by state, from the daily USDA bid reports${wheat ? ", split by wheat class" : ""}. These are cash prices, not futures.`;
    factsHtml = facts([[`${N.toUpperCase()}, AVERAGE`, usd(avg), md != null ? `${step(md)[0]} on the day` : "per bushel", true], ["HIGHEST STATE", usd(hi.x.avg), esc(hi.o.m.name), false], ["LOWEST STATE", usd(lo.x.avg), esc(lo.o.m.name), false], ["STATES", String(nSt), `newest report ${fmtD(newest)}`, false]]);
    qs.push([`What is the price of ${n} per bushel today?`, `Cash ${n} averaged ${usd(avg)} a bushel across the ${nSt} states we track, in USDA reports through ${fmtDY(newest)}${mw != null ? `. That is ${moved(mw)} from a week earlier` : ""}. The state averages ran from ${usd(lo.x.avg)} in ${esc(lo.o.m.name)} to ${usd(hi.x.avg)} in ${esc(hi.o.m.name)}.`]);
    qs.push([`Why is the ${n} price here different from the futures price?`, `Futures are for a standard contract at set delivery points. A cash bid is for ${n} at one place today, so it moves with local supply, local buyers and the cost of hauling. The gap between the two is the basis.`]);
    qs.push([`How much is a ton of ${n}?`, `At a ${kmid(kw).replace(/s$/, "")} per bushel of ${usd(avg)} and ${CROPS[H.crop].lb} lb to the bushel, a 2,000 lb ton of ${n} is worth about $${n2((avg / CROPS[H.crop].lb) * 2000)} before freight.`]);
    const best = E.filter((y) => y.x.best).map((y) => ({ y, b: y.x.best })).sort((a, b) => b.b[2] - a.b[2]).slice(0, 10);
    const dps = new Map(); for (const y of E) for (const [d, v] of Object.entries(y.x.dps)) { if (!dps.has(d)) dps.set(d, []); dps.get(d).push([y, v]); }
    const ch = wheat ? [["wheat_hrw", "Hard red winter"], ["wheat_hrs", "Hard red spring"], ["wheat_srw", "Soft red winter"]] : [[H.crop, N]];
    blocks = [
      ["bystate", `${ksent(kw)} by state`, tbl(["STATE", "AVG $/BU", "DAY", "WEEK", "BASIS, ¢", "YEAR AGO"], E.map((y) => [link(y.o, cls(y)), [n2(y.x.avg), "avg"], step(y.x.day), step(y.x.week), basisText(y.x.b1, y.x.b2, y.x.bm), y.x.ya != null ? n2(y.x.ya) : "–"]), { foot: "Country elevator averages for spot delivery, $ per bushel, or all quoted buyers where USDA lists fewer than two country elevator regions beside other buyers. Basis shows the lowest and highest bid in the state." }), `Highest first. USDA reports through ${fmtDY(newest)}.`],
      ["trend", `${N} price trend`, hubChart(S, ch, `Cash ${n}, average of tracked states`), "Week by week, cash bids only."],
      ["best", `Where ${n} bids are highest`, tbl(["REGION", "BUYER", "AVG $/BU"], best.map(({ y, b }) => [`<a href="${y.o.path}">${esc(y.o.m.name)}</a><span>${esc(b[0])}${wheat ? " · " + esc(y.x.label.replace(/ wheat.*/, "")) : ""}</span>`, esc(b[1] || "–"), [n2(b[2]), "avg"]]), { foot: "The top regional average in each state report, any buyer type." }), "Processors and river terminals usually top the list."],
      ["buyers", `${N} bids by type of buyer`, dps.size >= 2 ? tbl(["BUYER", "AVG $/BU", "STATE REPORTS"], [...dps].map(([d, vs]) => [esc(d), [n2(mean(vs.map((v) => v[1]))), "avg"], String(new Set(vs.map((v) => v[0].o.path)).size)]), { foot: "Not every state report covers every buyer type, so compare within a state page before you haul." }) : ""],
      ["perton", `${N} price per ton`, perTon(wheat ? E.map((y) => ({ k: y.k, label: `${y.o.m.name}, ${low1(y.x.label)}`, avg: y.x.avg })) : E.map((y) => ({ k: y.k, label: y.o.m.name, avg: y.x.avg })))],
      ["read", "How to read grain bids", HOW_GRAIN],
      ["more", "Other grain prices", `<ul class="rel">${Object.values(HUB).filter((h) => h.path !== path).map((h) => `<li><a href="${h.path}">${h.h1}${h.crop ? " by state" : " today, all crops"}</a></li>`).join("")}<li><a href="/learn/grain-prices/">Grain price guide</a><small>Bids, basis, yields and harvest</small></li><li><a href="/cattle-prices/">Feeder cattle prices</a><small>What corn is worth on the hoof</small></li></ul>`],
      ["faq", "Questions", faq(qs)],
      ["sources", "Sources and method", srcP],
    ];
  }
  const heroHtml = hero({ cr, kick, h1: H.h1, em: "today", lede, upd: `<span>Updated <b>${fmtDY(newest)}</b></span><span>From USDA AMS</span>`, factsHtml });
  const imgs = imageSet(kind, path, "", kw);
  applyPlace(path, blocks, qs);
  addRelated(blocks, { path, kind, paths: new Set() });
  const html = page({ title, desc: fit160([desc]), path, ld: [crumbsLd(cr), faqLd(qs)], body: heroHtml + "\n" + doc(blocks), strip, imgs });
  return { html, meta: { kind, last: newest, imgs: imgs.map((i) => i.slug) } };
}
