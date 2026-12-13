# Place and hub content brief (for research + writer agents)

BarnTicker (barnticker.com) shows US cattle auction and hay prices from USDA AMS Market News. Data pages already show live tables
(prices by class and weight, head counts, trend charts, USDA reporter comments, calculator). They are thin on explanation.
Your job: add USEFUL, place-specific, sourced prose sections that a cattle producer or hay buyer would value, so Google does not see
the pages as thin. Readers: US ranchers, farmers, hay buyers. Plain American English.

## What to research for each page
1. What searchers ask: run web searches for the page's focus keyword and close variants; note "People also ask" style questions
   and related searches you can see in results. Use them for FAQ questions and section topics.
2. Competitor pages ranking for the keyword (sale barn sites, state extension market pages, cattle-price aggregators, hay directories):
   what sections they have that we lack. Do NOT copy text; just note topics.
3. Primary facts, each with a URL you actually opened: USDA NASS (state cattle inventory, rank, hay acres/production, Census of
   Agriculture county data), state extension services (.edu), state departments of agriculture, NOAA/NRCS climate and grazing season,
   US Drought Monitor explanation pages, USDA ERS. Use the most recent year you can find and SAY the year in the sentence.
   Barn / town context: county, region (e.g. Flint Hills, Sandhills, Edwards Plateau), what cattle that region raises, grazing season,
   winter feeding, why buyers come there, distance to feedlot regions, packer locations — only if a source supports it.

## Hard rules
- No live prices or this-week numbers (the page shows those from data). Static facts only, each with year and source.
- Never invent facts, numbers, people, quotes, history, phone numbers, sale times. If unsure, leave it out.
  Barn-owned facts (founding year, owners) only if a reliable source states them; prefer to skip.
- Do not claim BarnTicker did something it didn't (no "we visited", "our reporters", "we talked to").
- Human writing: like a knowledgeable farm writer talking to a neighbor. Short sentences, concrete examples, worked math where it helps.
  Banned: "delve", "navigate", "landscape", "it's important to note", "In conclusion", "whether you're a", "unlock", "game-changer",
  "comprehensive", "nestled", "boasts", "rich history", "vibrant", "tapestry", "plays a crucial role", "in today's", em dashes (—).
  No emoji. Paragraphs under 110 words.
- Every page's text must be unique. Do not reuse the same paragraph for two places; shared facts must be reworded and tied to the place.
- Section headings (h) are plain sentence case and specific to the place, and at least one heading per page contains the place name
  together with words like "cattle", "cattle prices", "hay", "hay prices", "sale barn" or "livestock auction".
- Allowed HTML in html: <p>, <ul>, <ol>, <li>, <b>, <a href="..."> (external links get rel added by the site; internal links use paths
  like /cattle-prices/texas/). Use at most 2 external links in section text; all sources also go in "sources".
- Internal links only to paths that exist: / , /livestock-auctions/, /cattle-prices/, /hay-prices/, /hay-prices/alfalfa/,
  /sheep-goat-prices/, /learn/, /learn/hay-prices/, /learn/hay-prices/how-much-does-a-round-bale-of-hay-weigh/, /about/data/,
  /cattle-prices/{kentucky,oklahoma,tennessee,texas,missouri,north-carolina,virginia,mississippi,alabama,iowa,arkansas}/,
  /hay-prices/{iowa,texas,south-dakota,nebraska,montana,colorado}/, /hay-auctions/{rock-valley-ia,dakota-corsica-sd,pipestone-mn}/,
  and the barn paths listed in your task.

## Output format (one JSON file, UTF-8, valid JSON)
{
  "<page path>": {
    "sections": [ { "id": "short-id", "h": "Heading text", "html": "<p>...</p>" } ],
    "faq": [ ["Question?", "Answer in 1-3 sentences, no HTML except <a>."] ],
    "sources": [ ["Source title, publisher, year", "https://..."] ]
  }
}
Validate with: python3 -c "import json,sys;json.load(open(sys.argv[1]))" FILE
Also report, at the end of your final message: per page word count of new text, and any fact you could not verify.
Do not commit, push, or message anyone. Do not call mcp__hearthbot__ tools. Do not edit any file except your output file.
