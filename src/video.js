// Superior Livestock video auction page, from the USDA AMS report 2713. The
// report lists lots by region and delivery month, not by barn, so it has its
// own renderer. Source kind "video", one page.
import { crumbsLd, facts, hero, lineChart, cols, faq, tbl, tabs, chg, esc, n0, n2 } from "./html.js";
import { kwFor, viewReport } from "./seo.js";
import { D, DY, MON, plural, list, fit, med, link, out, sum, prose, relList, shell } from "./weather.js";
import { expand } from "./pages.js";

const REGION = (r) => (/great lakes|northeast/i.test(r) ? "Northeast and Great Lakes" : r || "Not given");
const num = (v) => { const x = parseFloat(String(v ?? "").replace(/,/g, "")); return Number.isFinite(x) ? x : null; };
const avg = (rows, k = "p") => { const z = rows.filter((r) => r[k] != null && r.hc); return z.length ? sum(z.map((r) => r[k] * r.hc)) / sum(z.map((r) => r.hc)) : null; };
const heads = (rows) => sum(rows.map((r) => r.hc));
const usd = (v, d = 2) => (v == null ? "–" : d ? n2(v) : n0(v));
const none = (v) => (v && !/^(none|n\/a)$/i.test(v) ? v : "");

// Rows with typing slips ($1 a head, a 6,003 lb heifer) would bend the averages.
export function cleanLots(body) {
  const all = expand(body).filter((x) => x.commodity).map((x) => ({
    feeder: /feeder/i.test(x.commodity), cls: x.class || "", now: /^y/i.test(x.current || "") || /^current$/i.test(x.delivery_month || ""), region: REGION(x.region_name), st: x.state_code || "", mon: x.delivery_month || "",
    hc: num(x.head_count) || 0, w: num(x.wtd_avg_wt), wlo: num(x.weight_min), whi: num(x.weight_max), p: num(x.wtd_Avg_Price), plo: num(x.price_min), phi: num(x.price_max), grade: x.muscle_Grade || "", lot: none(x.lot_desc), age: x.age || "", preg: x.pregnancy || "", unit: x.price_unit || "",
  })).filter((r) => r.p != null && r.hc > 0);
  const ok = all.filter((r) => {
    if (r.feeder && !(r.w >= 200 && r.w <= 1300)) return false;
    const like = all.filter((z) => z.feeder === r.feeder && (r.feeder ? z.w != null && Math.abs(z.w - r.w) <= 125 : z.unit === r.unit)).map((z) => z.p), m = med(like);
    return r.p >= m * 0.55 && r.p <= m * 1.9 && r.plo >= m * 0.4;
  });
  return { rows: ok, dropped: all.length - ok.length };
}

const BANDS = [[300, 400], [400, 500], [500, 600], [600, 700], [700, 800], [800, 900], [900, 1000]];
const inB = (a, b) => (r) => r.w >= a && r.w < b;
const monthOrder = (m, start) => { const i = MON.indexOf(m.slice(0, 3)); return i < 0 ? -1 : ((i - start + 12) % 12) + (m.includes("-") ? 0.5 : 0); };

