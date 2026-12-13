# Content spec (src/content/<name>.json)

```json
{
  "path": "/learn/hay-prices/how-much-does-a-round-bale-of-hay-weigh/",
  "kind": "article | blog_home | blog_category | trust",
  "kw": "focus keyword, lowercase, exactly as planned",
  "title": "SEO title 30–60 chars, keyword at the start | BarnTicker",
  "desc": "Meta description 120–160 chars with the keyword",
  "crumbs": [["Home","/"],["Learn","/learn/"],["Page name","/path/"]],
  "kick": "SMALL CAPS LINE ABOVE H1",
  "h1": "H1 text (HTML allowed)", "em": "optional italic tail", "h1plain": "H1 as plain text",
  "lede": "First paragraph under the H1. Must contain the focus keyword.",
  "upd": ["Updated <b>Dec 13, 2026</b>", "From USDA AMS reports"],
  "layout": "doc (sticky table of contents) | sect (plain sections)",
  "sections": [{"id":"slug","title":"H2 text","html":"<div class=\"prose\"><p>…</p></div>","sub":"optional note under the H2","src":"optional source line"}],
  "faq": [["Question?","Answer."]], "faqTitle": "optional",
  "sources": [{"name":"Publisher, title (date)","url":"https://…","note":"what we used"}],
  "sourcesNote": "optional line under the list",
  "images": ["slug-from-images-data", "…at least 3"],
  "schema": "Article | CollectionPage | AboutPage | ContactPage | WebPage | ProfilePage",
  "published": "2026-12-13", "modified": "2026-12-13",
  "list": ["/urls/listed/on/a/collection/page/"]
}
```

HTML you may use inside `html`: `<div class="prose">` with `p, ul, ol, li, b, a, table`; tables: `<div class="tbl"><table>…</table></div>`; a note: `<p class="note">`.
Links: internal `/path/`; external `<a href="https://…" target="_blank" rel="noopener">` (dofollow for primary sources).
Pages that exist now: `/`, `/livestock-auctions/`, `/cattle-prices/`, `/cattle-prices/<state>/` (alabama, arkansas, iowa, kentucky, mississippi, missouri, north-carolina, oklahoma, tennessee, texas, virginia), `/hay-prices/`, `/hay-prices/alfalfa/`, `/hay-prices/<state>/` (colorado, iowa, montana, nebraska, south-dakota, texas), `/hay-auctions/rock-valley-ia/`, `/hay-auctions/dakota-corsica-sd/`, `/hay-auctions/pipestone-mn/`, `/sheep-goat-prices/`, 25 barns under `/livestock-auctions/<state>/<town>/`, and the content pages in this folder's specs. Never link a page that does not exist.
