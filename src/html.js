// HTML helpers ported from design/templates-src/common.py so data pages
// look exactly like the approved templates.
import HEADER from "./partials/header.html";
import FOOTER from "./partials/footer.html";
import { placeImages, imagesLd, ogTags } from "./images.js";
import { gate } from "./release.js";

export const DOM = "https://barnticker.com";
// One entity for the publisher on every page: same @id as the homepage graph.
export const ORG = { "@type": "Organization", "@id": DOM + "/#org", name: "BarnTicker", url: DOM + "/", logo: DOM + "/logo/barnticker-icon-512.png", email: "contact@barnticker.com", founder: { "@type": "Person", "@id": DOM + "/authors/duy-phung/#person", name: "Duy Phung", url: DOM + "/authors/duy-phung/" } };
const ICON = "/logo/favicon-final.svg";

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const unesc = (s) =>
  String(s ?? "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const strip = (s) => unesc(String(s).replace(/<[^>]+>/g, ""));

export const n0 = (v) => Math.round(v).toLocaleString("en-US");
export const n2 = (v) => Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// One WebPage node per page: who publishes it, which site it is part of and how
// fresh it is. Pages that carry their own page type (about, profile, topic lists) skip it.
const PAGE_TYPES = new Set(["WebPage", "AboutPage", "ContactPage", "ProfilePage", "CollectionPage"]);
const webPage = (title, desc, path, modified) => ({ "@type": "WebPage", "@id": DOM + path + "#webpage", url: DOM + path, name: title, description: desc, inLanguage: "en-US", isPartOf: { "@type": "WebSite", "@id": DOM + "/#website", name: "BarnTicker", url: DOM + "/" }, publisher: ORG, ...(modified ? { dateModified: modified } : {}) });
// Dataset node for a page built on public figures. Google needs a description of
// 50 to 5,000 characters and asks for a license: ours is the reuse section of the terms.
export const dataset = ({ path, name, description, place, from, modified, based }) => ({ "@type": "Dataset", "@id": DOM + path + "#data", name, description, url: DOM + path, isAccessibleForFree: true, license: DOM + "/terms/#reuse", creator: ORG, isBasedOn: based, ...(place ? { spatialCoverage: { "@type": "Place", name: place === "United States" ? place : `${place}, United States` } } : {}), ...(from && modified ? { temporalCoverage: `${from}/${modified}` } : {}), ...(modified ? { dateModified: modified } : {}) });

export function page({ title, desc, path, ld, body, strip: stripInfo, imgs, modified, article }) {
  const im = imgs || [];
  const own = ld.some((x) => x && PAGE_TYPES.has(x["@type"]));
  const g = { "@context": "https://schema.org", "@graph": [...ld, ...(own ? [] : [webPage(title, desc, path, modified)]), ...imagesLd(path, im)] };
  body = placeImages(gate(body), im);
  const s = stripInfo || {};
  const stripHtml = s.html || "";
  const header = HEADER.replace("{{STRIP}}", stripHtml).replace("{{STRIPNOTE}}", esc(s.note || "Prices from USDA AMS market reports"));
  return `<!DOCTYPE html>
<html lang="en" data-scheme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${DOM}${path}">
<meta name="theme-color" content="#F2EDE0" id="tc">
<meta name="color-scheme" content="light dark">
<meta property="og:type" content="${article ? "article" : "website"}">${article ? `\n<meta property="article:published_time" content="${article}">\n<meta property="article:modified_time" content="${modified}">` : ""}
<meta property="og:site_name" content="BarnTicker">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${DOM}${path}">
${ogTags(im[0])}
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/svg+xml" href="${ICON}">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;800&family=Chivo:wght@400;500;700;800&family=Chivo+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/home.css">
<link rel="stylesheet" href="/css/inner.css">
<script type="application/ld+json">
${JSON.stringify(g).replace(/</g, "\\u003c")}
</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${header}
<main id="main">
${body}
</main>
${gate(FOOTER)}
<script src="/js/site.js"></script>
</body>
</html>
`;
}

export function crumbs(items) {
  const lis = items.map(([t, u], i) =>
    i === items.length - 1 ? `<li><span aria-current="page">${t}</span></li>` : `<li><a href="${u}">${t}</a></li>`
  );
  return `<nav class="crumbs wrap" aria-label="Breadcrumb"><ol>${lis.join("")}</ol></nav>`;
}
export function crumbsLd(items) {
  return { "@type": "BreadcrumbList", itemListElement: items.map(([t, u], i) => ({ "@type": "ListItem", position: i + 1, name: unesc(t), item: DOM + u })) };
}
export function facts(items) {
  return '<dl class="facts">' + items.filter(Boolean).map(([dt, dd, small, hot]) =>
    `<div><dt>${dt}</dt><dd${hot ? ' class="hot"' : ""}>${dd}${small ? `<small>${small}</small>` : ""}</dd></div>`).join("") + "</dl>";
}
function toc(secs) {
  const lis = secs.map(([i, t]) => `<li><a href="#${i}">${t}</a></li>`).join("");
  return `<nav class="toc" aria-label="On this page">
  <button class="tocbtn" type="button" aria-expanded="false"><small>CONTENTS</small><span>${secs[0][1]}</span></button>
  <p class="tl">ON THIS PAGE</p>
  <div class="bar" aria-hidden="true"><i></i></div>
  <ol>${lis}</ol>
  <a class="totop" href="#main">↑ Back to top</a>
 </nav>`;
}
export function blk(id, title, inner, sub, src) {
  return `<section class="blk" id="${id}" aria-labelledby="${id}-h">
 <h2 id="${id}-h">${title}</h2>
 ${sub ? `<p class="sub">${sub}</p>` : ""}
 ${inner}
 ${src ? `<p class="srcn">${src}</p>` : ""}
</section>`;
}
// blocks: [[id, title, html, sub, src], ...]; empty ones are dropped.
export function doc(blocks) {
  const b = blocks.filter((x) => x && x[2]);
  const secs = b.map((x) => [x[0], x[1]]);
  return `<div class="wrap doc">\n ${toc(secs)}\n <div class="content">\n` + b.map((x) => blk(...x)).join("\n") + "\n </div>\n</div>";
}

export function hero({ cr, kick, h1, em, lede, upd, factsHtml }) {
  return `${crumbs(cr)}
<header class="phero"><div class="wrap">
 <p class="kick">${kick}</p>
 <h1>${h1} <em>${em}</em></h1>
 <p class="lede">${lede}</p>
 <p class="upd">${upd}<a href="#sources">How we report</a></p>
 ${factsHtml || ""}
</div></header>`;
}

export function lineChart(cid, title, labels, series, { prefix = "$", dec = 2, note = "", ticks = 5, range = null } = {}) {
  const n = labels.length;
  if (n < 2) return "";
  const all = series.flatMap((s) => s[1]).filter((v) => v != null);
  let lo = Math.min(...all), hi = Math.max(...all);
  const pad = (hi - lo) * 0.12 || hi * 0.05 || 1;
  const step = Math.pow(10, Math.floor(Math.log10(pad * 2)));
  const [ymin, ymax] = range || [Math.floor((lo - pad) / step) * step, Math.ceil((hi + pad) / step) * step];
  const W = 600, H = 220;
  const xy = (v) => v.map((x, i) => (x == null ? null : `${((i / (n - 1)) * W).toFixed(1)},${((1 - (x - ymin) / (ymax - ymin)) * H).toFixed(1)}`)).filter(Boolean);
  let grid = "";
  for (let k = 1; k < ticks - 1; k++) grid += `<line x1="0" y1="${((H * k) / (ticks - 1)).toFixed(1)}" x2="${W}" y2="${((H * k) / (ticks - 1)).toFixed(1)}" vector-effect="non-scaling-stroke"/>`;
  const s0 = series[0];
  const p0 = xy(s0[1]);
  const area = p0.length > 1 ? `<path class="area" d="M${p0.join(" L")} L${p0[p0.length - 1].split(",")[0]},${H} L${p0[0].split(",")[0]},${H} Z"/>` : "";
  const cls = ["cur", "s2", "s3"];
  let lines = "";
  for (let kk = series.length - 1; kk >= 0; kk--) {
    const dash = kk === 2 ? ' stroke-dasharray="5 5"' : "";
    lines += `<polyline class="${cls[kk]}" points="${xy(series[kk][1]).join(" ")}" fill="none" stroke-width="${kk === 0 ? 2.5 : 1.8}"${dash} stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  }
  const yf = ymax - ymin < 10 ? n2 : n0; // small ranges ($/bushel) need cents on the axis
  let yt = "";
  for (let k = 0; k < ticks; k++) yt += `<span>${prefix}${yf(ymax - ((ymax - ymin) * k) / (ticks - 1))}</span>`;
  const xl = [labels[0], labels[Math.floor(n / 3)], labels[Math.floor((2 * n) / 3)], labels[n - 1]];
  const leg = series.map(([nm], k) => `<span><i class="${["", "s2", "s3"][k]}"></i>${nm}</span>`).join("");
  const data = { l: labels, s: series.map(([nm, v]) => ({ n: nm, v })), min: ymin, max: ymax, p: prefix, dec };
  const v0 = s0[1].filter((v) => v != null);
  const desc = `${s0[0]} went from ${prefix}${n2(v0[0])} on ${labels[0]} to ${prefix}${n2(v0[v0.length - 1])} on ${labels[n - 1]}.`;
  return `<figure class="panel lc" data-chart='${esc(JSON.stringify(data))}'>
 <div class="lhead"><h3>${title}</h3></div>
 <div class="legend">${leg}</div>
 <p class="read" aria-live="polite"></p>
 <div class="plot"><div class="yax" aria-hidden="true">${yt}</div>
  <div class="pbox"><span class="vline"></span><span class="dotx"></span>
  <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-labelledby="${cid}-t ${cid}-d"><title id="${cid}-t">${esc(strip(title))}</title><desc id="${cid}-d">${esc(desc)}</desc>
   <g class="g" stroke-width="1">${grid}</g>${area}${lines}</svg></div></div>
 <div class="xax" aria-hidden="true">${xl.map((x) => `<span>${x}</span>`).join("")}</div>
 ${note ? `<figcaption class="note" style="margin-top:12px">${note}</figcaption>` : ""}
</figure>`;
}

export function cols(labels, values, { fmt = (v) => n0(v), hi = null, ref = null, maxv = null } = {}) {
  const n = labels.length;
  if (!n) return "";
  const m = maxv || Math.max(...values, ...(ref || []).filter((x) => x != null), 1) * 1.05;
  let cells = "";
  values.forEach((v, i) => {
    const r = ref && ref[i] != null ? `<b style="bottom:${((ref[i] / m) * 100).toFixed(1)}%"></b>` : "";
    cells += `<div class="${i === (hi ?? n - 1) ? "on" : ""}"><span>${fmt(v)}</span><i style="height:${((v / m) * 100).toFixed(1)}%"></i>${r}</div>`;
  });
  const gc = `grid-template-columns:repeat(${n},minmax(0,1fr))`;
  const mc = n > 8 ? " many" : "";
  return `<div class="cols${mc}" style="${gc}" aria-hidden="true">${cells}</div><div class="colx${mc}" style="${gc}" aria-hidden="true">` + labels.map((l) => `<span>${l}</span>`).join("") + "</div>";
}

export function faq(qs) {
  return '<div class="faq">' + qs.map(([q, a]) => `<details><summary>${q}</summary>${gate(`<p>${a}</p>`)}</details>`).join("") + "</div>";
}
export function faqLd(qs) {
  return { "@type": "FAQPage", mainEntity: qs.map(([q, a]) => ({ "@type": "Question", name: strip(q), acceptedAnswer: { "@type": "Answer", text: strip(gate(`<p>${a}</p>`)) } })) };
}

export function tbl(head, rows, { cls = "minw", foot = null, rightFrom = 1 } = {}) {
  const th = head.map((h, i) => `<th scope="col"${i >= rightFrom ? ' class="r"' : ""}>${h}</th>`).join("");
  const body = rows.map((r) => "<tr><th scope=\"row\">" + r[0] + "</th>" +
    r.slice(1).map((c) => (Array.isArray(c) ? `<td class="r ${c[1]}">${c[0]}</td>` : `<td class="r">${c}</td>`)).join("") + "</tr>").join("");
  const ft = foot ? `<tfoot><tr><td colspan="${head.length}">${foot}</td></tr></tfoot>` : "";
  return `<div class="panel scroll"><table class="tbl ${cls}"><thead><tr>${th}</tr></thead><tbody>${body}</tbody>${ft}</table></div>`;
}
export function chg(v, dec = 2) {
  if (v == null || !isFinite(v)) return ["–", "chg"];
  if (v > 0.004) return [`▲ ${v.toFixed(dec)}`, "chg up"];
  if (v < -0.004) return [`▼ ${Math.abs(v).toFixed(dec)}`, "chg down"];
  return ["steady", "chg"];
}

export function tabs(id, panels) {
  // panels: [[key, name, html, note]]
  if (panels.length === 1) return `${panels[0][3] ? `<p class="note" style="margin:0 0 8px">${panels[0][3]}</p>` : ""}${panels[0][2]}`;
  const t = `<div class="tabs" role="tablist" aria-label="${id}">` + panels.map(([k, n], i) =>
    `<button type="button" role="tab" id="t-${k}" aria-controls="p-${k}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${n}</button>`).join("") + "</div>";
  const p = panels.map(([k, n, h, d], i) =>
    `<div role="tabpanel" id="p-${k}" aria-labelledby="t-${k}"${i ? " hidden" : ""}>${d ? `<p class="note" style="margin:0 0 8px">${d}</p>` : ""}${h}</div>`).join("");
  return t + p;
}

// small: sheep and goats, so no beef checkoff line, no cattle price slide and lighter weights.
export function calcBlock(options, head = 20, small = false) {
  if (!options.length) return "";
  const opts = options.map(([n, p, w]) => `<option value="${p}|${w}">${n} · $${p}</option>`).join("");
  const [, p0, w0] = options[0];
  return `<div class="calc">
   <form class="cform" id="calc" action="#value" onsubmit="return false">
    <div class="full"><label for="c-class">CLASS</label><select id="c-class" name="class">${opts}</select></div>
    <div><label for="c-head">HEAD</label><input id="c-head" name="head" type="number" inputmode="numeric" min="1" max="2000" value="${head}"></div>
    <div><label for="c-wt">AVG WEIGHT, LB</label><input id="c-wt" name="weight" type="number" inputmode="numeric" min="${small ? 10 : 100}" max="2500" step="${small ? 1 : 5}" value="${w0}"></div>
    <div><label for="c-pr">PRICE, $/CWT</label><input id="c-pr" name="price" type="number" inputmode="decimal" min="0" step="0.25" value="${p0}"></div>
    <div><label for="c-sh">SHRINK, %</label><input id="c-sh" name="shrink" type="number" inputmode="decimal" min="0" max="10" step="0.5" value="0"><p class="hint">Use 0 at the sale barn. Direct sales often take 2–3%.</p></div>
    <div class="full"><label for="c-cm">BARN COMMISSION, %</label><input id="c-cm" name="commission" type="number" inputmode="decimal" min="0" max="10" step="0.25" value="2.5"><p class="hint">Rates differ by barn and by class. Yardage and trucking are not included.</p></div>
   </form>
   <div class="panel sheet" aria-live="polite">
    <p class="kick">SALE SHEET · ESTIMATE</p>
    <dl><dt>Pay weight</dt><dd id="o-pw">–</dd><dt>Per head</dt><dd id="o-ph">–</dd><dt>Lot, before costs</dt><dd id="o-gross">–</dd><dt>Commission</dt><dd id="o-cm">–</dd>${small ? "" : `<dt>Beef checkoff, $1/head</dt><dd id="o-ck">–</dd>`}<dt class="tot">Net to you</dt><dd class="tot" id="o-net">–</dd></dl>
    ${small ? "" : '<p class="slide" id="o-slide"></p>'}
   </div>
  </div>`;
}
