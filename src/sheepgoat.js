// Goat price and sheep price pages. Both read only the compact sheep and goat
// rows that each sale barn page keeps in its metadata (sgRows below), so they
// add no report parsing and no USDA call.
import { page, crumbsLd, facts, doc, hero, faq, faqLd, tbl, calcBlock, esc, n0, n2 } from "./html.js";
import { imageSet } from "./images.js";
import { kwFor } from "./seo.js";
import { applyPlace } from "./place.js";
import { addRelated } from "./related.js";
import { fmtD, fmtDY } from "./pages.js";

export const SG_HUBS = { "/goat-prices/": "hub_goats", "/sheep-prices/": "hub_sheep" };
const MAX_AGE_DAYS = 21; // older sales are listed by barn but left out of the averages

// ---------- metadata kept by barn pages ----------

// One entry per report: { d: date, r: [[use, class, lot, unit, head, weight, price]] }.
// use: F feeder, S slaughter, R replacement. unit: c per cwt, h per head.
export function sgRows(reports) {
  const out = [];
  for (const { date, rows } of reports) {
    const r = rows
      .filter((x) => /goat|sheep|lamb/i.test(x.com) && x.hc > 0 && x.p != null && x.w > 0)
      .map((x) => [x.com[0].toUpperCase(), (/goat/i.test(x.com) ? "G:" : "L:") + x.cls, x.lot || "", /cwt/i.test(x.pu) ? "c" : "h", x.hc, x.w, x.p]);
    if (r.length) out.push({ d: date, r });
  }
  return out.length ? out : undefined;
}

// ---------- reading it back ----------

const goat = (c) => c.startsWith("G:");
const SETS = {
  kids: (x) => goat(x.cls) && /kid/i.test(x.cls) && x.use !== "R" && !x.pygmy,
  does: (x) => goat(x.cls) && /nann|doe/i.test(x.cls) && x.use === "S" && !x.pygmy,
  bucks: (x) => goat(x.cls) && /buck|bill/i.test(x.cls) && x.use === "S" && !x.pygmy,
  wethers: (x) => goat(x.cls) && /^G:wethers$/i.test(x.cls) && x.use === "S" && !x.pygmy,
  hair: (x) => !goat(x.cls) && /hair (breeds|lambs)/i.test(x.cls) && x.use !== "R" && !/yearling/i.test(x.lot),
  wool: (x) => !goat(x.cls) && /wooled|^L:lambs$/i.test(x.cls) && x.use !== "R" && !/yearling/i.test(x.lot),
  ewes: (x) => !goat(x.cls) && /ewes/i.test(x.cls) && x.use === "S",
  rams: (x) => !goat(x.cls) && /buck|ram/i.test(x.cls) && x.use === "S",
};
const lambs = (x) => SETS.hair(x) || SETS.wool(x);

function sales(all) {
  return all.filter((o) => o.m.kind === "barn" && o.m.sgr).flatMap((o) => o.m.sgr.map((s) => ({
    o, d: s.d,
    rows: s.r.map(([use, cls, lot, unit, hc, w, p]) => ({
      o, d: s.d, use, cls, lot, unit, hc, w, pygmy: /pygm/i.test(lot),
      cwt: unit === "c" ? p : (p / w) * 100, head: unit === "h" ? p : (p * w) / 100,
    })),
  }))).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : a.o.m.name.localeCompare(b.o.m.name)));
}

// Head-weighted averages for a set of rows.
function sum(rows) {
  const hc = rows.reduce((t, x) => t + x.hc, 0);
  if (!hc) return null;
  const av = (k) => rows.reduce((t, x) => t + x[k] * x.hc, 0) / hc;
  return { hc, cwt: av("cwt"), head: av("head"), w: av("w"), lo: Math.min(...rows.map((x) => x.head)), hi: Math.max(...rows.map((x) => x.head)), barns: new Set(rows.map((x) => x.o.path)).size };
}
const usd0 = (v) => "$" + n0(v);
const both = (s) => (s ? [`${usd0(s.head)}<br><small>${n2(s.cwt)}/cwt</small>`, "avg"] : "–");
const dayGap = (a, b) => (Date.parse(b) - Date.parse(a)) / 864e5;
const barnCell = (o, sub) => `<a href="${o.path}">${esc(o.m.name)}</a><span>${sub || `${esc(o.m.town)}, ${esc(o.m.state)}`}</span>`;
const bandName = (lo, hi) => (lo === 0 ? `Under ${hi} lb` : hi === Infinity ? `${lo} lb and up` : `${lo}–${hi - 1} lb`);
const FOOT_UNIT = "Goats sell by the head at some barns and by the hundredweight (cwt) at others. We convert with USDA's average weight for each lot, so both columns cover every barn.";

