// Soil temperature pages: /soil-temperature/ (hub, all states, ZIP lookup) and
// 16 state pages, daily. Sources, no key needed: USDA NRCS SCAN stations (AWDB),
// NOAA U.S. Climate Reference Network daily files, and the Iowa State soil
// moisture network through the Iowa Environmental Mesonet. Averages, usual dates
// and map positions live in public/data/soil-stations.json. One `reports` row.
import { crumbsLd, facts, hero, cols, faq, tbl, esc, n0 } from "./html.js";
import { kwFor } from "./seo.js";
import { ST, RAIN, DROUGHT, SOIL, MON, MONTH, at, D, DY, plus, plural, list, fit, med, link, out, sum, prose, relList, shell, mapFig, usMap, store, asset, latest, save, stateLinks, pricePages } from "./weather.js";
import NOTES from "./content/places/soil-states.json";

const SLUG = "soil", DAYS = 10;
const AWDB = "https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data";
const CRN = "https://www.ncei.noaa.gov/pub/data/uscrn/products/daily01/updates/";
const ISU = "https://mesonet.agron.iastate.edu/cgi-bin/request/isusm.py";
export const SOIL_STATES = Object.keys(NOTES);

// ---------- fetching ----------

const sane = (v) => (Number.isFinite(v) && v > -30 && v < 130 ? Math.round(v * 10) / 10 : null);
async function get(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`soil http ${r.status} ${new URL(url).hostname}`);
  return r;
}
// { id: { t: [4-inch reading for each of the last 10 days], s: 2-inch, m: 8-inch } }, null = missing
export async function fetchSoil(ids, date) {
  const days = Array.from({ length: DAYS }, (_, i) => plus(date, i - DAYS + 1)), ix = Object.fromEntries(days.map((d, i) => [d, i]));
  const v = {}, bad = [], row = (id) => (v[id] = v[id] || { t: Array(DAYS).fill(null), s: Array(DAYS).fill(null), m: Array(DAYS).fill(null) });
  const want = new Set(ids);
  const jobs = [
    async () => {
      const q = `stationTriplets=*:*:SCAN&elements=STO:-4:1,STO:-2:1,STO:-8:1&beginDate=${days[0]}&endDate=${date}&duration=DAILY`;
      for (const x of await (await get(`${AWDB}?${q}`)).json()) {
        const id = "S" + x.stationTriplet.split(":")[0];
        if (!want.has(id)) continue;
        for (const e of x.data) for (const z of e.values || []) {
          const i = ix[z.date.slice(0, 10)], k = { "-4": "t", "-2": "s", "-8": "m" }[e.stationElement.heightDepth];
          if (i != null && k && z.value != null) row(id)[k][i] = sane(Number(z.value));
        }
      }
    },
    async () => {
      const q = [...want].filter((x) => x[0] === "I").map((x) => "station=" + x.slice(1)).join("&");
      const text = await (await get(`${ISU}?mode=daily&${q}&sts=${days[0]}T00:00Z&ets=${plus(date, 1)}T00:00Z&vars=soil04t&format=comma&missing=M&tz=America/Chicago`)).text();
      for (const l of text.split("\n").slice(1)) {
        const [s, d, x] = l.trim().split(",");
        if (want.has("I" + s) && ix[d] != null && x !== "M") row("I" + s).t[ix[d]] = sane(parseFloat(x));
      }
    },
    ...days.map((d) => async () => {
      const text = await (await get(`${CRN}${d.slice(0, 4)}/CRND0103-${d.replaceAll("-", "")}2359.txt`)).text();
      for (const l of text.split("\n")) {
        const p = l.trim().split(/\s+/), id = "C" + p[0];
        if (p.length < 28 || !want.has(id)) continue;
        const f = (x) => (Number(x) > -90 ? sane(Number(x) * 1.8 + 32) : null), o = row(id);
        o.t[ix[d]] = f(p[24]); o.s[ix[d]] = f(p[23]); o.m[ix[d]] = f(p[25]);
      }
    }),
  ];
  // A source that is down must not take the other two with it.
  // NOAA posts yesterday's file in the afternoon, so that one may be missing.
  await Promise.all(jobs.map((j, i) => j().catch((e) => { if (i < jobs.length - 1 || !/ 404 /.test(e && e.message)) bad.push(e && e.message); })));
  // The newest day most stations have.
  const n = days.map((_, i) => Object.values(v).filter((x) => x.t[i] != null).length), top = Math.max(...n);
  if (top < 150) throw new Error(`soil: only ${top} stations (${bad[0] || "no error"})`);
  let last = DAYS - 1;
  while (n[last] < top * 0.6) last--;
  return { d: days[last], v, last, bad };
}

