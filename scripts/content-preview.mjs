// Local preview of content pages (no Cloudflare needed).
// node scripts/content-preview.mjs [outDir]
// Renders every src/content/*.json spec with data from docs/agent-team/data-snapshot.json
// and prints the {{tokens}} available. Fails if a token is missing.
import { register } from "node:module";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
const loader = `
export async function load(url, ctx, next) {
  if (url.endsWith(".html")) { const fs = await import("node:fs"); return { format: "module", shortCircuit: true, source: "export default " + JSON.stringify(fs.readFileSync(new URL(url), "utf8")) }; }
  if (url.endsWith(".json")) { const fs = await import("node:fs"); return { format: "module", shortCircuit: true, source: "export default " + fs.readFileSync(new URL(url), "utf8") }; }
  return next(url, ctx);
}`;
register("data:text/javascript," + encodeURIComponent(loader), import.meta.url);
const root = new URL("..", import.meta.url);
const snap = JSON.parse(readFileSync(new URL("docs/agent-team/data-snapshot.json", root), "utf8"));
const DB = { prepare(sql) { let args = []; const st = { bind(...a) { args = a; return st; },
  async first() { if (/FROM pages WHERE path = \?/.test(sql) && /meta/.test(sql)) { const m = snap.meta[args[0]]; return m ? { meta: JSON.stringify(m) } : null; }
    if (/barns/.test(sql)) return snap.counts; return null; },
  async all() { return { results: [] }; }, async run() { return {}; } }; return st; } };
const { CONTENT, contentData, renderContent } = await import(new URL("src/content.js", root).href);
const out = process.argv.slice(2).find((a) => !a.startsWith("--")) || "/tmp/barnticker-preview";
mkdirSync(out, { recursive: true });
const D = await contentData({ DB });
const d = new Date(snap.strip.last + "T12:00:00Z");
D.__strip = { html: `<div class="strip" role="note"><div class="wrap"><span>USDA reports through <b>${d.toUTCString().slice(8, 11)} ${d.getUTCDate()}</b></span><span><b>${snap.strip.n}</b> markets tracked</span><span>noindex preview</span><a href="/about/data/">How we report</a></div></div>`, note: "" };
if (process.argv.includes("--tokens")) console.log(Object.entries(D).filter(([k]) => !k.startsWith("__")).map(([k, v]) => `${k} = ${v}`).join("\n"));
for (const [p, spec] of Object.entries(CONTENT)) {
  const { html } = renderContent(spec, D);
  const f = out + "/" + (p.replace(/^\/|\/$/g, "").replace(/\//g, "__") || "index") + ".html";
  writeFileSync(f, html);
  console.log("ok", p, "→", f);
}
