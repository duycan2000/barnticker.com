// Place and hub prose (researched, sourced, static) merged into data pages.
// Files: src/content/places/*.json  { path: { sections:[{id,h,html}], faq:[[q,a]], sources:[[title,url]] } }
import HUBS from "./content/places/hubs.json";
import SC from "./content/places/state-cattle.json";
import SH from "./content/places/state-hay.json";
import HA from "./content/places/hay-auctions.json";
import BA from "./content/places/barns-a.json";
import BB from "./content/places/barns-b.json";
import BC from "./content/places/barns-c.json";
import BD from "./content/places/barns-d.json";
import BE from "./content/places/barns-e.json";
import BF from "./content/places/barns-f.json";
import BG from "./content/places/barns-g.json";
import GR from "./content/places/grain.json";
import AS from "./content/places/auction-states.json";
import { faq, faqLd, esc } from "./html.js";

const ALL = Object.assign({}, HUBS, SC, SH, HA, BA, BB, BC, BD, BE, BF, BG, AS, GR);
const BEFORE = ["perton", "nearby", "value", "slides", "qual", "read", "faq", "sources"];
const ext = (h) => h.replace(/<a href="(https?:\/\/[^"]+)"(?![^>]*rel=)/g, '<a href="$1" target="_blank" rel="noopener"');

export function hasPlace(path) { return !!ALL[path]; }

// Mutates blocks (adds sections, FAQ, sources) and qs (FAQ pairs). Returns extra JSON-LD or null.
export function applyPlace(path, blocks, qs) {
  const p = ALL[path];
  if (!p) return null;
  const secs = (p.sections || []).map((s) => [s.id, s.h, `<div class="prose">${ext(s.html)}</div>`]);
  let at = blocks.length;
  for (const id of BEFORE) { const i = blocks.findIndex((b) => b && b[0] === id); if (i >= 0) { at = i; break; } }
  blocks.splice(at, 0, ...secs);
  const extra = (p.faq || []).map(([q, a]) => [esc(q), ext(a)]);
  let ld = null;
  if (extra.length) {
    if (qs) {
      qs.push(...extra);
      const fi = blocks.findIndex((b) => b && b[0] === "faq");
      if (fi >= 0) blocks[fi] = [blocks[fi][0], blocks[fi][1], faq(qs)];
    } else {
      const si = blocks.findIndex((b) => b && b[0] === "sources");
      blocks.splice(si >= 0 ? si : blocks.length, 0, ["faq", "Questions", faq(extra)]);
      ld = faqLd(extra);
    }
  }
  if (p.sources && p.sources.length) {
    const si = blocks.findIndex((b) => b && b[0] === "sources");
    const list = `<p>Background facts on this page come from:</p><ul class="srcs">${p.sources.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(t)}</a></li>`).join("")}</ul>`;
    if (si >= 0) blocks[si] = [blocks[si][0], blocks[si][1], blocks[si][2].replace(/<\/div>\s*$/, list + "</div>")];
  }
  return ld;
}
