// City rainfall pages: /rainfall-totals/{state}/{city}/, daily, from the same
// NOAA station feed (ACIS) as the state pages. Static facts per city (stations,
// normals, records) live in public/data/rain-cities.json. The cron makes three
// requests a day for all cities together and stores them as one `reports` row.
import { crumbsLd, facts, hero, cols, faq, tbl, esc } from "./html.js";
import { kwFor } from "./seo.js";
import { ST, RAIN, DROUGHT, MON, MONTH, D, DY, at, plus, inch, plural, list, fit, link, out, sum, cell, diff, prose, relList, shell, store, asset, latest, save, Lv, pc, hasHay } from "./weather.js";

const API = "https://data.rcc-acis.org/MultiStnData";
const SLUG = "acis-city";
// Along the West Coast and in the desert Southwest the rain year starts on October 1.
const WET = new Set(["CA", "OR", "WA", "NV", "AZ"]);

const num = (v) => { if (v === "T") return 0.001; const x = parseFloat(v); return Number.isFinite(x) ? x : null; };
async function ask(body, want) {
  const r = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`acis city http ${r.status}`);
  const o = {};
  for (const x of (await r.json()).data || []) {
    // One station can be asked for under two of its ids.
    for (const s of x.meta.sids) { const id = s.split(" ")[0]; if (want.has(id)) o[id] = [...x.data]; }
  }
  return o;
}

// v: station totals [day, 7 days, 30 days, month, year, normal year, since Oct 1, normal since Oct 1]
// d: last 30 days, one value a day; m: months of this year. d and m only for each city's main station.
export async function fetchCities(C, date) {
  const main = Object.values(C).map((c) => c.p[0]), all = [...new Set([...main, ...Object.values(C).flatMap((c) => c.near.map((n) => n[0]))])];
  const s = (duration, maxmissing) => ({ name: "pcpn", duration, reduce: "sum", maxmissing });
  const oct = { name: "pcpn", duration: "std", season_start: "10-01", reduce: "sum" };
  const v = await ask({ sids: all.join(","), date, meta: "sids", elems: [{ name: "pcpn" }, s(7, 1), s(30, 3), s("mtd", 3), s("ytd", 15), { name: "pcpn", duration: "ytd", reduce: "sum", normal: "1" }, { ...oct, maxmissing: 8 }, { ...oct, normal: "1" }] }, new Set(all));
  if (Object.keys(v).length < all.length * 0.6) throw new Error(`acis city: only ${Object.keys(v).length} stations`);
  const sids = main.join(","), w = new Set(main), y = date.slice(0, 4);
  const d = await ask({ sids, sdate: plus(date, -29), edate: date, meta: "sids", elems: [{ name: "pcpn" }] }, w);
  const m = await ask({ sids, sdate: `${y}-01`, edate: `${y}-12`, meta: "sids", elems: [{ name: "pcpn", interval: "mly", duration: "mly", reduce: "sum", maxmissing: 2 }] }, w);
  for (const k of Object.keys(v)) v[k] = v[k].map(num);
  for (const o of [d, m]) for (const k of Object.keys(o)) o[k] = o[k].map((x) => num(x[0]));
  return { v, d, m };
}

export async function runCities(env, strip, now = new Date()) {
  const { results } = await env.DB.prepare("SELECT path, dirty, html IS NOT NULL h FROM pages WHERE kind = 'rain_city'").all();
  const row = await latest(env, SLUG), h = now.getUTCHours();
  const want = plus(now.toISOString().slice(0, 10), h >= 12 ? -1 : -2);
  const due = !row || (h >= 12 && row.d < want);
  const C = await (due || results.some((r) => r.dirty || !r.h) || !results.length ? asset(env, "rain-cities.json") : null);
  if (!C) return "";
  let data = row ? { d: row.d, ...JSON.parse(row.body) } : null;
  if (due) {
    const got = await fetchCities(C, want);
    data = { ...got, d: want, day: got.d };
    await save(env, SLUG, want, JSON.stringify({ v: got.v, day: got.d, m: got.m }));
  }
  const dr = await latest(env, "usdm"), usdm = dr ? JSON.parse(dr.body) : null;
  return `cities ${data.d} ` + (await store(env, Object.keys(C).map((slug) => () => renderCity(slug, C, data, usdm, strip))));
}

