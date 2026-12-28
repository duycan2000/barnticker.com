// Renders the BarnTicker homepage from the page metadata the cron already
// stores in D1 (no extra USDA calls and no report parsing), using the
// approved homepage design in partials/home.html.
import HOME from "./partials/home.html";
import { esc, n0, n2 } from "./html.js";
import { gate } from "./release.js";
import { imageSet, figure, imagesLd, ogTags } from "./images.js";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const STATES = { AL: "Alabama", AR: "Arkansas", AZ: "Arizona", CA: "California", CO: "Colorado", FL: "Florida", GA: "Georgia", IA: "Iowa", ID: "Idaho", IL: "Illinois", IN: "Indiana", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", MN: "Minnesota", MO: "Missouri", MS: "Mississippi", MT: "Montana", NC: "North Carolina", ND: "North Dakota", NE: "Nebraska", NM: "New Mexico", NV: "Nevada", NY: "New York", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VA: "Virginia", WA: "Washington", WI: "Wisconsin", WV: "West Virginia", WY: "Wyoming" };
const D = (iso) => new Date(iso + "T12:00:00Z");
const fmtD = (iso) => `${MON[D(iso).getUTCMonth()]} ${D(iso).getUTCDate()}`;
const fmtDY = (iso) => `${fmtD(iso)}, ${D(iso).getUTCFullYear()}`;
const dow = (iso) => DAY[D(iso).getUTCDay()];
const addDays = (iso, n) => new Date(D(iso).getTime() + n * 864e5).toISOString().slice(0, 10);
const weekKey = (iso) => addDays(iso, -((D(iso).getUTCDay() + 6) % 7));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const chgTd = (v) => (v == null || !isFinite(v) ? '<td class="r chg">–</td>' : v > 0.004 ? `<td class="r chg up">▲ ${v.toFixed(2)}</td>` : v < -0.004 ? `<td class="r chg down">▼ ${Math.abs(v).toFixed(2)}</td>` : '<td class="r chg">steady</td>');
const moved = (v, unit) => (v == null || Math.abs(v) < 0.5 ? "about steady with" : `$${n0(Math.abs(v))}${unit} ${v > 0 ? "higher than" : "lower than"}`);
const firstSentences = (t, max) => { const s = String(t || "").replace(/\s+/g, " ").trim(); if (s.length <= max) return s; const cut = s.slice(0, max); const i = cut.lastIndexOf(". "); return i > 80 ? cut.slice(0, i + 1) : cut.replace(/\s\S*$/, "") + "…"; };

const KEYS = [["s56", "Steers 500–600 lb", 550], ["s78", "Steers 700–800 lb", 750], ["h56", "Heifers 500–600 lb", 550], ["h78", "Heifers 700–800 lb", 750], ["cl", "Cull cows, lean", 1250], ["bu", "Slaughter bulls", 1900]];

// National head-weighted averages by week, from each state's stored series.
function national(states) {
  const wk = new Map();
  for (const o of states) for (const x of o.m.series || []) {
    const k = weekKey(x.d);
    const e = wk.get(k) || {};
    for (const [key] of KEYS) { const v = x[key]; if (!v || !v[1]) continue; const a = e[key] || { s: 0, n: 0 }; a.s += v[0] * v[1]; a.n += v[1]; e[key] = a; }
    wk.set(k, e);
  }
  const weeks = [...wk.keys()].sort().filter((k) => wk.get(k).s78 || wk.get(k).s56);
  const val = (k, key) => { const a = wk.get(k)?.[key]; return a && a.n ? a.s / a.n : null; };
  return { weeks, val };
}

export async function renderHome(env, strip) {
  const { results } = await env.DB.prepare("SELECT path, meta FROM pages WHERE meta IS NOT NULL AND kind IN ('barn','state_cattle','state_hay','hay_auction')").all();
  const all = results.map((o) => ({ path: o.path, m: JSON.parse(o.meta) })).filter((o) => o.m && o.m.kind);
  const barns = all.filter((o) => o.m.kind === "barn").sort((a, b) => (a.m.last < b.m.last ? 1 : a.m.last > b.m.last ? -1 : (b.m.head || 0) - (a.m.head || 0)));
  const states = all.filter((o) => o.m.kind === "state_cattle");
  const hays = all.filter((o) => o.m.kind === "state_hay" || o.m.kind === "hay_auction");
  if (!barns.length || !states.length) return null;
  const nat = national(states);
  const W = nat.weeks.slice(-12);
  const last = W.at(-1), prevW = W.at(-2), w4 = W.at(-5), w12 = W[0];
  const v = (k, key) => (k ? nat.val(k, key) : null);
  const newestState = states.map((o) => o.m.last).sort().at(-1);
  const out = {};

  out.STRIP = strip.html || "";
  out.STRIPNOTE = esc(strip.note || "");
  out.KICK = `Week of ${fmtDY(newestState)} · from USDA AMS reports`;

  // Board: the biggest sales of the last week or so, since averages from a
  // few head jump around. Older sales only fill in when there are too few.
  const newestSale = barns[0].m.last;
  const byHead = barns.filter((o) => (o.m.board || []).length >= 3).sort((a, b) => (b.m.head || 0) - (a.m.head || 0));
  const isRecent = (o) => o.m.last >= addDays(newestSale, -8);
  const boardBarns = [...byHead.filter(isRecent), ...byHead.filter((o) => !isRecent(o))].slice(0, 6);
  const brd = (o) => {
    const rows = o.m.board.map(([label, hc, lo, hi, avg, ch]) => {
      const pos = hi > lo ? Math.max(0, Math.min(100, ((avg - lo) / (hi - lo)) * 100)) : 50;
      return `<tr><th scope="row">${esc(label)}<span>${n0(hc)} head</span></th><td class="rng"><span class="rb" aria-hidden="true"><i style="left:${pos.toFixed(0)}%"></i></span><span class="rt">${n0(lo)}–${n0(hi)}</span></td><td class="r big">${n2(avg)}</td>${chgTd(ch)}</tr>`;
    });
    return { t: `${dow(o.m.last)} sale, ${o.m.name}`, m: `${fmtD(o.m.last)} · ${o.m.head ? n0(o.m.head) + " head · " : ""}${o.m.town}, ${o.m.state}`, rows, href: o.path };
  };
  const B = {};
  boardBarns.forEach((o, i) => (B["b" + i] = brd(o)));
  const b0 = B.b0 || { t: "", m: "", rows: [] };
  out.BOARD_H = esc(b0.t);
  out.BOARD_M = esc(b0.m);
  out.BOARD_OPTS = boardBarns.map((o, i) => `<option value="b${i}">${esc(o.m.name)} · ${dow(o.m.last).slice(0, 3)}</option>`).join("");
  out.BOARD_ROWS = b0.rows.join("");
  out.BOARD_NOTE = "USDA AMS sale report · $/cwt, head-weighted · week change vs the barn's last sale";
  out.TAGN = String(boardBarns[0]?.m.head || 0).slice(-4).padStart(4, "0");
  out.BJSON = JSON.stringify(B).replace(/</g, "\\u003c");

  // The week in three lines.
  const lines = [];
  const s78 = v(last, "s78"), s78p = v(prevW, "s78");
  if (s78 != null) lines.push(`Feeder steers 700–800 lb averaged <b>$${n0(s78)}/cwt</b> across the ${states.length} state summaries we track, ${moved(s78p != null ? s78 - s78p : null, "")} the week before.`);
  const cl = v(last, "cl"), clp = v(prevW, "cl");
  if (cl != null) lines.push(`Lean cull cows averaged <b>$${n0(cl)}/cwt</b>, ${moved(clp != null ? cl - clp : null, "")} the week before.`);
  const alf = hays.filter((o) => o.m.alfalfa != null);
  if (alf.length) {
    const a = alf.reduce((s, o) => s + o.m.alfalfa, 0) / alf.length;
    const both = alf.filter((o) => o.m.prevAlf != null);
    const d = both.length ? both.reduce((s, o) => s + (o.m.alfalfa - o.m.prevAlf), 0) / both.length : null;
    lines.push(`Alfalfa averaged <b>$${n0(a)}/ton</b> across the latest ${alf.length} hay reports, ${moved(d, " a ton")} the report before.`);
  }
  out.LINES = lines.map((l) => `<li><span>${l}</span></li>`).join("");

  // Head sold by sale day, latest sale at each barn.
  const days = [1, 2, 3, 4, 5, 6].map((d) => ({ d, h: 0, n: 0 }));
  for (const o of barns) { const d = D(o.m.last).getUTCDay(); const x = days.find((y) => y.d === d); if (x && o.m.head) { x.h += o.m.head; x.n++; } }
  const maxH = Math.max(...days.map((x) => x.h), 1);
  const topD = days.reduce((a, b) => (b.h > a.h ? b : a));
  const totH = days.reduce((s, x) => s + x.h, 0);
  const k = (h) => (h >= 1000 ? (h / 1000).toFixed(1) + "k" : String(h));
  out.DAYS = `<p class="note" style="margin-top:4px">${barns.length} barns we track · ${n0(totH)} head at their latest sale</p>
    <div class="dgrid" aria-hidden="true">${days.map((x) => `<div${x === topD ? ' class="on"' : ""}><span>${x.h ? k(x.h) : "–"}</span><i style="height:${Math.max(2, Math.round((x.h / maxH) * 100))}%"></i></div>`).join("")}</div>
    <div class="dlab" aria-hidden="true">${days.map((x) => `<span${x === topD ? ' class="on"' : ""}>${DAY[x.d].slice(0, 3)}</span>`).join("")}</div>
    <figcaption class="note" style="margin-top:12px">Most barns sell on the same day every week. ${DAY[topD.d]} is the big one among the barns we track.</figcaption>`;

  // Chart: steers 700–800 lb, national, last weeks.
  const pts = W.map((w) => ({ w, v: v(w, "s78") })).filter((x) => x.v != null);
  const C = pts.map((x) => +x.v.toFixed(2));
  const labels = pts.map((x) => fmtD(x.w));
  const mn = Math.min(...C), mx = Math.max(...C);
  const LO = Math.floor((mn - 5) / 25) * 25, HI = Math.max(LO + 50, Math.ceil((mx + 5) / 25) * 25);
  const N = Math.max(C.length - 1, 1);
  const xy = C.map((c, i) => [((i / N) * 600).toFixed(1), (200 - ((c - LO) / (HI - LO)) * 200).toFixed(1)]);
  const ticks = [0, 1, 2, 3, 4].map((i) => Math.round(HI - ((HI - LO) * i) / 4));
  const lastC = C.at(-1), firstC = C[0];
  const xl = [0, Math.round(N / 3), Math.round((2 * N) / 3), N].filter((x, i, a) => a.indexOf(x) === i);
  out.CHART = `<h3>Feeder steers 700–800 lb, last ${C.length} weeks</h3>
    <div class="legend"><span><i></i>All tracked states, $/cwt</span></div>
    <p class="read" id="read" aria-live="polite">${labels.at(-1) || ""}: <b>$${n2(lastC || 0)}</b>/cwt, ${lastC >= firstC ? "up" : "down"} $${n0(Math.abs((lastC || 0) - (firstC || 0)))} since ${labels[0] || ""}</p>
    <div class="plot">
     <div class="yax" aria-hidden="true">${ticks.map((t) => `<span>${t}</span>`).join("")}</div>
     <div class="pbox" id="pbox"><span class="vline" id="vl"></span><span class="dotx" id="dot" style="left:100%;top:${xy.at(-1)?.[1] || 0}px"></span>
     <svg viewBox="0 0 600 200" preserveAspectRatio="none" role="img" aria-labelledby="ct cd" id="plot">
      <title id="ct">Feeder steer price trend</title>
      <desc id="cd">Head-weighted average price for 700 to 800 pound medium and large 1 feeder steers across the USDA weekly state auction summaries we track, from $${n0(firstC || 0)} to $${n0(lastC || 0)} per hundredweight over ${C.length} weeks.</desc>
      <g class="g" stroke-width="1"><line x1="0" y1="50" x2="600" y2="50" vector-effect="non-scaling-stroke"/><line x1="0" y1="100" x2="600" y2="100" vector-effect="non-scaling-stroke"/><line x1="0" y1="150" x2="600" y2="150" vector-effect="non-scaling-stroke"/></g>
      <path class="area" d="M${xy.map((p) => p.join(",")).join(" L")} L600,200 L0,200 Z"/>
      <polyline class="cur" points="${xy.map((p) => p.join(",")).join(" ")}" fill="none" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
     </svg></div>
    </div>
    <div class="xax" aria-hidden="true">${xl.map((i) => `<span>${labels[i]}</span>`).join("")}</div>
    <figcaption class="note" style="margin-top:12px">Move across the chart to read each week · medium and large 1 steers, head-weighted across USDA weekly state auction summaries</figcaption>`;
  out.WJSON = JSON.stringify(labels);
  out.CJSON = JSON.stringify(C);
  out.LO = String(LO);
  out.HI = String(HI);

  // Alfalfa bars.
  const alfS = [...alf].sort((a, b) => b.m.alfalfa - a.m.alfalfa).slice(0, 9);
  const amax = Math.max(...alfS.map((o) => o.m.alfalfa), 1);
  // Two auctions can share an owner's name, so those show the town instead.
  const short = (o) => (o.m.kind === "hay_auction" ? o.m.name.replace(/ hay auction.*$/i, "") : o.m.name);
  const barName = (o) => (alfS.filter((x) => short(x) === short(o)).length > 1 && o.m.town ? o.m.town : short(o));
  out.HAYBARS = `<h3 id="hay-h">Alfalfa, $/ton</h3>
    <p class="note" style="margin-top:4px">All grades, latest USDA report per market</p>
    <ul class="bars">${alfS.map((o) => `<li><a href="${o.path}">${esc(barName(o))}</a><span class="bar" aria-hidden="true"><span style="width:${Math.round((o.m.alfalfa / amax) * 92)}%"></span></span><b>${n0(o.m.alfalfa)}</b></li>`).join("")}</ul>`;

  // Why prices moved: reporter comments from the biggest state summaries.
  const withN = states.filter((o) => o.m.narr && o.m.narr.length > 60).sort((a, b) => (b.m.head || 0) - (a.m.head || 0)).slice(0, 3);
  out.NOTES = withN.map((o) => {
    const c = o.m.bench?.chg;
    const tag = c == null ? "<span>STEERS 5–6</span>" : Math.abs(c) < 0.5 ? "<span>STEADY</span>" : `<span class="${c > 0 ? "up" : "down"}">${c > 0 ? "▲" : "▼"} $${n2(Math.abs(c))}</span>`;
    return `<article class="mnote">
     <p class="kick">${esc(o.m.name.toUpperCase())} ${tag}</p>
     <h3><a href="${o.path}" style="color:inherit">${esc(o.m.name)}: ${o.m.head ? n0(o.m.head) + " head this week" : "weekly summary"}</a></h3>
     <p>${esc(firstSentences(o.m.narr, 420))}</p>
     <p class="note from">USDA AMS reporter's comments, ${esc(o.m.name)} weekly cattle auction summary, ${fmtD(o.m.last)}</p>
    </article>`;
  }).join("\n") + `\n    <p class="by"><span>Quoted from USDA AMS reports</span><span>Updated ${fmtD(newestState)}</span><span>Each state page has the full report</span></p>`;

  // Compare table.
  const cols = [["THIS WK", last], ["LAST WK", prevW], ["4 WKS AGO", w4], [`${W.length - 1} WKS AGO`, w12]].filter((c) => c[1]);
  out.CMP = `<thead><tr><th scope="col">$/CWT</th>${cols.map(([h]) => `<th scope="col" class="r">${h}</th>`).join("")}</tr></thead><tbody>` +
    KEYS.map(([key, label]) => { const vals = cols.map(([, w]) => v(w, key)); if (vals[0] == null) return ""; return `<tr><th scope="row">${label}</th>${vals.map((x, i) => `<td class="r${i ? "" : " now"}">${x != null ? n2(x) : "–"}</td>`).join("")}</tr>`; }).join("") +
    "</tbody></table>";
  out.CMPNOTE = `Head-weighted across ${states.length} USDA state summaries`;

  // Latest barn reports.
  const bt = barns.filter((o) => o.m.bench).slice(0, 8);
  out.BARNS = `<thead><tr><th scope="col">SALE BARN</th><th scope="col">SALE</th><th scope="col" class="r">HEAD</th><th scope="col" class="r">HEADLINE $/CWT</th><th scope="col" class="r">LAST SALE</th></tr></thead><tbody>` +
    bt.map((o) => `<tr><th scope="row"><a href="${o.path}">${esc(o.m.name)}</a><span>${esc(STATES[o.m.state] || o.m.state)} · ${esc(o.m.bench.label)}</span></th><td class="when"><span class="day">${dow(o.m.last).slice(0, 3)}</span> ${fmtD(o.m.last)}</td><td class="r hd">${o.m.head ? n0(o.m.head) : "–"}</td><td class="r big">${n2(o.m.bench.v)}</td>${chgTd(o.m.bench.chg)}</tr>`).join("") + "</tbody>";
  out.BARNSNOTE = "Headline price is feeder steers 500–600 lb where the barn reports them, otherwise the main class, from each barn's latest USDA report.";

  // Coming up: next expected sale per barn in the next 7 days.
  const today = new Date().toISOString().slice(0, 10);
  const running = barns.filter((o) => o.m.last >= addDays(today, -28)); // a barn that stopped reporting has no expected sale
  const nextOf = (o) => { let n = addDays(o.m.last, 7); while (n < today) n = addDays(n, 7); return n; };
  const span = [];
  for (let i = 0; span.length < 6 && i < 8; i++) { const d = addDays(today, i); if (D(d).getUTCDay() !== 0) span.push(d); }
  out.CAL = `<p class="sub">Expected sales in the next few days, worked out from each barn's USDA-reported sale day. Call the barn before you haul, since specials fill up and holiday weeks change.</p>
  <ol class="cal">${span.map((d, i) => {
    const xs = running.filter((o) => nextOf(o) === d);
    return `<li${i === 0 ? ' class="today"' : ""}><h3><b>${D(d).getUTCDate()}</b>${DAY[D(d).getUTCDay()].slice(0, 3).toUpperCase()}</h3><ul>${xs.length ? xs.map((o) => `<li><a href="${o.path}">${esc(o.m.name)}</a><span>${esc(o.m.state)} · expected</span></li>`).join("") : "<li><span>No sale we track</span></li>"}</ul></li>`;
  }).join("\n")}</ol>
  <p class="note" style="margin-top:10px">Dates are expected from past USDA reports, not confirmed by the barn. Holiday weeks often skip a sale.</p>`;

  // Calculator.
  const opts = KEYS.map(([key, label, w]) => [label, v(last, key), w]).filter((x) => x[1] != null);
  out.CALC_OPTS = opts.map(([l, p, w]) => `<option value="${p.toFixed(2)}|${w}">${l} · $${n2(p)}</option>`).join("");
  out.CP = opts[0] ? opts[0][1].toFixed(2) : "0";
  out.CW = opts[0] ? String(opts[0][2]) : "550";

  // Hay grade × bale matrix across all markets.
  const rows = hays.flatMap((o) => (o.m.alfRows || []).map(([q, pkg, p, pu]) => ({ q: String(q || "").split("/")[0].trim(), pkg: String(pkg || ""), p, pu: String(pu || "") }))).filter((r) => /ton/i.test(r.pu) && r.p != null);
  const G = [["Supreme", "over 185"], ["Premium", "170–185"], ["Good", "150–170"], ["Fair", "130–150"], ["Utility", "under 130"]];
  const P = [(p) => /small/i.test(p), (p) => /large\s*square|3x|4x4|mid/i.test(p) && !/round/i.test(p), (p) => /round/i.test(p)];
  const cell = (q, f) => { const xs = rows.filter((r) => r.q === q && f(r.pkg)); return xs.length ? xs.reduce((s, r) => s + r.p, 0) / xs.length : null; };
  const mat = G.map(([q, rfv]) => [q, rfv, P.map((f) => cell(q, f))]);
  const topV = Math.max(...mat.flatMap((r) => r[2]).filter((x) => x != null), 0);
  out.GRADES = `<thead><tr><th scope="col">GRADE · RFV</th><th scope="col" class="r">SMALL SQ</th><th scope="col" class="r">LARGE SQ</th><th scope="col" class="r">LARGE RND</th></tr></thead><tbody>` +
    mat.map(([q, rfv, vs]) => `<tr><th scope="row"><b>${q}</b>${rfv}</th>${vs.map((x) => `<td class="r${x != null && x === topV ? " top" : ""}">${x != null ? n0(x) : "–"}</td>`).join("")}</tr>`).join("") + "</tbody></table>";
  out.GRADESNOTE = `Average of the latest USDA report from ${hays.length} markets · F.O.B.`;

  // Hay market notes.
  const hn = hays.filter((o) => o.m.narr && o.m.narr.length > 30).sort((a, b) => (a.m.last < b.m.last ? 1 : -1)).slice(0, 5);
  out.SNOTES = `<ul class="snotes" aria-label="Hay market notes">${hn.map((o) => `<li><h3><a href="${o.path}" style="color:inherit">${esc(o.m.kind === "hay_auction" ? o.m.name : STATES[o.m.state] || o.m.name)}</a> <small>${fmtD(o.m.last)}</small></h3><p>${esc(firstSentences(o.m.narr, 180))}</p><div class="chips">${o.m.alfalfa != null ? `<span>Alfalfa $${n0(o.m.alfalfa)}/ton</span>` : ""}${o.m.grass != null ? `<span>Grass $${n0(o.m.grass)}/ton</span>` : ""}</div></li>`).join("")}</ul>
  <p class="note" style="margin-top:10px">Market notes quoted from USDA AMS hay reports.</p>`;

  // States we cover.
  const cover = new Map();
  const add = (st, path, w) => { if (!st || !STATES[st]) return; const e = cover.get(st) || { path: null, w: 0 }; if (!e.path || /cattle-prices/.test(path)) e.path = e.path && /cattle-prices/.test(e.path) ? e.path : path; e.w += w || 0; cover.set(st, e); };
  for (const o of states) add(o.m.state, o.path, o.m.head);
  for (const o of hays) add(o.m.state, o.path, 0);
  for (const o of barns) add(o.m.state, o.path, o.m.head);
  const lead = [...cover.entries()].sort((a, b) => b[1].w - a[1].w).slice(0, 6);
  out.STATES = `<ul class="lead-states" aria-label="States with the most cattle sold">${lead.map(([st, e]) => `<li><a href="${e.path}">${STATES[st]} <small>${st}</small></a></li>`).join("")}</ul>
  <ul class="states">${[...cover.entries()].sort((a, b) => STATES[a[0]].localeCompare(STATES[b[0]])).map(([st, e]) => `<li><a href="${e.path}">${STATES[st]}<abbr title="${STATES[st]}">${st}</abbr></a></li>`).join("")}</ul>`;

  // Search box: states first, then barns.
  out.PLACES = [...cover.entries()].sort((a, b) => STATES[a[0]].localeCompare(STATES[b[0]])).map(([st, e]) => [STATES[st], e.path])
    .concat(barns.map((o) => [`${o.m.town}, ${STATES[o.m.state] || o.m.state}: ${o.m.name}`, o.path]), hays.filter((o) => o.m.kind === "hay_auction").map((o) => [`${o.m.name}, ${STATES[o.m.state] || o.m.state}`, o.path]))
    .map(([n, u]) => `<option value="${esc(n)}" data-u="${u}"></option>`).join("");

  out.UPDATED = new Date().toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) + " CT";

  const imgs = imageSet("home", "/", "", "cattle auction and hay prices");
  out.OGIMG = ogTags(imgs[0]);
  out.PHOTOS = imgs.map((im) => figure(im, { cls: "pfig pfig-sm" })).join("");
  out.IMGLD = `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": imagesLd("/", imgs) }).replace(/</g, "\\u003c")}</script>`;
  const html = gate(HOME).replace(/\{\{([A-Z_]+)\}\}/g, (m, key) => (key in out ? out[key] : m));
  return { html, meta: { kind: "home", last: newestState, imgs: imgs.map((i) => i.slug) } };
}