function bandTable(rows, bands, what) {
  const body = bands.map(([lo, hi]) => {
    const s = sum(rows.filter((x) => x.w >= lo && x.w < hi));
    return s && [bandName(lo, hi), [usd0(s.head), "avg"], n2(s.cwt), "$" + n2(s.cwt / 100), n0(s.hc), String(s.barns)];
  }).filter(Boolean);
  return tbl(["LIVE WEIGHT", "AVG $/HEAD", "$/CWT", "$/LB LIVE", "HEAD SOLD", "BARNS"], body, { foot: `${what}, head-weighted average.` });
}

function classTable(list) {
  const body = list.map(([label, sub, rows]) => {
    const s = sum(rows);
    return s && [`${label}<span>${sub}</span>`, [usd0(s.head), "avg"], `${usd0(s.lo)}–${usd0(s.hi)}`, n2(s.cwt), n0(s.w) + " lb", n0(s.hc)];
  }).filter(Boolean);
  return body.length ? tbl(["CLASS", "AVG $/HEAD", "RANGE OF LOTS", "$/CWT", "AVG WEIGHT", "HEAD"], body, { foot: "Range of lots runs from the cheapest to the dearest line in the USDA reports, each line an average for its weight and grade." }) : "";
}

// Breeding stock lines, one per class and barn.
function breedingTable(sls, isGoat) {
  const body = [];
  for (const s of sls) {
    const by = new Map();
    for (const x of s.rows) if (x.use === "R" && goat(x.cls) === isGoat) { if (!by.has(x.cls)) by.set(x.cls, []); by.get(x.cls).push(x); }
    for (const [cls, rs] of by) { const t = sum(rs); body.push([`${esc(cls[2] + cls.slice(3).toLowerCase())}<span>${esc(s.o.m.name)}, ${fmtD(s.d)}</span>`, [usd0(t.head), "avg"], t.lo === t.hi ? usd0(t.lo) : `${usd0(t.lo)}–${usd0(t.hi)}`, n0(t.w) + " lb", n0(t.hc)]); }
  }
  return body.length ? tbl(["BREEDING STOCK", "AVG $/HEAD", "RANGE", "AVG WEIGHT", "HEAD"], body, { foot: "Replacement lines: animals sold to go back to a farm. Lines sold per cwt are shown at their value per head." }) : "";
}

const HOW = {
  goats: `<div class="prose"><p><b>Kids</b> are goats under about 9 months old and make up most of the meat trade. <b>Nannies</b> are does, <b>billies</b> are bucks, and <b>wethers</b> are castrated males. USDA's <b>Selection 1, 2 and 3</b> score muscle, thickest first, and a better score can add a lot to the price at the same weight.</p>
<p>USDA does not report prices by breed, apart from marking <b>pygmies</b>. Boer, Kiko and Spanish crosses all sell inside the kid, doe and buck lines. Our guide to <a href="/learn/sheep-goat-prices/how-much-does-a-goat-cost/">how much a goat costs</a> covers Boer, pygmy and Nigerian Dwarf prices from breeders.</p>
<p>Prices here are what the buyer paid in the ring. The seller still pays commission and yardage, and the buyer pays for the haul home.</p></div>`,
  sheep: `<div class="prose"><p>USDA splits market lambs into <b>wooled and shorn</b> lambs (Suffolk, Hampshire, Dorset and similar) and <b>hair breeds</b> (Dorper, Katahdin, Barbados). <b>Ewes</b> and <b>bucks</b> (rams) are older sheep sold for meat unless the line says replacement.</p>
<p><b>Per cwt</b> means per 100 lb of live weight. A 90 lb lamb at $330 per cwt brings $297. Light lambs cost more per pound and less per head, because buyers for holiday and ethnic markets want small carcasses.</p>
<p>These are live prices. A lamb gives roughly half its live weight as a carcass, and less than that as cuts, so meat costs far more per pound. See <a href="/learn/sheep-goat-prices/lamb-price-per-pound/">lamb price per pound by cut</a>.</p></div>`,
};

