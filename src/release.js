// What is open to the public, and when.
// - LAUNCHED is the switch for search engines. While it is false every host
//   answers noindex and robots.txt blocks crawling, even on barnticker.com.
// - Guides go out gradually: the LAUNCH list opens on LAUNCH_DAY, then the
//   QUEUE follows at one guide a day (UTC). Until its day a guide is a 404 on
//   the domain, stays out of the sitemaps, and links to it are taken out of
//   every page. The workers.dev preview always shows it, so it can be checked.
// - A guide that is in neither list stays closed, so add new guides here.
export const LAUNCHED = false;
export const HOST = "barnticker.com";
const LAUNCH_DAY = "2026-12-30";

const LAUNCH = [
  "hay-prices/how-much-does-a-round-bale-of-hay-weigh",
  "hay-prices/difference-between-hay-and-straw",
  "hay-prices/how-much-hay-bales-cost",
  "hay-prices/alfalfa-vs-timothy-hay",
  "cattle-prices/when-to-wean-calves",
  "cattle-prices/how-many-calves-can-a-cow-have",
  "cattle-prices/what-is-a-cull-cow",
  "cattle-prices/how-to-read-cattle-market-report",
  "livestock-auctions/how-do-cattle-auctions-work",
  "sheep-goat-prices/lamb-price-per-pound",
  "sheep-goat-prices/how-much-does-a-goat-cost",
  "grain-prices/when-to-plant-corn",
];

// Easiest keywords first.
const QUEUE = [
  "hay-prices/how-long-does-a-hay-bale-last",
  "cattle-prices/scours-in-calves",
  "hay-prices/do-cows-eat-hay",
  "hay-prices/how-to-make-hay",
  "hay-prices/how-to-stack-bales-of-hay",
  "hay-prices/alfalfa-hay-vs-pellets",
  "grain-prices/when-is-cotton-harvested",
  "hay-prices/how-many-flakes-in-a-bale-of-hay",
  "hay-prices/how-big-is-a-bale-of-hay",
  "hay-prices/can-goats-eat-alfalfa-hay",
  "hay-prices/what-are-hay-bales-used-for",
  "grain-prices/how-is-wheat-harvested",
  "sheep-goat-prices/lamb-vs-goat-meat-price",
  "cattle-prices/what-to-feed-calves-to-gain-weight",
  "hay-prices/when-to-cut-alfalfa-for-hay",
  "grain-prices/what-is-a-combine-harvester",
  "grain-prices/how-are-peanuts-harvested",
  "farm-costs/cost-to-plant-an-acre-of-corn",
  "cattle-prices/gallon-of-milk-price",
  "cattle-prices/when-does-a-cow-come-in-heat-after-calving",
  "cattle-prices/how-many-acres-per-cow-for-grazing",
  "hay-prices/how-many-bales-of-hay-per-acre",
  "grain-prices/how-many-bushels-of-soybeans-per-acre",
  "grain-prices/corn-yield-calculator",
  "hay-prices/why-do-hay-bales-catch-fire-when-wet",
  "cattle-prices/how-are-kobe-beef-cattle-raised",
  "grain-prices/corn-price-forecast",
  "cattle-prices/are-longhorn-cattle-good-for-beef",
  "hay-prices/how-many-bales-of-hay-in-a-ton",
  "cattle-prices/what-happens-to-dairy-cows-calves",
  "cattle-prices/how-many-beef-cattle-are-in-the-us",
  "grain-prices/how-many-bushels-of-corn-per-acre",
  "grain-prices/when-to-harvest-corn",
  "hay-prices/how-to-plant-alfalfa-hay",
  "cattle-prices/what-is-grazing-cattle",
  "cattle-prices/what-type-of-cattle-is-used-for-beef",
  "grain-prices/what-is-a-grain-elevator",
  "soil-weather/how-to-measure-soil-moisture",
  "cattle-prices/do-dairy-cows-produce-milk-without-having-a-calf",
  "sheep-goat-prices/what-is-sheep-grazing",
  "cattle-prices/cattle-price-calculator",
  "hay-prices/how-to-grow-hay",
  "farm-costs/what-is-crop-insurance",
  "hay-prices/does-alfalfa-hay-cause-bloat",
  "hay-prices/is-alfalfa-hay-good-for-horses",
  "hay-prices/when-to-stop-feeding-hay-to-cattle",
  "cattle-prices/cattle-on-feed-report",
  "hay-prices/where-buy-hay-bales",
  "cattle-prices/what-is-cattle-feeding",
  "cattle-prices/when-is-calving-season-for-cows",
  "cattle-prices/how-to-start-a-beef-cattle-business",
  "cattle-prices/do-cows-mourn-their-calves",
  "farm-costs/anhydrous-ammonia",
  "farm-costs/farmland-prices-per-acre",
  "farm-costs/urea-fertilizer",
  "grain-prices/seeding-rate-calculator",
  "soil-weather/average-rainfall-by-state",
  "cattle-prices/class-3-milk-price",
  "hay-prices/why-are-hay-bales-wrapped-in-plastic",
  "hay-prices/how-many-bales-of-hay-per-cow-for-winter",
  "soil-weather/soil-temperature-for-planting",
  "livestock-auctions/how-to-sell-cattle-at-auction",
  "cattle-prices/how-much-milk-replacer-to-feed-calves",
  "soil-weather/growing-degree-days-calculator",
  "soil-weather/how-to-measure-rainfall",
  "cattle-prices/when-will-cattle-prices-go-down",
  "farm-costs/what-is-fertilizer-made-of",
  "hay-prices/what-does-alfalfa-hay-look-like",
  "farm-costs/fertilizer-prices",
  "grain-prices/how-is-rice-harvested",
  "cattle-prices/why-are-cattle-prices-so-high",
  "livestock-auctions/cattle-auctioneer",
  "soil-weather/types-of-soil",
  "soil-weather/what-is-a-drought",
  "livestock-auctions/online-cattle-auctions",
  "cattle-prices/cattle-price-forecast-2026",
];