export async function renderVideo(env, path, sources, strip) {
  const { results } = await env.DB.prepare("SELECT report_date d, section, body FROM reports WHERE slug_id = ? ORDER BY report_date").bind(sources[0].slug_id).all();
  const by = new Map();
  for (const r of results) { if (!by.has(r.d)) by.set(r.d, { d: r.d }); const o = by.get(r.d); if (/detail/i.test(r.section)) o.lots = cleanLots(r.body); else if (/header/i.test(r.section)) o.head = expand(r.body)[0] || {}; else if (/receipt/i.test(r.section)) o.rec = expand(r.body); }
  const sales = [...by.values()].filter((x) => x.lots && x.lots.rows.length);
  if (!sales.length) return null;
  const S = sales.at(-1), prev = sales.at(-2), d = S.d, R = S.lots.rows, F = R.filter((r) => r.feeder), kw = kwFor(path, "superior livestock auction");
  const of = (cls, rows = F) => rows.filter((r) => r.cls === cls);
  const offered = (x) => (x && x.rec ? sum(x.rec.map((r) => num(r.offered) || 0)) : null), po = (() => { const r = (S.rec || []).find((z) => /feeder/i.test(z.commodity)); return r ? num(r.pO_Pct) : null; })();
  const off = offered(S), hd = heads(R);
  const st78 = avg(of("Steers").filter(inB(700, 800))), hf78 = avg(of("Heifers").filter(inB(700, 800))), st56 = avg(of("Steers").filter(inB(500, 600)));
  const p78 = prev ? avg(of("Steers", prev.lots.rows).filter(inB(700, 800))) : null;
  const regs = [...new Set(F.map((r) => r.region))].map((n) => { const z = F.filter((r) => r.region === n); return { n, st: z[0].st, hc: heads(z), s57: avg(of("Steers", z).filter(inB(500, 700))), s79: avg(of("Steers", z).filter(inB(700, 900))), h57: avg(of("Heifers", z).filter(inB(500, 700))), h79: avg(of("Heifers", z).filter(inB(700, 900))) }; }).sort((a, b) => b.hc - a.hc);
  const cur = F.filter((r) => r.now), fwd = F.filter((r) => !r.now), start = +d.slice(5, 7) - 1;
  const months = [...new Set(fwd.map((r) => r.mon))].sort((a, b) => monthOrder(a, start) - monthOrder(b, start));
  const bandTable = (cls) => tbl(["WEIGHT", "HEAD", "SHIPS NOW", "SHIPS LATER", "RANGE, $/CWT", "≈ $/HEAD"], BANDS.map(([a, b]) => [a, b, of(cls).filter(inB(a, b))]).filter((x) => x[2].length).map(([a, b, z]) => { const p = avg(z), w = avg(z, "w"); return [`${a}–${b} lb`, n0(heads(z)), usd(avg(z.filter((r) => r.now))), usd(avg(z.filter((r) => !r.now))), (() => { const a0 = usd(Math.min(...z.map((r) => r.plo))), b0 = usd(Math.max(...z.map((r) => r.phi))); return a0 === b0 ? a0 : `${a0}–${b0}`; })(), `$${n0((p * w) / 100)}`]; }), { foot: "Averages in $/cwt, weighted by head, all regions together. Ships now means delivery within 14 days of the sale." });
  const lots = (rows, perHead) => tbl(["LOT", perHead ? "$/HEAD" : "$/CWT", "SHIPS", "HEAD", "AVG WT"], [...rows].sort((a, b) => a.cls.localeCompare(b.cls) || a.w - b.w).map((r) => [`${esc(r.cls)}<span>${esc([r.region, r.grade && `grade ${r.grade}`, r.age, r.preg && !/open/i.test(r.preg) ? r.preg : "", r.lot].filter(Boolean).join(" · "))}</span>`, r.plo === r.phi ? usd(r.p, perHead ? 0 : 2) : `${usd(r.plo, perHead ? 0 : 2)}–${usd(r.phi, perHead ? 0 : 2)}`, r.now ? "Now" : esc(r.mon), n0(r.hc), n0(r.w)]));
  const beefDairy = F.filter((r) => /dairy/i.test(r.cls)), rep = R.filter((r) => !r.feeder);
  const panels = [["vs", "Steers", lots(of("Steers"))], ["vh", "Heifers", lots(of("Heifers"))], ...(beefDairy.length ? [["vb", "Beef on dairy", lots(beefDairy)]] : []), ...(rep.length ? [["vr", "Bred and pairs", lots(rep, true)]] : [])].filter((x) => x[2]);
  const T = sales.map((x) => ({ d: x.d, s: avg(of("Steers", x.lots.rows).filter(inB(700, 800))), h: avg(of("Heifers", x.lots.rows).filter(inB(700, 800))), o: offered(x) })), TT = T.filter((x) => x.s != null && x.h != null);
  const txt = (S.head && S.head.report_narrative) || "", first = txt.replace(/\s+/g, " ").split(/(?<=\.)\s/).filter((s) => /compared|demand|interest/i.test(s)).slice(0, 3).join(" ").replace(/:\s+/, ": ");
  const gap = p78 != null && st78 != null ? st78 - p78 : null;
  const priceS = st78 != null ? `Feeder steers at 700 to 800 lb averaged $${n2(st78)} per cwt` : `USDA listed ${n0(hd)} head by lot`;
  const last = months.length ? months.at(-1).split("-").at(-1) : null;
  const fall = S.lots.dropped;
  const gaps = sales.slice(1).map((x, i) => Math.round((Date.parse(x.d) - Date.parse(sales[i].d)) / 6048e5)).filter((g) => g > 0), g0 = Math.min(...gaps), g1 = Math.max(...gaps);
  const days = [...new Set(sales.map((x) => new Date(x.d + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })))];
  const every = gaps.length > 1 ? `The last ${sales.length} sales USDA covered were ${g0 === g1 ? plural(g0, "week") : `${g0} to ${g1} weeks`} apart${days.length === 1 ? `, all on a ${days[0]}` : ""}. ` : "";
  const qs = [
    ["When is the next Superior Livestock Auction?", `${every}The newest sale here is ${DY(d)}. The company posts its own dates and catalogs on ${out("https://superiorlivestock.com/", "superiorlivestock.com")}, so check there before you plan around a sale.`],
    ["What did cattle bring at the last Superior sale?", `${priceS} on ${DY(d)}.${hf78 != null ? ` Heifers of the same weight averaged $${n2(hf78)}.` : ""}${st56 != null ? ` Steers at 500 to 600 lb averaged $${n2(st56)}.` : ""} All prices are at the ranch, before freight.`],
    ["Is Superior Livestock Auction in Brush, Colorado?", `One of its offices is, at 114 Clayton St. in Brush, the home town of co-founder Jim Odle. The others are in Hudson Oaks, Texas, Oklahoma City and Eagle, Idaho. Cattle are not hauled to any of them. They sell by video and stay on the ranch until delivery.`],
    ["Who pays for trucking?", `The buyer. Superior says buyers pay all freight, and USDA lists the prices as F.O.B., which means at the seller's loading point.`],
  ];
  const blocks = [
    ["prices", "Superior Livestock Auction prices by weight", prose(`<p>${priceS} at the Superior Livestock Auction on ${DY(d)}.${gap != null ? ` That is ${Math.abs(gap) < 1 ? "about the same as" : `$${n2(Math.abs(gap))} ${gap > 0 ? "more" : "less"} than`} on ${D(prev.d)}, though the mix of regions and delivery dates changes from sale to sale.` : ""}</p>${first ? `<p>USDA's reporter wrote: “${esc(first)}”</p>` : ""}`) + tabs("weight", [["ws", "Steers", bandTable("Steers")], ["wh", "Heifers", bandTable("Heifers")]])],
    ["region", "Prices by region", tbl(["REGION", "HEAD", "STEERS 5–7", "STEERS 7–9", "HEIFERS 5–7", "HEIFERS 7–9"], regs.map((r) => [`${esc(r.n)}<span>${esc(r.st)}</span>`, n0(r.hc), usd(r.s57), usd(r.s79), usd(r.h57), usd(r.h79)]), { foot: "$/cwt, head-weighted, feeder cattle. 5–7 means 500 to 700 lb. A dash means USDA listed no such lots from that region." }), "Cattle far from the feedlots usually bring less, because the buyer pays the truck."],
    ["delivery", "Prices by delivery month", months.length ? prose(`<p>${n0(heads(cur))} feeder cattle in the report ship within 14 days and ${n0(heads(fwd))} ship later${last ? `, as far out as ${last}` : ""}. A forward price locks in the sale today for cattle that are still growing.</p>`) + tbl(["SHIPS", "HEAD", "STEERS 6–8", "STEERS 8–10", "HEIFERS 6–8"], [["Now (14 days)", cur], ...months.map((m) => [m, fwd.filter((r) => r.mon === m)])].map(([m, z]) => [esc(m), n0(heads(z)), usd(avg(of("Steers", z).filter(inB(600, 800)))), usd(avg(of("Steers", z).filter(inB(800, 1000)))), usd(avg(of("Heifers", z).filter(inB(600, 800))))]), { foot: "$/cwt, head-weighted. Weights are what the seller expects at delivery." }) : ""],
    ["lots", "Every lot in the USDA report", tabs("lots", panels), `${plural(R.length, "line")} from the ${DY(d)} report, lightest first. USDA groups similar lots, so one line can hold several loads.${fall ? ` We left out ${plural(fall, "line")} with an obvious typing error, such as an impossible weight or price.` : ""}`],
    ["trend", "The last sales", TT.length >= 3 ? lineChart("vch", "Feeder cattle 700–800 lb at Superior, $/cwt", TT.map((x) => D(x.d)), [["Steers 700–800 lb", TT.map((x) => x.s)], ["Heifers 700–800 lb", TT.map((x) => x.h)]]) + tbl(["SALE", "HEAD OFFERED", "STEERS 7–8", "HEIFERS 7–8"], [...T].reverse().slice(0, 10).map((x) => [DY(x.d), x.o ? n0(x.o) : "–", usd(x.s), usd(x.h)]), { foot: "$/cwt, all regions and delivery dates together." }) : tbl(["SALE", "HEAD OFFERED", "STEERS 7–8", "HEIFERS 7–8"], [...T].reverse().slice(0, 10).map((x) => [DY(x.d), x.o ? n0(x.o) : "–", usd(x.s), usd(x.h)]))],
    ["how", "How a Superior video auction works", prose(`<p>A Superior representative comes to the ranch, looks at the cattle and helps write the contract. The lot goes into a catalog with a video, the expected weight and the delivery dates. On sale day buyers watch by satellite or online and bid by phone or on the website. After the sale the cattle go straight from the ranch to the buyer.</p><p>To buy, you register and get a buyer number, which stays yours. Ask about deposits, commission and the smallest lot they take before you sign, since the public pages do not list them. The company's pages for ${out("https://superiorlivestock.com/sell-with-superior/", "sellers")} and ${out("https://superiorlivestock.com/buying-how-it-works", "buyers")} explain how to start.</p>`)],
    ["terms", "Shrink, slide and what the price means", prose(`<p>Video prices are not the same as sale barn prices. They are net of a pencil shrink, a small percentage taken off the weight in place of an overnight stand. They also carry a slide: if the cattle weigh more than the contract says, the price per cwt drops by a set amount for every extra pound.</p>${S.head && S.head["% breakdown"] && /net weights/i.test(S.head["% breakdown"]) ? `<p>For the ${D(d)} sale USDA described it this way: “${esc((S.head["% breakdown"].match(/Feeder Cattle prices FOB[^]*$/i) || [""])[0].trim())}”</p>` : ""}<p>So a $350 video price and a $350 barn price can leave a seller with different checks. Our guide to ${link("/learn/livestock-auctions/online-cattle-auctions/", "online cattle auctions")} works through a slide with real numbers, and the ${link("/learn/cattle-prices/cattle-price-calculator/", "cattle price calculator")} does the sums for your own cattle.</p>`)],
    ["history", "Who runs Superior Livestock Auction", prose(`<p>Jim Odle, a cattleman and auctioneer from Brush, Colorado, and Buddy Jeffers, an auctioneer at the Amarillo sale, started the company in 1987. ${out("https://superiorlivestock.com/about/", "Superior calls itself")} the first company to sell cattle on satellite television. Its first sale, at the National Western Stock Show in Denver, offered 21,000 head, and every one sold.</p><p>Volume peaked in 2005 at about 1.68 million head and was still above 1.3 million in 2018. Those counts come from ${out("https://www.drovers.com/news/industry/2019-cattle-feeders-hall-fame-jim-odles-revolutionary-marketing", "Drovers")}. In 2013 a partnership tied to National Livestock in Oklahoma City ${out("https://agproud.com/articles/51123-superior-livestock-auction-purchased-by-national-livestock", "bought the company")}.</p>`)
      + tbl(["CONTACT", ""], [["Customer service", "800-422-2117"], ["Representatives", "800-523-6610"], ["Texas", "3320 E Interstate 20, Hudson Oaks"], ["Colorado", "114 Clayton St., Brush"], ["Oklahoma", "14512 Bogert Pky, Oklahoma City"], ["Idaho", "839 E Winding Creek Dr., Eagle"]], { cls: "fit", foot: "From the company's site, December 2026. BarnTicker has no tie to Superior Livestock and cannot take consignments or bids." })],
    ["faq", "Questions", faq(qs)],
    ["related", "More cattle sales and prices", relList([["/livestock-auctions/", "Sale barn market reports"], ["/livestock-auctions/near-me/", "Livestock auctions near you"], ["/cattle-prices/texas/", "Texas cattle prices"], ["/cattle-prices/oklahoma/", "Oklahoma cattle prices"], ["/livestock-auctions/colorado/", "Colorado livestock auctions"], ["/learn/livestock-auctions/online-cattle-auctions/", "How online cattle auctions work"], ["/learn/livestock-auctions/how-to-sell-cattle-at-auction/", "How to sell cattle at auction"]])],
    ["sources", "Sources and method", prose(`<p>Prices come from the USDA AMS report ${out(viewReport(sources[0].slug_id), "Superior Livestock Video/Internet Auction")}, written by the Oklahoma City office. USDA reports most lots, not all of them: ${n0(hd)} head are listed by lot${off ? ` out of ${n0(off)} offered` : ""}${po != null ? `, and ${po}% of the feeder cattle were passed out, meaning they did not sell` : ""}. Averages are ours, weighted by head count. This page is rebuilt when USDA posts a new sale.</p>`)],
  ];
  const cr = [["Home", "/"], ["Livestock auctions", "/livestock-auctions/"], ["Superior Livestock Auction", path]];
  const heroHtml = hero({ cr, kick: "VIDEO AUCTION · NATIONWIDE · USDA REPORT 2713", h1: "Superior Livestock Auction", em: `results, ${DY(d)}`, lede: `Superior Livestock Auction results from the latest USDA report: prices by weight, region and delivery month. ${off ? `${n0(off)} head were offered on ${D(d)}. ` : ""}${priceS}.`,
    upd: `<span>Sale of <b>${DY(d)}</b></span><span>Data: USDA AMS Market News</span>`,
    factsHtml: facts([["STEERS 700–800 LB", st78 == null ? "–" : `$${n2(st78)}`, "per cwt, average", true], ["HEIFERS 700–800 LB", hf78 == null ? "–" : `$${n2(hf78)}`, "per cwt, average", false], ["HEAD OFFERED", off ? n0(off) : n0(hd), prev && offered(prev) ? `${n0(offered(prev))} on ${D(prev.d)}` : "", false], ["SHIPS NOW", `${Math.round((heads(cur) / heads(F)) * 100)}%`, "of feeder cattle listed", false]]) });
  return shell({ path, kind: "video", st: "", kw, cr, heroHtml, blocks, qs, strip, last: d, data: { name: "Superior Livestock video auction prices", description: "Feeder cattle prices by weight, region and delivery month from each USDA-reported Superior Livestock video sale.", place: "United States", based: "https://mymarketnews.ams.usda.gov/viewReport/2713" }, title: fit([`Superior Livestock Auction Results and Prices, ${DY(d)}`, `Superior Livestock Auction Results and Prices`], 60),
    desc: fit([`Superior Livestock Auction results for ${DY(d)} from USDA: steer and heifer prices by weight, region and delivery month, plus how the video sale works.`, `Superior Livestock Auction results from USDA: prices by weight, region and delivery month, plus how the video sale works.`], 160) });
}