export function renderSgHub(path, kind, all, strip) {
  const S = sales(all);
  if (!S.length) return null;
  const isG = kind === "hub_goats";
  const mine = (x) => goat(x.cls) === isG;
  const list = S.filter((s) => s.rows.some(mine));
  if (!list.length) return null;
  const newest = list[0].d;
  const cur = list.filter((s) => dayGap(s.d, newest) <= MAX_AGE_DAYS);
  const rows = cur.flatMap((s) => s.rows.filter(mine));
  const pick = (k) => rows.filter(SETS[k]);
  const oldest = cur.at(-1).d;
  const span = `${n0(rows.reduce((t, x) => t + x.hc, 0))} head at ${new Set(cur.map((s) => s.o.path)).size} sale barns, ${fmtD(oldest)} to ${fmtDY(newest)}`;
  const kw = kwFor(path, isG ? "goat prices" : "sheep prices");
  const qs = [];
  let title, desc, kick, h1, lede, factsHtml, blocks, crumb;
  const src = `<div class="prose"><p>Every figure comes from the sheep and goat auction reports of <a href="https://mymarketnews.ams.usda.gov/" target="_blank" rel="noopener">USDA AMS Market News</a> for the barns listed above. Averages are weighted by head count and use sales from the last ${MAX_AGE_DAYS} days of reports. We do not fill gaps: a class with no sales is left out.</p></div>`;
  const barnFoot = isG ? FOOT_UNIT : "Value per head on top, price per cwt below. Older sales stay on the list but not in the averages above.";

  if (isG) {
    const kids = pick("kids"), pyg = rows.filter((x) => x.pygmy);
    const k = sum(kids), doe = sum(pick("does")), buck = sum(pick("bucks")), p = sum(pyg), mid = sum(kids.filter((x) => x.w >= 60 && x.w < 80));
    crumb = "Goat prices"; h1 = "Goat prices";
    title = "Goat Prices This Week: Kids, Does & Pygmies | BarnTicker";
    desc = "Goat prices this week from USDA auction reports: what kids, does, bucks and pygmy goats sold for per head and per pound, by weight and by sale barn.";
    kick = "GOATS · AUCTION PRICES · USDA";
    lede = "Goat prices from the latest USDA-reported sales: the price of a goat per head and per pound, by weight, class and sale barn.";
    factsHtml = facts([k && ["KIDS, AVERAGE", usd0(k.head), `${n2(k.cwt)}/cwt at ${n0(k.w)} lb`, true], doe && ["DOES", usd0(doe.head), `average ${n0(doe.w)} lb`, false], buck && ["BUCKS", usd0(buck.head), `average ${n0(buck.w)} lb`, false], p && ["PYGMY GOATS", usd0(p.head), `average ${n0(p.w)} lb`, false]]);
    if (k) qs.push(["What is the price of a goat right now?", `Meat goat kids averaged ${usd0(k.head)} a head at ${n0(k.w)} lb in USDA reports through ${fmtDY(newest)}.${doe ? ` Does averaged ${usd0(doe.head)}` : ""}${doe && buck ? ` and bucks ${usd0(buck.head)}` : ""}${doe ? "." : ""} These are auction prices for commercial goats, not registered or pet animals.`]);
    if (mid) qs.push(["What is the goat price per pound?", `Kids of 60 to 79 lb averaged $${n2(mid.cwt / 100)} a pound live, or ${usd0(mid.head)} a head. Goat meat costs more per pound than the live animal because only about half the live weight becomes carcass.`]);
    if (p) qs.push(["How much do pygmy goats sell for at auction?", `Lots that USDA marked as pygmies averaged ${usd0(p.head)} a head at ${n0(p.w)} lb, with lots from ${usd0(p.lo)} to ${usd0(p.hi)}. Pet and registered pygmies bought from a breeder usually cost more.`]);
    qs.push(["Are Boer goats reported separately?", "No. USDA groups meat goats by class, weight and muscle score, so Boer crosses are inside the kid, doe and buck prices. Registered Boer goats sell at breeders' sales, at higher prices."]);
    const py = (l, re) => [l, "marked pygmies by USDA", pyg.filter((x) => re.test(x.cls))];
    blocks = [
      ["weight", "Goat prices by weight", bandTable(kids, [[0, 40], [40, 60], [60, 80], [80, 100], [100, Infinity]], "Meat goat kids, all muscle scores"), `This table is kids only. All goats, does and bucks included: ${span}.`],
      ["class", "Prices for does, bucks and wethers", classTable([["Does", "nannies, sold for meat", pick("does")], ["Bucks", "billies, sold for meat", pick("bucks")], ["Wethers", "castrated males", pick("wethers")]]), "Older goats weigh more and bring less per pound than kids."],
      ["barns", "Goat prices by sale barn", tbl(["SALE BARN", "SALE", "KIDS", "DOES", "BUCKS"], list.map((s) => [barnCell(s.o), fmtD(s.d), both(sum(s.rows.filter(SETS.kids))), both(sum(s.rows.filter(SETS.does))), both(sum(s.rows.filter(SETS.bucks)))]), { foot: barnFoot }), "Newest sale first. Select a barn for every weight and grade."],
      ["pygmy", "Pygmy goat prices", classTable([py("Kids", /kid/i), py("Does", /nann|doe/i), py("Bucks", /buck|bill/i), py("Wethers", /^G:wethers$/i)]), "USDA reporters mark small goats as pygmies, so they can be priced apart from meat goats."],
      ["breeding", "Breeding goat prices", breedingTable(list, true), "Replacement does and bucks, where a barn reports them."],
      ["value", "What your goats would bring", calcBlock([["Kids", k], ["Does", doe], ["Bucks", buck], ["Pygmy goats", p]].filter((x) => x[1]).map(([l, s]) => [`${l}, ${n0(s.w)} lb`, s.cwt.toFixed(2), Math.round(s.w)]), 20, true), "Starts from the averages above. Put in your own weight and price."],
      ["read", "How goats are priced", HOW.goats],
      ["more", "More prices", '<ul class="rel"><li><a href="/sheep-prices/">Sheep and lamb prices</a><small>Same barns, same sales</small></li><li><a href="/sheep-goat-prices/">Sheep and goat prices by sale barn</a><small>Seasons, holidays and herd size</small></li></ul>'],
      ["faq", "Questions", faq(qs)],
      ["sources", "Sources and method", src],
    ];
  } else {
    const all2 = rows.filter(lambs), L = sum(all2), H = sum(pick("hair")), W = sum(pick("wool")), E = sum(pick("ewes")), R = sum(pick("rams"));
    const mk = sum(all2.filter((x) => x.w >= 100 && x.w < 140));
    const bands = [[0, 40], [40, 60], [60, 80], [80, 100], [100, 120], [120, Infinity]];
    crumb = "Sheep prices"; h1 = "Sheep prices";
    title = "Sheep Prices & Lamb Prices This Week per Head | BarnTicker";
    desc = "Sheep prices and lamb prices this week from USDA auction reports: hair and wool lambs by weight, ewes and rams, per head and per pound, by sale barn.";
    kick = "SHEEP & LAMBS · AUCTION PRICES · USDA";
    lede = "Sheep prices from the latest USDA-reported sales: lamb prices by weight for hair and wool breeds, plus ewes and rams, per head and per pound.";
    factsHtml = facts([L && ["LAMBS, AVERAGE", usd0(L.head), `${n2(L.cwt)}/cwt at ${n0(L.w)} lb`, true], H && ["HAIR LAMBS", "$" + n2(H.cwt), "per cwt", false], W && ["WOOL LAMBS", "$" + n2(W.cwt), "per cwt", false], E && ["EWES", usd0(E.head), `average ${n0(E.w)} lb`, false]]);
    if (L) qs.push(["What is the price of a sheep right now?", `Market lambs averaged ${usd0(L.head)} a head at ${n0(L.w)} lb in USDA reports through ${fmtDY(newest)}.${E ? ` Ewes sold for meat averaged ${usd0(E.head)} at ${n0(E.w)} lb` : ""}${E && R ? `, and rams ${usd0(R.head)}` : ""}${E ? "." : ""}`]);
    if (mk) qs.push(["What do market lambs bring at finished weight?", `Lambs of 100 to 139 lb averaged $${n2(mk.cwt)} per cwt, or ${usd0(mk.head)} a head at ${n0(mk.w)} lb. Lighter lambs bring more per pound but fewer dollars per head.`]);
    if (H && W) qs.push(["Do Dorper and Katahdin sheep sell for less?", `Hair breeds, which include Dorper and Katahdin, averaged $${n2(H.cwt)} per cwt against $${n2(W.cwt)} for wooled and shorn lambs. The hair lambs averaged ${n0(H.w)} lb and the wool lambs ${n0(W.w)} lb, so compare the same weight row in the table before you call one cheaper.`]);
    qs.push(["Is this the lamb price per pound at the store?", "No. These are live auction prices. A store price covers slaughter, cutting, freight and the parts of the animal that are not sold as meat."]);
    const pair = bands.map(([lo, hi]) => { const f = (k) => sum(pick(k).filter((x) => x.w >= lo && x.w < hi)); const a = f("hair"), b = f("wool"), t = sum(all2.filter((x) => x.w >= lo && x.w < hi)); return t && [bandName(lo, hi), [usd0(t.head), "avg"], "$" + n2(t.cwt / 100), a ? n2(a.cwt) : "–", b ? n2(b.cwt) : "–", n0(t.hc)]; }).filter(Boolean);
    blocks = [
      ["weight", "Lamb prices by weight", tbl(["LIVE WEIGHT", "AVG $/HEAD", "$/LB LIVE", "HAIR $/CWT", "WOOL $/CWT", "HEAD SOLD"], pair, { foot: "Slaughter and feeder lambs, all grades, head-weighted average. Yearlings are left out." }), `This table is lambs only. All sheep, ewes and rams included: ${span}.`],
      ["class", "Ewe and ram prices", classTable([["Wool ewes", "sold for meat", pick("ewes").filter((x) => !/hair/i.test(x.cls))], ["Hair ewes", "sold for meat", pick("ewes").filter((x) => /hair/i.test(x.cls))], ["Rams", "hair and wool, sold for meat", pick("rams")]]), "Older sheep weigh more and bring far less per pound than lambs."],
      ["barns", "Sheep prices by sale barn", tbl(["SALE BARN", "SALE", "HAIR LAMBS", "WOOL LAMBS", "EWES"], list.map((s) => [barnCell(s.o), fmtD(s.d), both(sum(s.rows.filter(SETS.hair))), both(sum(s.rows.filter(SETS.wool))), both(sum(s.rows.filter(SETS.ewes)))]), { foot: barnFoot }), "Newest sale first. Select a barn for every weight and grade."],
      ["breeding", "Breeding sheep prices", breedingTable(list, false), "Replacement ewes and rams, where a barn reports them."],
      ["value", "What your sheep would bring", calcBlock([["Hair lambs", H], ["Wool lambs", W], ["Ewes", E], ["Rams", R]].filter((x) => x[1]).map(([l, s]) => [`${l}, ${n0(s.w)} lb`, s.cwt.toFixed(2), Math.round(s.w)]), 20, true), "Starts from the averages above. Put in your own weight and price."],
      ["read", "How sheep are priced", HOW.sheep],
      ["more", "More prices", '<ul class="rel"><li><a href="/goat-prices/">Goat prices</a><small>Kids, does, bucks and pygmies</small></li><li><a href="/sheep-goat-prices/">Sheep and goat prices by sale barn</a><small>Seasons, holidays and herd size</small></li></ul>'],
      ["faq", "Questions", faq(qs)],
      ["sources", "Sources and method", src],
    ];
  }
  const cr = [["Home", "/"], ["Sheep and goat prices", "/sheep-goat-prices/"], [crumb, path]];
  const heroHtml = hero({ cr, kick, h1, em: "this week", lede, upd: `<span>Updated <b>${fmtDY(newest)}</b></span><span>From USDA AMS</span>`, factsHtml });
  const imgs = imageSet(kind, path, "", kw);
  applyPlace(path, blocks, qs);
  addRelated(blocks, { path, kind, paths: new Set(), sheep: true });
  const html = page({ title, desc, path, ld: [crumbsLd(cr), faqLd(qs)], body: heroHtml + "\n" + doc(blocks), strip, imgs, modified: newest });
  return { html, meta: { kind, last: newest, imgs: imgs.map((i) => i.slug) } };
}