export async function runSoil(env, strip, now = new Date()) {
  const { results } = await env.DB.prepare("SELECT path, dirty, html IS NOT NULL h FROM pages WHERE kind IN ('soil','hub_soil')").all();
  const row = await latest(env, SLUG), h = now.getUTCHours(), today = now.toISOString().slice(0, 10);
  // Once a day after 12 UTC, and a second look in the evening run for late stations.
  const got = row && row.t ? row.t : "";
  const due = !row || (h >= 12 && got < `${today}T12`) || (h >= 20 && got < `${today}T20`);
  if (!due && results.length > SOIL_STATES.length && !results.some((r) => r.dirty || !r.h)) return "";
  const A = await asset(env, "soil-stations.json");
  let data = row ? JSON.parse(row.body) : null, note = "";
  if (due) {
    const x = await fetchSoil(A.all.map((z) => z[0]), plus(today, -1));
    if (!data || x.d >= data.d) { data = { d: x.d, last: x.last, v: x.v }; await save(env, SLUG, x.d, JSON.stringify(data)); }
    if (x.bad.length) note = ` (${x.bad.length} source errors: ${x.bad[0]})`;
  }
  const geo = await asset(env, "county-maps.json"), ctx = { A, geo, data, strip, paths: await pricePages(env) };
  return `soil ${data.d}${note} ` + (await store(env, [...SOIL_STATES.map((c) => () => renderSoil(ST[c], ctx)), () => renderSoilHub(ctx)]));
}

// ---------- shared ----------

const deg = (v) => (v == null ? "–" : `${Math.round(v)}°F`);
const signed = (v) => (v == null ? "–" : [Math.round(v) === 0 ? "0" : `${v > 0 ? "+" : "−"}${Math.abs(Math.round(v))}`, "chg"]);
const band = (v) => (v == null ? "rx" : (v = Math.round(v)) <= 32 ? "t0" : v < 40 ? "t1" : v < 50 ? "t2" : v < 60 ? "t3" : v < 70 ? "t4" : "t5");
const KEY = [["t0", "32°F or colder"], ["t1", "33 to 39"], ["t2", "40 to 49"], ["t3", "50 to 59"], ["t4", "60 to 69"], ["t5", "70 or warmer"]];
const doy = (iso) => Math.min(364, Math.round((at(`2001-${iso.slice(5) === "02-29" ? "02-28" : iso.slice(5)}`) - at("2001-01-01")) / 864e5));
const day = (n) => D(plus("2001-01-01", Math.round(n)));
// Weekly averages, one value for the middle of each week.
const normAt = (N, k) => { if (!N) return null; const p = (((k - 3) / 7) % 52 + 52) % 52, i = Math.floor(p), a = N[i], b = N[(i + 1) % 52]; return a == null || b == null ? null : a + (b - a) * (p - i); };
const monthly = (N) => MON.map((_, m) => { const a = doy(`2001-${String(m + 1).padStart(2, "0")}-01`), l = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m]; let s = 0; for (let k = 0; k < l; k++) s += normAt(N, a + k); return s / l; });
// First day of the year the average curve is at T or higher; null = never, 0 = all winter.
const warmDay = (N, T) => { let lo = 0; for (let k = 0; k < 90; k++) if (normAt(N, k) < normAt(N, lo)) lo = k; if (normAt(N, lo) >= T) return 0; for (let k = lo; k < 240; k++) if (normAt(N, k) >= T) return k; return null; };

function reading(data, id) {
  const x = data.v[id], L = data.last;
  if (!x) return {};
  const t = x.t.slice(0, L + 1), w = t.slice(-7).filter((v) => v != null);
  const pick = (a) => a[L] ?? a[L - 1] ?? null;
  // A sensor that repeats one value all week outside frozen ground is stuck.
  if (w.length === 7 && new Set(w).size === 1 && !(w[0] >= 29 && w[0] <= 36)) return {};
  const now = pick(t);
  return { now, avg: now != null && w.length >= 4 ? sum(w) / w.length : null, wk: now != null && L >= 7 && t[L - 7] != null ? now - t[L - 7] : null, s: pick(x.s), m: pick(x.m), t };
}