const cityPath = (slug, c) => `${RAIN}${ST[c.st].slug}/${slug}/`;
const yearOf = (iso) => iso.slice(0, 4);
const share = (a, n) => Math.round((sum(a.map((i) => n[i])) / sum(n)) * 100);

export function renderCity(slug, C, data, usdm, strip) {
  const c = C[slug], s = ST[c.st], path = cityPath(slug, c), N = c.n, d = data.d, y = yearOf(d), mi = at(d).getUTCMonth();
  const The = slug === "bay-area" ? "the Bay Area" : N, K = `${N} Rainfall Totals`, k = `${N} rainfall totals`, kw = kwFor(path, `${N.toLowerCase()} rainfall totals`);
  const wet = WET.has(c.st), Z = [null, null, null, null, null, null, null, null];
  const lead = { n: c.p[1], v: data.v[c.p[0]] || Z, mi: 0 };
  const S = [lead, ...c.near.map(([id, n, m]) => ({ n, v: data.v[id] || Z, mi: m }))].filter((x) => x === lead || x.v.some((z, i) => i < 5 && z != null));
  const V = lead.v, L30 = data.day[c.p[0]] || [], M = data.m[c.p[0]] || [], ann = sum(c.norm);
  const best = (i) => S.filter((x) => x.v[i] != null).sort((a, b) => b.v[i] - a.v[i]);
  const day = best(0), wk = best(1), m30 = best(2), wetN = day.filter((x) => x.v[0] >= 0.01).length;
  const off = (v, n) => `${Math.abs(v - n).toFixed(1)} inches ${v >= n ? "above" : "below"} normal`;
  const pct = V[4] != null && V[5] > 0 ? Math.round((V[4] / V[5]) * 100) : null;
  const dayS = V[0] == null ? (day.length && day[0].v[0] < 0.01 ? `No rain was measured on ${D(d)} at the ${day.length} stations that have reported` : day.length ? `${esc(day[0].n)} had ${inch(day[0].v[0])} of rain on ${D(d)}, the most of the stations here that have reported` : `No station has reported for ${D(d)} yet`)
    : V[0] >= 0.01 ? `${esc(lead.n)} measured ${inch(V[0])} of rain on ${D(d)}` : V[0] === 0.001 ? `${esc(lead.n)} had only a trace of rain on ${D(d)}` : `${esc(lead.n)} was dry on ${D(d)}`;
  const areaS = day.length > 1 ? (V[0] == null ? "" : day[0].v[0] >= 0.01 ? (day[0] === lead ? `That was the most among the ${day.length} stations that reported` : `The most in the area was ${inch(day[0].v[0])} at ${esc(day[0].n)}`) : `No station in the area had measurable rain`) : "";
  // last 30 days
  const days = L30.map((v, i) => [plus(d, i - (L30.length - 1)), v]), wetD = days.filter((x) => x[1] >= 0.01), missD = days.filter((x) => x[1] == null).length;
  const big = [...wetD].sort((a, b) => b[1] - a[1]);
  let since = 0; for (let i = days.length - 1; i >= 0 && days[i][1] != null && days[i][1] < 0.01; i--) since++;
  const lastS = wetD.length ? `It rained on ${wetD.length} of the past 30 days at ${esc(lead.n)}. The wettest was ${D(big[0][0])}, with ${inch(big[0][1])}. ${since > 1 ? `The station has now gone ${since} days without measurable rain.` : ""}` : `${esc(lead.n)} has had no measurable rain in the past 30 days.`;
  // months of this year
  const done = M.slice(0, mi).map((v, i) => [i, v]).filter((x) => x[1] != null);
  const mw = done.length ? done.reduce((a, b) => (b[1] - c.norm[b[0]] > a[1] - c.norm[a[0]] ? b : a)) : null, md = done.length ? done.reduce((a, b) => (b[1] - c.norm[b[0]] < a[1] - c.norm[a[0]] ? b : a)) : null;
  const rows = MONTH.slice(0, mi + 1).map((t, i) => [i === mi ? `${t} (so far)` : t, cell(i === mi ? V[3] : M[i]), c.norm[i].toFixed(2), i === mi ? "–" : diff(M[i], c.norm[i])]);
  // normals
  const rank = c.norm.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]), top3 = rank.slice(0, 3).map((x) => x[1]).sort((a, b) => a - b);
  const grow = share([3, 4, 5, 6, 7, 8], c.norm);
  const withYear = (t, v) => (v != null ? t : "");
  const yrs = c.yrs.slice(-10), avg10 = sum(yrs.map((x) => x[1])) / (yrs.length || 1);
  const recLabel = c.area ? `the ${esc(N)} area record, which joins the sites used since ${c.since}` : `the ${esc(lead.n)} record, which starts in ${c.since}`;
  const rec0 = c.days[0], broke = days.find((x) => x[1] != null && x[1] >= c.days[4][0]);
  const dr = usdm ? usdm.s[c.st][0] : null;
  const head = ["STATION", `${D(d).toUpperCase()}<br><small>24 hours</small>`, "7 DAYS", "30 DAYS", `${MON[mi].toUpperCase()} SO FAR`, ...(wet ? ["SINCE OCT 1"] : []), `${y} SO FAR`, "VS NORMAL"];
  const line = (x) => [x === lead ? `<b>${esc(x.n)}</b>` : esc(x.n), cell(x.v[0]), cell(x.v[1]), cell(x.v[2]), cell(x.v[3]), ...(wet ? [cell(x.v[6])] : []), cell(x.v[4]), diff(x.v[4], x.v[5])];
  const sorted = [lead, ...S.slice(1).sort((a, b) => (a.n < b.n ? -1 : 1))];
  const season = wet && V[6] != null && V[7] > 0 ? `Since the rain year began on October 1, it has had ${inch(V[6])}, against a normal of ${inch(V[7])}.` : "";
  const yearS = V[4] != null ? `So far in ${y} the station has ${inch(V[4])} of rain. Normal for January 1 to ${D(d)} is ${inch(V[5])}, so it is ${off(V[4], V[5])}, or ${pct}% of normal.` : `The station is missing too many days for a fair ${y} total.`;
  const others = Object.keys(C).filter((z) => z !== slug && C[z].st === c.st);
  const extra = others.length < 3 ? s.nb.flatMap((q) => Object.keys(C).filter((z) => C[z].st === q)).slice(0, 4 - others.length) : [];
  const cityLinks = [...others, ...extra].slice(0, 9).map((z) => { const v = (data.v[C[z].p[0]] || Z)[1]; return [cityPath(z, C[z]), `${C[z].n} rainfall totals`, v != null ? `${cell(v)} in 7 days` : ""]; });
  const qs = [
    [`How much rain did ${The} get in the last 24 hours?`, `${dayS}. ${areaS ? areaS + ". " : ""}Totals are for the calendar day and appear here the next morning.`],
    [`How much rain has ${The} had this year?`, `${V[4] != null ? `${inch(V[4])} at ${esc(lead.n)} from January 1 through ${DY(d)}, which is ${off(V[4], V[5])}.` : `${esc(lead.n)} has too many missing days for a ${y} total.`} ${season}`.trim()],
    [`What is the average yearly rainfall in ${The}?`, `${ann.toFixed(1)} inches, by the 1991 to 2020 average at ${esc(lead.n)}. ${MONTH[rank[0][1]]} is normally the wettest month with ${inch(rank[0][0])}, and ${MONTH[rank[11][1]]} the driest with ${inch(rank[11][0])}.`],
    [`What is the most rain ${The} ever got in one day?`, `${inch(rec0[0])} on ${DY(rec0[1])}, in ${recLabel}.`],
  ];
  const blocks = [
    ["totals", `${k} by station`, prose(`<p>${dayS}. ${areaS ? areaS + "." : ""} ${wk.length && wk[0].v[1] >= 0.01 ? `Over the past 7 days the highest total was ${inch(wk[0].v[1])} at ${esc(wk[0].n)}.` : "None of the stations has had measurable rain in the past 7 days."}</p><p>${yearS} ${season}</p>`)
      + tbl(head, sorted.map(line), { foot: `Inches, through ${DY(d)}. T is a trace. A dash means days are missing or the station has no long-term average. A name such as “2.1 NNE” means the gauge is 2.1 miles north-northeast of that town.` })],
    ["days", "Rain over the last 30 days", prose(`<p>${lastS}</p>`) + (wetD.length ? cols(days.map((x, i) => (i % 6 === 0 ? D(x[0]) : "")), days.map((x) => (x[1] == null || x[1] === 0.001 ? 0 : x[1])), { fmt: (v) => (v ? v.toFixed(2) : ""), hi: days.indexOf(big[0]), maxv: big[0][1] * 1.1 }) + `<p class="note">Inches a day at ${esc(lead.n)}.${missD ? ` ${plural(missD, "day")} missing.` : ""}</p>`
      + tbl(["RAINY DAY", "INCHES"], [...wetD].reverse().slice(0, 12).map((x) => [DY(x[0]), x[1].toFixed(2)]), { cls: "", foot: wetD.length > 12 ? "The 12 most recent days with rain." : null }) : "")],
    ["months", `${y} rainfall by month`, (mw && mw[1] > c.norm[mw[0]] && md[1] < c.norm[md[0]] ? prose(`<p>${MONTH[mw[0]]} has been the wettest month against normal, with ${inch(mw[1])}. ${MONTH[md[0]]} fell the furthest short, with ${inch(md[1])} when ${inch(c.norm[md[0]])} is usual.</p>`) : "")
      + tbl(["MONTH", y, "NORMAL", "DIFFERENCE"], rows, { cls: "", foot: `Inches at ${esc(lead.n)}. Normal is the 1991 to 2020 average for the whole month.` })],
    ["average", `Average rainfall in ${The}`, prose(`<p>${The[0].toUpperCase() + The.slice(1)} gets ${ann.toFixed(1)} inches of precipitation in a normal year${c.rd ? `, spread over about ${c.rd} days with measurable rain or snow` : ""}. The three wettest months are ${list(top3.map((i) => MONTH[i]))}, which bring ${share(top3, c.norm)}% of the yearly total. ${grow >= 65 ? `About ${grow}% falls from April to September, when crops and pasture can use it.` : grow <= 30 ? `Only about ${grow}% falls from April to September, so summer crops and pasture depend on irrigation or stored water.` : `April to September brings about ${grow}%.`}</p>`)
      + cols(MON, c.norm, { fmt: (v) => v.toFixed(1), hi: rank[0][1] }) + `<p class="note">Normal inches per month at ${esc(lead.n)}, 1991 to 2020.</p>`],
    ["years", "Rainfall by year", prose(`<p>The wettest full year in ${recLabel}, was ${c.hi[0]} with ${c.hi[1].toFixed(1)} inches. The driest was ${c.lo[0]} with ${c.lo[1].toFixed(1)}.${yrs.length >= 8 ? ` The last ${yrs.length} full years averaged ${avg10.toFixed(1)} inches.` : ""}</p>`)
      + (yrs.length ? tbl(["YEAR", "INCHES", "VS NORMAL"], [...yrs].reverse().map(([a, b]) => [String(a), b.toFixed(1), diff(b, ann)]), { cls: "", foot: "Years with more than 10 missing days are left out." }) : "")],
    ["records", "Heaviest rain on record", prose(`<p>${broke ? `This past month made the list: ${D(broke[0])} brought ${inch(broke[1])}. ` : ""}The wettest month on record is ${MONTH[+c.wm[1].slice(5) - 1]} ${c.wm[1].slice(0, 4)}, with ${inch(c.wm[0])}. The longest run without measurable rain lasted ${c.dry[0]} days and ended on ${DY(c.dry[1])}.</p>`)
      + tbl(["DATE", "RAIN IN ONE DAY"], c.days.map(([v, a]) => [DY(a), `${v.toFixed(2)} in`]), { cls: "", foot: `From ${recLabel}, through December 27, 2026.` })],
    ["faq", "Questions", faq(qs)],
    ["related", "More rainfall and drought pages", relList([[`${RAIN}${s.slug}/`, `${s.name} rainfall totals`, "all stations"], [`${DROUGHT}${s.slug}/`, `${s.name} drought monitor`, dr ? `${pc(Lv(dr, 1)).replace("under ", "&lt;")} in drought` : ""], ...cityLinks, ...(hasHay(s) ? [[`/hay-prices/${s.slug}/`, `${s.name} hay prices`]] : []), ["/learn/soil-weather/how-to-measure-rainfall/", "How to measure rainfall"]])],
    ["sources", "Sources and method", prose(`<p>Daily totals, normals and records come from National Weather Service, cooperative and volunteer (CoCoRaHS) stations through the ${out("https://www.rcc-acis.org/", "Applied Climate Information System")} of NOAA's Regional Climate Centers. Recent values are preliminary and can be corrected. Volunteer gauges are read in the morning, so their day can differ from the airport's by several hours.</p><p>Rain is patchy. If a storm crossed one side of town, compare the closest two or three stations before you trust a single number. For planting or spraying, use a gauge in the field.</p>`)],
  ];
  const cr = [["Home", "/"], ["Rainfall totals", RAIN], [s.name, `${RAIN}${s.slug}/`], [N, path]];
  const heroHtml = hero({ cr, kick: `${c.st} · ${S.length} STATIONS · DAILY`, h1: K, em: `through ${D(d)}`, lede: `${k} for the last 24 hours, 7 days, 30 days and ${wet ? "the rain year" : "the year"}, from ${S.length} stations in and around ${The}. ${dayS}.`,
    upd: `<span>Through <b>${DY(d)}</b></span><span>Data: NOAA Regional Climate Centers</span>`,
    factsHtml: facts([[D(d).toUpperCase(), cell(V[0]), `in, ${esc(lead.n)}`, true], ["PAST 7 DAYS", cell(V[1]), wk.length && wk[0] !== lead && wk[0].v[1] >= 0.01 ? `in, most ${cell(wk[0].v[1])}` : "in", false], wet ? ["SINCE OCT 1", cell(V[6]), V[7] ? `in, normal ${V[7].toFixed(1)}` : "in", false] : ["PAST 30 DAYS", cell(V[2]), "in", false], [`${y} SO FAR`, cell(V[4]), pct ? `in, ${pct}% of normal` : "in", false]]) });
  return shell({ path, kind: "rain_city", st: c.st, kw, cr, heroHtml, blocks, qs, strip, last: d,
    title: fit([`${K}: Last 24 Hours, 7 Days and ${y}`, `${K}: 24 Hours, 7 Days, ${y}`, `${K}: 24 Hours to ${y}`, `${K}: ${D(d)}`, K], 60),
    desc: fit([`${K} for the last 24 hours, 7 days, 30 days and ${y} at ${S.length} area stations, compared with normal, plus monthly averages and record rain.`, `${K} for the last 24 hours, 7 days and ${y} at ${S.length} area stations, with normals and record rain.`, `${K} for the last 24 hours, 7 days and ${y}, with normals and records.`], 160) });
}