const DAY_MS = 864e5;
const today = () => new Date().toISOString().slice(0, 10);
const plus = (iso, n) => new Date(Date.parse(iso) + n * DAY_MS).toISOString().slice(0, 10);
const OPENS = new Map([
  ...LAUNCH.map((s) => [`/learn/${s}/`, LAUNCH_DAY]),
  ...QUEUE.map((s, i) => [`/learn/${s}/`, plus(LAUNCH_DAY, i + 1)]),
]);
const GUIDE = /^\/learn\/[^/]+\/[^/]+\/$/, TOPIC = /^\/learn\/[^/]+\/$/;

// The day a guide opens, or null when it is not scheduled.
export const opensOn = (path) => OPENS.get(path) || null;

// Is this path open on the given day? Before launch, "today" is launch day,
// so the preview shows the site as it will open. A guide topic opens with its
// first guide; every other page is always open.
export function isOpen(path, day = today()) {
  const d = day < LAUNCH_DAY ? LAUNCH_DAY : day;
  if (GUIDE.test(path)) return OPENS.has(path) && OPENS.get(path) <= d;
  if (TOPIC.test(path)) return [...OPENS].some(([p, o]) => o <= d && p.startsWith(path));
  return true;
}
const openCount = (topic) => [...OPENS.keys()].filter((p) => p.startsWith(topic) && isOpen(p)).length;

const HREF = /<a [^>]*href="(\/learn\/[^"#?]+)[^"]*"[^>]*>/g;
const closed = (html) => [...html.matchAll(HREF)].some((m) => !isOpen(m[1]));
const hasOpenLink = (html) => [...html.matchAll(/<a [^>]*href="([^"#?]+)[^"]*"/g)].some((m) => isOpen(m[1]));
const ONE_LINK = "<a [^>]*>(?:(?!</a>)[\\s\\S])*</a>";
const LINK_ITEM = new RegExp(`\\s*<li>\\s*${ONE_LINK}\\s*</li>`, "g");
const LINK_ROW = new RegExp(`<tr><td>[^<]*</td><td>${ONE_LINK}</td></tr>`, "g");
const TEXT = /(<(?:p|li|td|dd|span)(?: [^>]*)?>)((?:(?!<\/?(?:p|li|td|dd|span|div|ul|ol|small)\b)[\s\S])+)/g;
// "... and our guide to <closed link>" at the end of a sentence.
const TAIL = new RegExp(`,? (?:and|or) (?:our|read)\\b[^<.]*(${ONE_LINK})[^<.]*(?=\\.)`);
// Sentences that only exist to point at a guide.
const POINTER = /^(?:<a [^>]*>Our |<a [^>]*>[^<]*<\/a> (?:guide|covers)|(?:See|Read|Our|The <a|For more|For the full|If you are|You will want|Sizes and|Compare|Two related|That guide)\b)/;

// Take links to closed guides out of a page: whole list items, cards and table
// rows go, sentences that only point at the guide go, other links become text.
export function gate(html) {
  if (!html) return html;
  let out = html;
  if (closed(out)) {
    out = out.replace(LINK_ITEM, (m) => (closed(m) ? "" : m)).replace(LINK_ROW, (m) => (closed(m) ? "" : m));
    out = out.replace(TEXT, (m, tag, text) => {
      if (!closed(text)) return m;
      const kept = text.split(/(?<=[.?!])\s+(?=[A-Z<])/).map((s) => {
        if (!closed(s)) return s;
        const tail = TAIL.exec(s);
        if (tail && closed(tail[1])) s = s.replace(tail[0], "");
        if (!closed(s)) return s;
        if (POINTER.test(s) && !hasOpenLink(s)) return "";
        return s;
      }).filter(Boolean).join(" ");
      return tag + kept;
    }).replace(/<p><\/p>/g, "");
    out = out.replace(/<a [^>]*href="(\/learn\/[^"#?]+)[^"]*"[^>]*>((?:(?!<\/a>)[\s\S])*)<\/a>/g, (m, u, t) => (isOpen(u) ? m : t));
  }
  // Topic cards state how many guides they hold.
  return out.replace(/(<a class="card" href="(\/learn\/[^/"]+\/)">(?:(?!<\/a>)[\s\S])*?<span>)\d+ guides?(<\/span>)/g, (m, a, u, b) => { const n = openCount(u); return `${a}${n} guide${n === 1 ? "" : "s"}${b}`; });
}