const CROPS = { wheat: ["Spring wheat", 37], oats: ["Oats", 43], alfalfa: ["Alfalfa", 45], corn: ["Corn", 50], corn55: ["Corn", 55], soy: ["Soybeans", 59], sorghum: ["Grain sorghum", 65], cotton: ["Cotton", 65], peanut: ["Peanuts", 68] };
// States where fall ammonia is common enough to mention.
const AMMONIA = (c) => !["GA", "NC", "TX", "OK", "MI", "OH"].includes(c);
const rich = (t) => esc(t).replace(/\{\{([^|]+)\|([^}]+)\}\}/g, (_, u, x) => out(u, x));
const GUIDE = "/learn/soil-weather/soil-temperature-for-planting/";
const HOW = `USDA stations report the reading at the end of the day. NOAA and Iowa State stations report the average for the day.`;

// ---------- state ----------

export function renderSoil(s, { A, geo, data, strip, paths }) {
  const N = s.name, path = `${SOIL}${s.slug}/`, d = data.d, k = doy(d), note = NOTES[s.c], g = geo.states[s.c], kw = kwFor(path, `${N.toLowerCase()} soil temperature`);
  const S = A.states[s.c].map(([id, name, x, y, norm, dates, yrs, hi, lo]) => {
    const r = reading(data, id), n = normAt(norm, k - 3);
    // More than 25 degrees off the usual means a broken sensor, not weather.
    return n != null && r.avg != null && Math.abs(r.avg - n) > 25 ? { id, name, x, y, norm, dates, yrs, hi, lo } : { id, name, x, y, norm, dates, yrs, hi, lo, ...r, vs: n != null && r.avg != null ? r.avg - n : null };
  });
  const own = S.filter((x) => !/, [A-Z]{2}$/.test(x.name)), G = own.length >= 3 ? own : S, border = S.length - own.length;
  const L = G.filter((x) => x.now != null), all = S.filter((x) => x.now != null);
  if (!L.length) throw new Error(`soil: no readings for ${s.c}`);
  const now = med(L.map((x) => x.now)), hot = [...L].sort((a, b) => b.now - a.now)[0], cold = [...L].sort((a, b) => a.now - b.now)[0];
  const vs = L.map((x) => x.vs).filter((x) => x != null), mv = vs.length ? med(vs) : null, wk = L.map((x) => x.wk).filter((x) => x != null), mw = wk.length ? med(wk) : null;
  const curve = Array.from({ length: 52 }, (_, i) => { const z = G.filter((x) => x.norm && x.norm[i] != null).map((x) => x.norm[i]); return med(z); });
  const M = monthly(curve), im = (f) => M.indexOf(f(...M)), hiM = im(Math.max), loM = im(Math.min);
  const area = G === own ? `in ${N}` : `in and around ${N}`;
  const sameT = Math.round(hot.now) === Math.round(cold.now);
  const nowS = `The typical 4-inch soil temperature ${area} was ${deg(now)} on ${D(d)}`;
  const rangeS = L.length > 1 && !sameT ? `Readings ran from ${deg(cold.now)} at ${esc(cold.name)} to ${deg(hot.now)} at ${esc(hot.name)}` : `Every station read close to ${deg(now)}`;
  const vsS = mv == null ? "" : Math.abs(mv) < 1 ? "The past week was close to the usual for the date" : `The past week was about ${plural(Math.round(Math.abs(mv)), "degree")} ${mv > 0 ? "warmer" : "colder"} than usual for the date`;
  const wkS = mw == null ? "" : Math.abs(mw) < 1.5 ? "There has been little change in seven days" : `That is about ${Math.round(Math.abs(mw))} degrees ${mw > 0 ? "up" : "down"} from a week earlier`;
  const W = L.filter((x) => x.avg != null), over = W.filter((x) => x.avg >= 50).length, mi = at(d).getUTCMonth();
  const markS = !W.length || !AMMONIA(s.c) && mi >= 8 ? "" : mi >= 8 ? `${over === 0 ? `All ${W.length} stations have` : `${W.length - over} of ${W.length} stations have`} averaged below 50°F over the past week, the mark used for fall ammonia.` : mi <= 5 ? `${over === 0 ? `None of the ${W.length} stations has` : over === W.length ? `All ${W.length} stations have` : `${over} of ${W.length} stations ${over === 1 ? "has" : "have"}`} averaged 50°F or more over the past week, the usual start line for corn.` : "";
  const alpha = [...own].sort((a, b) => (a.name < b.name ? -1 : 1)), rows = [...alpha, ...S.filter((x) => !own.includes(x))];
  // map
  const r0 = g.w >= 480 ? 18 : 14, placed = [];
  for (const x of [...own, ...S.filter((z) => !own.includes(z))]) if (x.x != null && x.now != null && placed.every((p) => Math.hypot(p.x - x.x, p.y - x.y) > r0 * 2)) placed.push(x);
  const cl = (v, m) => Math.max(r0 + 1, Math.min(m - r0 - 1, v));
  const shapes = `<g class="base">${g.c.map((c) => `<path d="${c[2]}"><title>${esc(c[1])}</title></path>`).join("")}</g>` + placed.map((x) => `<g class="tdot"><circle class="${band(x.now)}" cx="${cl(x.x, g.w)}" cy="${cl(x.y, g.h)}" r="${r0}"><title>${esc(x.name)}: ${deg(x.now)}</title></circle><text x="${cl(x.x, g.w)}" y="${cl(x.y, g.h) + r0 * 0.36}" font-size="${r0}" text-anchor="middle">${Math.round(x.now)}</text></g>`).join("");
  // trend
  const tr = Array.from({ length: data.last + 1 }, (_, i) => { const z = L.map((x) => x.t[i]).filter((v) => v != null); return [plus(d, i - data.last), z.length >= Math.max(1, L.length * 0.4) ? med(z) : null]; }).filter((x) => x[1] != null);
  // crops
  const crops = note.crops.map((c) => { const [nm, T] = CROPS[c], ok = all.filter((x) => (x.avg ?? x.now) >= T).length, w = warmDay(curve, T); return { nm, T, ok, w }; });
  const ready = crops.filter((c) => c.ok > all.length / 2);
  const cropS = [10, 11, 0].includes(mi) ? `It is ${MONTH[mi]}, so the table shows how far the soil still has to go. A warm winter week does not count as a planting window.` : ready.length ? `At the past week's average, more than half of the stations are warm enough for ${list(ready.map((c) => c.nm.toLowerCase()))}.` : `The soil is too cold for all of these crops at most stations right now.`;
  // dates
  const dt = rows.filter((x) => x.dates), od = own.filter((x) => x.dates && x.dates[1]);
  const spring = [...(od.length ? od : dt)].filter((x) => x.dates[1]).sort((a, b) => a.dates[1][0] - b.dates[1][0]), e = spring[0], l = spring.at(-1);
  const fmtD = (z, w) => (!z ? "–" : z[0] <= 8 && w ? "all winter" : z[0] >= 364 ? "not by Dec 31" : `${day(z[0])}`);
  const rng = (z, w) => { const m = fmtD(z, w); return /all|not|–/.test(m) ? m : `${m}<br><small>${w && z[1] <= 8 ? "before Jan 8" : day(z[1])} to ${z[2] >= 364 ? "after Dec 31" : day(z[2])}</small>`; };
  const springS = !e ? "" : e === l || e.dates[1][0] === l.dates[1][0] ? `${esc(e.name)} usually holds above 50°F from about ${day(e.dates[1][0])}.` : `Soil holds above 50°F first at ${esc(e.name)}, ${e.dates[1][0] <= 8 ? "where it usually does so all winter" : `usually from about ${day(e.dates[1][0])}`}, and last at ${esc(l.name)}, around ${day(l.dates[1][0])}.`;
  const falls = (od.length ? od : dt).map((x) => x.dates[3]).filter(Boolean).map((z) => z[0]), mf = falls.length ? med(falls) : null;
  const fallS = mf == null ? "" : mf >= 355 ? `In most years the soil does not settle below 50°F before the end of December.` : `In fall the typical station settles below 50°F for good around ${day(mf)}.`;
  const c50 = warmDay(curve, 50);
  const rec = own.concat(S).find((x) => x.hi && x.yrs >= 8);
  const nb = SOIL_STATES.filter((c) => s.nb.includes(c)), more = [...nb, ...SOIL_STATES.filter((c) => c !== s.c && !nb.includes(c))].slice(0, Math.max(6, nb.length));
  const qs = [
    [`What is the soil temperature in ${N} right now?`, `${nowS}. ${rangeS}. ${vsS ? vsS + "." : ""}`],
    [`When does the soil reach 50°F in ${N}?`, `${c50 === 0 ? `On average the typical station does not fall below 50°F at all.` : c50 == null ? "" : `Averaged over the years, the typical station reaches 50°F at 4 inches around ${day(c50)}.`} ${springS}`.trim()],
    [`How cold does the ground get in ${N}?`, `${MONTH[loM]} is the coldest month, with an average of ${deg(M[loM])} at 4 inches. ${MONTH[hiM]} is the warmest at ${deg(M[hiM])}.${rec ? ` The lowest daily figure on file for ${esc(rec.name)} is ${deg(rec.lo[0])}, on ${DY(rec.lo[1])}.` : ""}`],
    ["Why is my field different from the station?", `Bare, dark or sandy ground warms faster than wet ground or ground under residue. Most of these stations sit under grass, which stays cooler on spring afternoons than bare soil. Use the station for the trend and a thermometer for the field.`],
  ];
  const blocks = [
    ["now", `${N} soil temperature by station`, prose(`<p>${nowS}. ${rangeS}. ${wkS ? wkS + "." : ""} ${vsS ? vsS + "." : ""}</p>${markS ? `<p>${markS}</p>` : ""}`)
      + tbl(["STATION", "4 IN", "7-DAY AVG", "VS USUAL", "7-DAY CHANGE", "2 IN", "8 IN"], rows.map((x) => [esc(x.name), x.now == null ? "–" : `<b>${deg(x.now)}</b>`, deg(x.avg), signed(x.vs), signed(x.wk), deg(x.s), deg(x.m)]), { foot: `Through ${DY(d)}. ${HOW} A dash means the station has not reported or does not measure that depth. A name such as “17 E” means 17 miles east of that town.` })],
    ["map", `${N} soil temperature map`, mapFig("sm", `4-inch soil temperature at stations ${area}, ${DY(d)}`, `${rangeS}.`, g.w, g.h, shapes, KEY, `Degrees Fahrenheit, 4 inches down. Where stations are too close together, one is shown.${border ? " Stations outside the state are in the table." : ""}`)],
    ["trend", `Soil temperature over the last ${tr.length} days`, tr.length >= 4 ? cols(tr.map((x) => D(x[0])), tr.map((x) => Math.max(0, x[1])), { fmt: (v) => `${Math.round(v)}°` }) + `<p class="note">The middle station ${area}, 4 inches down, °F.</p>` : ""],
    ["crops", "Is the soil warm enough to plant?", prose(`<p>${cropS} Look for several days in a row at or above the number, and a forecast that keeps it there.</p>`)
      + tbl(["CROP", "NEEDS", "STATIONS WARM ENOUGH", "USUALLY REACHED"], crops.map((c) => [c.nm, `${c.T}°F`, `${c.ok} of ${all.length}`, c.w === 0 ? "all winter" : c.w == null ? "–" : day(c.w)]), { cls: "", foot: `Minimums follow ${out("https://extensionpubs.unl.edu/publication/g2122/na/html/view", "Nebraska Extension's chart")}, with ${note.crops.includes("corn55") ? "55" : "50"}°F for corn, ${note.crops.includes("corn55") ? "as in Georgia" : "where most states start"}, and ${out("https://site.extension.uga.edu/cook/2018/04/soil-temperatures-and-planting", "University of Georgia")} figures for cotton and peanuts. The last column is when the average 4-inch curve ${area} crosses the number.` })],
    ["use", `What ${N} growers use it for`, prose(note.use.map((p) => `<p>${rich(p)}</p>`).join(""))],
    ["dates", `When does soil reach 50°F in ${N}?`, prose(`<p>${springS} ${fallS}</p>`)
      + tbl(["STATION", "FIRST WEEK AT 50°F", "STAYS ABOVE 50°F", "STAYS ABOVE 60°F", "STAYS BELOW 50°F"], dt.map((x) => [esc(x.name), rng(x.dates[0], 1), rng(x.dates[1], 1), rng(x.dates[2], 1), rng(x.dates[3])]), { foot: `Middle year, with the earliest and latest below it, from the 7-day average at 4 inches. Records run from 2011 or the station's start to December 27, 2026. “First week” can be a warm spell that does not last. That is why the next column matters more.` })],
    ["normal", `Average soil temperature by month in ${N}`, cols(MON, M, { fmt: (v) => `${Math.round(v)}°`, hi: mi }) + `<p class="note">Average 4 inches down at the middle station ${area}, °F, 2011 to 2026. ${MONTH[loM]} is the coldest month and ${MONTH[hiM]} the warmest.</p>`],
    ["faq", "Questions", faq(qs)],
    ["related", "More soil, rain and price pages", relList([[SOIL, "Soil temperature map, all states", "with ZIP lookup"], [GUIDE, "Soil temperature for planting"], ...(!AMMONIA(s.c) ? [] : [["/learn/farm-costs/anhydrous-ammonia/", "Anhydrous ammonia guide"]]), [`${RAIN}${s.slug}/`, `${N} rainfall totals`], [`${DROUGHT}${s.slug}/`, `${N} drought monitor`], ...stateLinks(s, paths), ...more.map((c) => [`${SOIL}${ST[c].slug}/`, `${ST[c].name} soil temperature`])])],
    ["sources", "Sources and method", prose(`<p>Readings come from the ${out("https://www.nrcs.usda.gov/resources/data-and-reports/soil-climate-analysis-network", "USDA Soil Climate Analysis Network")} and NOAA's ${out("https://www.ncei.noaa.gov/access/crn/", "U.S. Climate Reference Network")}${S.some((x) => x.id[0] === "I") ? `, plus Iowa State University's soil moisture network through the ${out("https://mesonet.agron.iastate.edu/agclimate/", "Iowa Environmental Mesonet")}` : ""}. ${HOW} They are preliminary, and the page updates once a day. NOAA measures at 5, 10 and 20 centimeters, which we list as 2, 4 and 8 inches.</p><p>${esc(note.src)} “Usual” is each station's own average for the same week, from 2011 or the station's first year on, with at least five years. Sensors that get stuck or read far off are left out.</p>`)],
  ];
  const cr = [["Home", "/"], ["Soil temperature", SOIL], [N, path]];
  const heroHtml = hero({ cr, kick: `${s.c} · ${plural(S.length, "STATION", "STATIONS")} · DAILY`, h1: `${N} soil temperature`, em: `through ${D(d)}`, lede: `${N} soil temperature at 4 inches, day by day, from ${S.length} stations${border ? ` in and near the state` : ""}. ${nowS}. ${vsS ? vsS + "." : ""}`,
    upd: `<span>Through <b>${DY(d)}</b></span><span>Data: USDA, NOAA${S.some((x) => x.id[0] === "I") ? ", Iowa State" : ""}</span>`,
    factsHtml: facts([["4 INCHES, TYPICAL", deg(now), mv == null ? D(d) : Math.abs(mv) < 1 ? "near usual" : `${Math.round(Math.abs(mv))}° ${mv > 0 ? "above" : "below"} usual`, true], ["WARMEST", deg(hot.now), esc(hot.name), false], ["COLDEST", deg(cold.now), esc(cold.name), false], ["USUALLY 50°F BY", c50 === 0 ? "all winter" : c50 == null ? "–" : day(c50), c50 === 0 ? "typical station" : "in spring", false]]) });
  return shell({ path, kind: "soil", st: s.c, kw, cr, heroHtml, blocks, qs, strip, last: d,
    data: { name: `${N} soil temperature at 4 inches`, description: `Daily soil temperature at ${S.length} stations ${area}, with 7-day averages and usual planting dates.`, place: N, based: ["https://www.nrcs.usda.gov/resources/data-and-reports/soil-climate-analysis-network", "https://www.ncei.noaa.gov/access/crn/"] },
    title: fit([`${N} Soil Temperature Today: 4-Inch Map by Station`, `${N} Soil Temperature Today: 4-Inch Map`, `${N} Soil Temperature: 4-Inch Map`], 60),
    desc: fit([`${N} soil temperature at 4 inches from ${S.length} stations, updated daily: map, 7-day average, how it compares with usual, and when soil reaches 50°F.`, `${N} soil temperature at 4 inches from ${S.length} stations, daily: map, 7-day average, and when soil reaches 50°F.`], 160) });
}

// ---------- hub ----------

export function renderSoilHub({ A, geo, data, strip }) {
  const path = SOIL, d = data.d, kw = kwFor(path, "soil temperature map"), mi = at(d).getUTCMonth();
  const L = A.all.map(([id, name, st, la, lo]) => ({ id, name, st, la, lo, ...reading(data, id) })).filter((x) => x.now != null);
  const by = {}; for (const x of L) (by[x.st] = by[x.st] || []).push(x);
  const S = Object.keys(ST).map((c) => { const z = by[c] || [], w = z.map((x) => x.wk).filter((x) => x != null); return { c, s: ST[c], n: z.length, now: z.length ? med(z.map((x) => x.now)) : null, lo: z.length ? Math.min(...z.map((x) => x.now)) : null, hi: z.length ? Math.max(...z.map((x) => x.now)) : null, wk: w.length ? med(w) : null }; });
  const R = Object.fromEntries(S.map((x) => [x.c, x.now])), has = S.filter((x) => x.now != null), low48 = has.filter((x) => !["AK", "HI"].includes(x.c));
  const warm = [...low48].sort((a, b) => b.now - a.now), over = low48.filter((x) => Math.round(x.now) >= 50), froz = low48.filter((x) => x.now < 32.5);
  const pg = new Set(SOIL_STATES), nm = (x) => (pg.has(x.c) ? link(`${path}${x.s.slug}/`, x.s.name) : x.s.name);
  const stns = [...L].filter((x) => !["AK", "HI"].includes(x.st)).sort((a, b) => b.now - a.now), top = stns[0], bot = stns.at(-1);
  const sum1 = `On ${D(d)} the typical station was at 50°F or warmer in ${plural(over.length, "state")} and at or below freezing in ${froz.length}`;
  const qs = [
    ["What is the soil temperature in my area?", `Type your ZIP code into the box on this page. It shows the three closest public stations, how far away they are and what the soil 4 inches down was on ${D(d)}. If the closest one is more than about 50 miles off, trust a thermometer in your own ground more.`],
    ["At what depth is soil temperature measured?", "Farm advice usually means 4 inches, and that is what this soil temperature map shows. Seed is often only 1 to 2 inches deep, where the soil warms faster by day and cools faster at night."],
    ["Which states have the warmest soil now?", `${list(warm.slice(0, 3).map((x) => `${x.s.name} (${deg(x.now)})`))}, by the middle station in each state outside Hawaii. The coldest are ${list(warm.slice(-3).reverse().map((x) => `${x.s.name} (${deg(x.now)})`))}.`],
    ["What soil temperature stops crabgrass?", `Crabgrass starts to sprout when soil reaches about 55°F in spring, according to ${out("https://extension.umn.edu/weeds/crabgrass", "University of Minnesota Extension")}. A pre-emergent product has to go down before that.`],
  ];
  const find = `<div class="calc"><form class="cform" id="soilzip" action="#zip"><div class="full"><label for="z-zip">ZIP CODE</label><input id="z-zip" name="z-zip" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="5" pattern="[0-9]{5}" placeholder="50010"><p class="hint">Five digits. Nothing you type leaves this page.</p></div></form><div class="panel sheet" aria-live="polite"><p class="kick">CLOSEST STATIONS, 4 INCHES DOWN</p><dl id="z-out"><dt>Enter a ZIP code</dt><dd>–</dd></dl></div></div><script type="application/json" id="soilst">${JSON.stringify(L.map((x) => [x.name, x.st, x.la, x.lo, Math.round(x.now)])).replace(/</g, "\\u003c")}</script>`;
  const blocks = [
    ["map", "Soil temperature map of the US", prose(`<p>${sum1}. The warmest reading in the lower 48 was ${deg(top.now)} at ${esc(top.name)}, ${ST[top.st].name}. The coldest was ${deg(bot.now)} at ${esc(bot.name)}, ${ST[bot.st].name}.</p>`)
      + usMap("usm", `Soil temperature 4 inches down by state, ${DY(d)}`, `${over.length} states at 50°F or warmer, ${froz.length} at or below freezing.`, geo, path, (c) => band(R[c]), (c) => (R[c] == null ? "no station" : deg(R[c])), [...KEY, ["rx", "no station"]], `The middle station in each state. Large states hide big differences, so use the soil temperature map for the big picture and the ZIP lookup for your area.`, (c) => pg.has(c))],
    ["zip", "Soil temperature by ZIP code", find, "Finds the three public stations closest to your ZIP code."],
    ["states", "Soil temperature by state", tbl(["STATE", "TYPICAL", "COLDEST", "WARMEST", "7-DAY CHANGE", "STATIONS"], has.map((x) => [nm(x), `<b>${deg(x.now)}</b>`, deg(x.lo), deg(x.hi), signed(x.wk), String(x.n)]), { foot: `4 inches down, ${DY(d)}. Typical is the middle station. ${list(S.filter((x) => x.now == null).map((x) => x.s.name)) || "No state"} had no reading.` }), "The 16 linked states have their own page with every station, averages and planting dates."],
    ["use", "What the numbers mean", prose(`<p>Soil at 4 inches decides when seed wakes up. Spring wheat and oats start in the upper 30s and low 40s. Corn needs about 50°F, soybeans do better in the upper 50s, and cotton, sorghum and peanuts want 65°F or more. The full list is in our guide to ${link(GUIDE, "soil temperature for planting")}.</p><p>In fall the same number works in reverse. ${out("https://crops.extension.iastate.edu/encyclopedia/remember-50-degrees", "Iowa State Extension")} tells farmers to hold ${link("/learn/farm-costs/anhydrous-ammonia/", "anhydrous ammonia")} until the soil is at 50°F and still cooling. Lawn care follows it too, since crabgrass sprouts at about 55°F.</p>`)
      + tbl(["SOIL AT 4 INCHES", "WHAT IT MEANS"], [["32°F or colder", "Frozen or close to it"], ["40°F", "Nitrification almost stops; oats can sprout soon after"], ["50°F", "Corn starts; fall ammonia is held until soil drops below this"], ["55°F", "Crabgrass begins to sprout"], ["60°F", "Soybeans come up fast"], ["65°F and up", "Cotton, sorghum and peanuts"]], { cls: "" })],
    ["read", "How to read a station", prose(`<p>A station is one spot, usually under grass on level ground. Dark bare soil can be several degrees warmer on a sunny afternoon, and wet or shaded ground cooler. ${HOW} A 7-day average tells you more than any single day. Read a soil temperature map for the trend across a region, not for one field.</p><p>Moisture changes the picture as well. Wet soil warms slowly, so check ${link(RAIN, "rainfall totals")} and the ${link(DROUGHT, "drought monitor")} for your state next to this map.</p>`)],
    ["faq", "Questions", faq(qs)],
    ["related", "Soil, rain and price pages", relList([...SOIL_STATES.map((c) => [`${path}${ST[c].slug}/`, `${ST[c].name} soil temperature`, deg(R[c])]), [GUIDE, "Soil temperature for planting"], [RAIN, "Rainfall totals by state"], ["/grain-prices/", "Grain prices by state"]])],
    ["sources", "Sources and method", prose(`<p>We read ${n0(L.length)} stations once a day: the ${out("https://www.nrcs.usda.gov/resources/data-and-reports/soil-climate-analysis-network", "USDA Soil Climate Analysis Network")}, NOAA's ${out("https://www.ncei.noaa.gov/access/crn/", "U.S. Climate Reference Network")} and, in Iowa, the Iowa State University network through the ${out("https://mesonet.agron.iastate.edu/agclimate/", "Iowa Environmental Mesonet")}. Values are preliminary. ZIP code locations come from the U.S. Census Bureau, and distances are straight lines.</p>`)],
  ];
  const cr = [["Home", "/"], ["Soil temperature", path]];
  const heroHtml = hero({ cr, kick: `${n0(L.length)} STATIONS · 4 INCHES DOWN · DAILY`, h1: "Soil temperature map", em: `by state and ZIP code, ${D(d)}`, lede: `Soil temperature map for the whole country, 4 inches down, from ${n0(L.length)} public stations. ${sum1}. Enter a ZIP code to find the stations closest to you.`,
    upd: `<span>Through <b>${DY(d)}</b></span><span>Data: USDA, NOAA, Iowa State</span>`,
    factsHtml: facts([["WARMEST STATE", deg(warm[0].now), warm[0].s.name, true], ["COLDEST STATE", deg(warm.at(-1).now), warm.at(-1).s.name, false], ["AT 50°F OR WARMER", String(over.length), "of the lower 48", false], ["FROZEN OR CLOSE", String(froz.length), "states, typical station", false]]) });
  return shell({ path, kind: "hub_soil", st: "", kw, cr, heroHtml, blocks, qs, strip, last: d, data: { name: "U.S. soil temperature at 4 inches", description: "Daily soil temperature at public stations by state.", place: "United States", based: ["https://www.nrcs.usda.gov/resources/data-and-reports/soil-climate-analysis-network", "https://www.ncei.noaa.gov/access/crn/"] }, title: "Soil Temperature Map by State and ZIP Code, Updated Daily",
    desc: `Soil temperature map for ${DY(d)}: 4-inch readings from ${n0(L.length)} stations by state, plus a ZIP code lookup and what each temperature means for planting.` });
}
