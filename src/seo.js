// Focus keyword per page (from the A06 keyword plan) and small SEO helpers
// shared by the data-page renderers.
import KW from "./content/keywords.json";
import { esc } from "./html.js";

const UP = new Set(["ky", "il", "ia", "sd", "mn", "ne", "tx", "ok", "mo", "usda", "ams"]);
const SMALL = new Set(["in", "of", "and", "a", "the", "per", "for"]);

export const kwFor = (path, def) => KW[path] || def;
// Title case: "cattle prices in texas" -> "Cattle Prices in Texas"
export const kcap = (kw) => kw.split(" ").map((w, i) => (UP.has(w) ? w.toUpperCase() : i && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1))).join(" ");
// Sentence case: "ky cattle prices" -> "KY cattle prices"
export const ksent = (kw) => kw.split(" ").map((w, i) => (UP.has(w) ? w.toUpperCase() : i ? w : w[0].toUpperCase() + w.slice(1))).join(" ");
export const kmid = (kw) => kw.split(" ").map((w) => (UP.has(w) ? w.toUpperCase() : w)).join(" ");
export const viewReport = (slug) => `https://mymarketnews.ams.usda.gov/viewReport/${encodeURIComponent(slug)}`;
// Dofollow links to the USDA reports a page is built from.
export function reportLinks(list) {
  return list.map(([slug, title]) => `<a href="${viewReport(slug)}" target="_blank" rel="noopener">${esc(title)}</a>`).join("; ");
}
