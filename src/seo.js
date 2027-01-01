// Focus keyword per page (from the A06 keyword plan) and small SEO helpers
// shared by the data-page renderers.
import KW from "./content/keywords.json";
import { esc } from "./html.js";

const UP = new Set(["ky", "il", "ia", "sd", "mn", "ne", "tx", "ok", "mo", "usda", "ams", "okc", "ga", "nc", "tn"]);
const SMALL = new Set(["in", "of", "and", "a", "the", "per", "for"]);

// State names keep their capitals in running text.
const STATE_WORDS = new Set("alabama arizona arkansas california carolina colorado dakota florida georgia idaho illinois indiana iowa kansas kentucky louisiana maryland michigan minnesota mississippi missouri montana nebraska nevada ohio oklahoma oregon pennsylvania tennessee texas utah virginia washington wisconsin wyoming".split(" "));
const cap = (w) => (w ? w[0].toUpperCase() + w.slice(1) : w);
const proper = (w, next) => (UP.has(w) ? w.toUpperCase() : STATE_WORDS.has(w) || (/^(north|south|west)$/.test(w) && /^(dakota|carolina|virginia)$/.test(next || "")) || (w === "new" && /^(mexico|york)$/.test(next || "")) || w === "mexico" ? cap(w) : w);

export const kwFor = (path, def) => KW[path] || def;
// Title case: "cattle prices in texas" -> "Cattle Prices in Texas"
export const kcap = (kw) => kw.split(" ").map((w, i) => (UP.has(w) ? w.toUpperCase() : i && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1))).join(" ");
// Sentence case: "ky cattle prices" -> "KY cattle prices"
export const ksent = (kw) => cap(kmid(kw));
export const kmid = (kw) => kw.split(" ").map((w, i, a) => proper(w, a[i + 1])).join(" ");
// Barn keyword in running text, proper names kept: "la junta livestock auction" -> "La Junta livestock auction"
const COMMON = new Set("livestock auction auctions sale barn cattle market marketing center report prices".split(" "));
export const kbarn = (kw) => kw.split(" ").map((w) => (UP.has(w) ? w.toUpperCase() : COMMON.has(w) || SMALL.has(w) ? w : cap(w))).join(" ");
export const viewReport = (slug) => `https://mymarketnews.ams.usda.gov/viewReport/${encodeURIComponent(slug)}`;
// Dofollow links to the USDA reports a page is built from.
export function reportLinks(list) {
  return list.map(([slug, title]) => `<a href="${viewReport(slug)}" target="_blank" rel="noopener">${esc(title)}</a>`).join("; ");
}
