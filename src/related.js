// Internal links between related pages: one "related" block on every data page
// and on every guide. It keeps each state's cattle, hay, grain and auction
// pages linked to each other and to their hub, and spreads links over the
// guides so none depends on its category page alone.
import { CONTENT } from "./content.js";
import { esc } from "./html.js";
import { isOpen } from "./release.js";
import { ST } from "./weather.js";
import SOILS from "./content/places/soil-states.json";

const C = "/learn/cattle-prices/", H = "/learn/hay-prices/", A = "/learn/livestock-auctions/", S = "/learn/sheep-goat-prices/", G = "/learn/grain-prices/", W = "/learn/soil-weather/", F = "/learn/farm-costs/";

// Guides that fit each kind of data page. A page shows three of its pool.
const CATTLE = [
  [C + "how-to-read-cattle-market-report/", A + "how-do-cattle-auctions-work/", C + "cattle-price-calculator/", C + "what-is-a-cull-cow/"],
  [C + "why-are-cattle-prices-so-high/", C + "when-will-cattle-prices-go-down/", C + "cattle-price-forecast-2026/", C + "how-many-beef-cattle-are-in-the-us/", C + "cattle-on-feed-report/"],
  [C + "when-is-calving-season-for-cows/", C + "what-to-feed-calves-to-gain-weight/", C + "how-to-start-a-beef-cattle-business/", C + "what-type-of-cattle-is-used-for-beef/", C + "when-does-a-cow-come-in-heat-after-calving/", C + "are-longhorn-cattle-good-for-beef/", C + "scours-in-calves/", H + "when-to-stop-feeding-hay-to-cattle/"],
];
const HAY = [
  [H + "how-much-hay-bales-cost/", H + "where-buy-hay-bales/", H + "how-many-bales-of-hay-in-a-ton/", H + "how-much-does-a-round-bale-of-hay-weigh/"],
  [H + "when-to-cut-alfalfa-for-hay/", H + "how-to-plant-alfalfa-hay/", H + "what-does-alfalfa-hay-look-like/", H + "alfalfa-hay-vs-pellets/", H + "does-alfalfa-hay-cause-bloat/", H + "is-alfalfa-hay-good-for-horses/", H + "alfalfa-vs-timothy-hay/"],
  [H + "how-to-stack-bales-of-hay/", H + "why-are-hay-bales-wrapped-in-plastic/", H + "how-to-grow-hay/", H + "how-long-does-a-hay-bale-last/", H + "what-are-hay-bales-used-for/", H + "why-do-hay-bales-catch-fire-when-wet/", H + "difference-between-hay-and-straw/"],
];
const GRAIN = [
  [G + "what-is-a-grain-elevator/", G + "how-many-bushels-of-corn-per-acre/", G + "corn-price-forecast/", F + "fertilizer-prices/", F + "farmland-prices-per-acre/", F + "what-is-crop-insurance/"],
  [G + "when-to-harvest-corn/", G + "how-many-bushels-of-soybeans-per-acre/", G + "when-to-plant-corn/", G + "how-is-wheat-harvested/", G + "how-is-rice-harvested/", G + "how-are-peanuts-harvested/", G + "corn-yield-calculator/", W + "growing-degree-days-calculator/", G + "what-is-a-combine-harvester/", F + "urea-fertilizer/", W + "types-of-soil/", W + "soil-temperature-for-planting/", W + "how-to-measure-soil-moisture/", W + "how-to-measure-rainfall/", F + "anhydrous-ammonia/", F + "what-is-fertilizer-made-of/"],
  [C + "what-is-cattle-feeding/", C + "what-to-feed-calves-to-gain-weight/", C + "why-are-cattle-prices-so-high/"],
];
const SHEEP = [[S + "how-much-does-a-goat-cost/", S + "lamb-price-per-pound/"], [S + "lamb-vs-goat-meat-price/"], [S + "what-is-sheep-grazing/", H + "can-goats-eat-alfalfa-hay/"]];

// Hand-picked next reads for each guide, by subject.
const NEXT = {
  [A + "online-cattle-auctions/"]: [A + "how-to-sell-cattle-at-auction/", A + "how-do-cattle-auctions-work/", C + "what-is-cattle-feeding/"],
  [A + "cattle-auctioneer/"]: [A + "how-do-cattle-auctions-work/", A + "online-cattle-auctions/", C + "how-to-read-cattle-market-report/"],
  [A + "how-to-sell-cattle-at-auction/"]: [A + "online-cattle-auctions/", C + "when-to-wean-calves/", C + "cattle-price-calculator/"],
  [W + "what-is-a-drought/"]: [W + "average-rainfall-by-state/", W + "how-to-measure-soil-moisture/", F + "what-is-crop-insurance/"],
  [W + "average-rainfall-by-state/"]: [W + "how-to-measure-rainfall/", W + "what-is-a-drought/", C + "how-many-acres-per-cow-for-grazing/"],
  [G + "seeding-rate-calculator/"]: [G + "when-to-plant-corn/", F + "cost-to-plant-an-acre-of-corn/", W + "soil-temperature-for-planting/"],
  [F + "cost-to-plant-an-acre-of-corn/"]: [F + "fertilizer-prices/", G + "seeding-rate-calculator/", G + "corn-price-forecast/"],
  [G + "when-is-cotton-harvested/"]: [G + "how-are-peanuts-harvested/", G + "how-is-rice-harvested/", W + "growing-degree-days-calculator/"],
  [W + "types-of-soil/"]: [W + "how-to-measure-soil-moisture/", F + "farmland-prices-per-acre/", W + "soil-temperature-for-planting/"],
  [W + "how-to-measure-soil-moisture/"]: [W + "types-of-soil/", W + "how-to-measure-rainfall/", W + "soil-temperature-for-planting/"],
  [W + "soil-temperature-for-planting/"]: [G + "when-to-plant-corn/", W + "growing-degree-days-calculator/", W + "how-to-measure-soil-moisture/"],
  [W + "how-to-measure-rainfall/"]: [W + "average-rainfall-by-state/", W + "how-to-measure-soil-moisture/", F + "what-is-crop-insurance/"],
  [F + "anhydrous-ammonia/"]: [F + "fertilizer-prices/", F + "urea-fertilizer/", F + "what-is-fertilizer-made-of/"],
  [F + "what-is-fertilizer-made-of/"]: [F + "urea-fertilizer/", F + "anhydrous-ammonia/", F + "fertilizer-prices/"],
  [F + "what-is-crop-insurance/"]: [W + "what-is-a-drought/", G + "corn-price-forecast/", G + "how-many-bushels-of-corn-per-acre/"],
  [F + "farmland-prices-per-acre/"]: [W + "types-of-soil/", F + "what-is-crop-insurance/", G + "how-many-bushels-of-corn-per-acre/"],
  [C + "gallon-of-milk-price/"]: [C + "class-3-milk-price/", C + "do-dairy-cows-produce-milk-without-having-a-calf/", C + "what-happens-to-dairy-cows-calves/"],
  [C + "class-3-milk-price/"]: [C + "gallon-of-milk-price/", C + "what-is-a-cull-cow/", G + "corn-price-forecast/"],
  [C + "cattle-on-feed-report/"]: [C + "how-to-read-cattle-market-report/", C + "cattle-price-forecast-2026/", C + "what-is-cattle-feeding/"],
  [F + "fertilizer-prices/"]: [F + "urea-fertilizer/", F + "anhydrous-ammonia/", F + "what-is-fertilizer-made-of/"],
  [F + "urea-fertilizer/"]: [F + "fertilizer-prices/", W + "growing-degree-days-calculator/", H + "how-to-grow-hay/"],
  [G + "corn-yield-calculator/"]: [G + "how-many-bushels-of-corn-per-acre/", W + "growing-degree-days-calculator/", G + "when-to-harvest-corn/"],
  [W + "growing-degree-days-calculator/"]: [W + "soil-temperature-for-planting/", G + "when-to-plant-corn/", G + "corn-yield-calculator/"],
  [G + "what-is-a-combine-harvester/"]: [G + "how-is-wheat-harvested/", G + "when-to-harvest-corn/", G + "how-is-rice-harvested/"],
  [G + "how-is-rice-harvested/"]: [G + "how-are-peanuts-harvested/", G + "how-is-wheat-harvested/", G + "what-is-a-grain-elevator/"],
  [G + "how-are-peanuts-harvested/"]: [G + "when-is-cotton-harvested/", G + "how-is-rice-harvested/", G + "how-is-wheat-harvested/"],
  [G + "corn-price-forecast/"]: [G + "how-many-bushels-of-corn-per-acre/", F + "cost-to-plant-an-acre-of-corn/", C + "cattle-price-forecast-2026/"],
  [S + "how-much-does-a-goat-cost/"]: [S + "lamb-vs-goat-meat-price/", H + "can-goats-eat-alfalfa-hay/", S + "what-is-sheep-grazing/"],
  [S + "lamb-price-per-pound/"]: [S + "lamb-vs-goat-meat-price/", S + "how-much-does-a-goat-cost/", S + "what-is-sheep-grazing/"],
  [G + "when-to-plant-corn/"]: [W + "soil-temperature-for-planting/", G + "seeding-rate-calculator/", G + "how-many-bushels-of-corn-per-acre/"],
  [G + "when-to-harvest-corn/"]: [G + "what-is-a-grain-elevator/", G + "how-many-bushels-of-corn-per-acre/", G + "how-is-wheat-harvested/"],
  [G + "how-many-bushels-of-corn-per-acre/"]: [G + "corn-price-forecast/", G + "how-many-bushels-of-soybeans-per-acre/", G + "corn-yield-calculator/"],
  [G + "how-many-bushels-of-soybeans-per-acre/"]: [G + "how-many-bushels-of-corn-per-acre/", G + "what-is-a-combine-harvester/", G + "when-to-harvest-corn/"],
  [G + "how-is-wheat-harvested/"]: [G + "how-is-rice-harvested/", H + "difference-between-hay-and-straw/", G + "what-is-a-combine-harvester/"],
  [G + "what-is-a-grain-elevator/"]: [G + "when-to-harvest-corn/", G + "how-is-wheat-harvested/", A + "how-do-cattle-auctions-work/"],
  [C + "are-longhorn-cattle-good-for-beef/"]: [C + "what-type-of-cattle-is-used-for-beef/", C + "how-are-kobe-beef-cattle-raised/", C + "how-to-start-a-beef-cattle-business/"],
  [C + "cattle-price-calculator/"]: [C + "why-are-cattle-prices-so-high/", C + "what-to-feed-calves-to-gain-weight/", C + "how-to-start-a-beef-cattle-business/"],
  [C + "cattle-price-forecast-2026/"]: [C + "why-are-cattle-prices-so-high/", C + "how-to-read-cattle-market-report/", C + "cattle-on-feed-report/"],
  [C + "do-cows-mourn-their-calves/"]: [C + "how-much-milk-replacer-to-feed-calves/", C + "when-is-calving-season-for-cows/", C + "do-dairy-cows-produce-milk-without-having-a-calf/"],
  [C + "do-dairy-cows-produce-milk-without-having-a-calf/"]: [C + "when-does-a-cow-come-in-heat-after-calving/", C + "how-much-milk-replacer-to-feed-calves/", C + "gallon-of-milk-price/"],
  [C + "how-are-kobe-beef-cattle-raised/"]: [C + "are-longhorn-cattle-good-for-beef/", C + "what-type-of-cattle-is-used-for-beef/", C + "what-is-cattle-feeding/"],
  [C + "how-many-acres-per-cow-for-grazing/"]: [C + "what-is-grazing-cattle/", S + "what-is-sheep-grazing/", C + "how-to-start-a-beef-cattle-business/"],
  [C + "how-many-beef-cattle-are-in-the-us/"]: [C + "cattle-price-forecast-2026/", C + "why-are-cattle-prices-so-high/", C + "what-type-of-cattle-is-used-for-beef/"],
  [C + "how-many-calves-can-a-cow-have/"]: [C + "when-is-calving-season-for-cows/", C + "when-does-a-cow-come-in-heat-after-calving/", C + "do-dairy-cows-produce-milk-without-having-a-calf/"],
  [C + "how-much-milk-replacer-to-feed-calves/"]: [C + "what-to-feed-calves-to-gain-weight/", C + "do-dairy-cows-produce-milk-without-having-a-calf/", C + "do-cows-mourn-their-calves/"],
  [C + "how-to-read-cattle-market-report/"]: [A + "how-to-sell-cattle-at-auction/", C + "cattle-price-forecast-2026/", C + "why-are-cattle-prices-so-high/"],
  [C + "how-to-start-a-beef-cattle-business/"]: [C + "when-is-calving-season-for-cows/", C + "what-to-feed-calves-to-gain-weight/", H + "where-buy-hay-bales/"],
  [C + "scours-in-calves/"]: [C + "how-much-milk-replacer-to-feed-calves/", C + "when-is-calving-season-for-cows/", C + "what-to-feed-calves-to-gain-weight/"],
  [C + "what-happens-to-dairy-cows-calves/"]: [C + "how-much-milk-replacer-to-feed-calves/", C + "do-dairy-cows-produce-milk-without-having-a-calf/", C + "class-3-milk-price/"],
  [C + "what-is-a-cull-cow/"]: [C + "when-does-a-cow-come-in-heat-after-calving/", C + "how-to-read-cattle-market-report/", C + "cattle-price-calculator/"],
  [C + "what-is-cattle-feeding/"]: [C + "what-to-feed-calves-to-gain-weight/", C + "how-are-kobe-beef-cattle-raised/", G + "how-many-bushels-of-corn-per-acre/"],
  [C + "what-is-grazing-cattle/"]: [C + "how-many-acres-per-cow-for-grazing/", S + "what-is-sheep-grazing/", H + "when-to-stop-feeding-hay-to-cattle/"],
  [C + "what-to-feed-calves-to-gain-weight/"]: [C + "how-much-milk-replacer-to-feed-calves/", C + "scours-in-calves/", C + "how-to-start-a-beef-cattle-business/"],
  [C + "what-type-of-cattle-is-used-for-beef/"]: [C + "how-are-kobe-beef-cattle-raised/", C + "how-many-beef-cattle-are-in-the-us/", C + "how-to-start-a-beef-cattle-business/"],
  [C + "when-does-a-cow-come-in-heat-after-calving/"]: [C + "when-is-calving-season-for-cows/", C + "do-cows-mourn-their-calves/", C + "do-dairy-cows-produce-milk-without-having-a-calf/"],
  [C + "when-is-calving-season-for-cows/"]: [C + "scours-in-calves/", C + "do-cows-mourn-their-calves/", C + "how-much-milk-replacer-to-feed-calves/"],
  [C + "when-to-wean-calves/"]: [C + "what-to-feed-calves-to-gain-weight/", C + "do-cows-mourn-their-calves/", C + "when-is-calving-season-for-cows/"],
  [C + "when-will-cattle-prices-go-down/"]: [C + "cattle-price-forecast-2026/", C + "why-are-cattle-prices-so-high/", C + "cattle-on-feed-report/"],
  [C + "why-are-cattle-prices-so-high/"]: [C + "cattle-price-forecast-2026/", S + "lamb-vs-goat-meat-price/", C + "cattle-price-calculator/"],
  [H + "alfalfa-hay-vs-pellets/"]: [H + "does-alfalfa-hay-cause-bloat/", H + "is-alfalfa-hay-good-for-horses/", H + "what-does-alfalfa-hay-look-like/"],
  [H + "alfalfa-vs-timothy-hay/"]: [H + "alfalfa-hay-vs-pellets/", H + "is-alfalfa-hay-good-for-horses/", H + "what-does-alfalfa-hay-look-like/"],
  [H + "can-goats-eat-alfalfa-hay/"]: [H + "does-alfalfa-hay-cause-bloat/", H + "alfalfa-hay-vs-pellets/", S + "how-much-does-a-goat-cost/"],
  [H + "difference-between-hay-and-straw/"]: [H + "what-are-hay-bales-used-for/", H + "how-to-make-hay/", H + "what-does-alfalfa-hay-look-like/"],
  [H + "do-cows-eat-hay/"]: [H + "when-to-stop-feeding-hay-to-cattle/", H + "how-many-bales-of-hay-per-cow-for-winter/", H + "does-alfalfa-hay-cause-bloat/"],
  [H + "does-alfalfa-hay-cause-bloat/"]: [H + "when-to-cut-alfalfa-for-hay/", H + "what-does-alfalfa-hay-look-like/", C + "what-is-grazing-cattle/"],
  [H + "how-big-is-a-bale-of-hay/"]: [H + "how-to-stack-bales-of-hay/", H + "how-many-bales-of-hay-in-a-ton/", H + "what-are-hay-bales-used-for/"],
  [H + "how-long-does-a-hay-bale-last/"]: [H + "how-to-stack-bales-of-hay/", H + "why-are-hay-bales-wrapped-in-plastic/", H + "how-many-bales-of-hay-per-cow-for-winter/"],
  [H + "how-many-bales-of-hay-in-a-ton/"]: [H + "how-much-hay-bales-cost/", H + "where-buy-hay-bales/", H + "how-many-bales-of-hay-per-cow-for-winter/"],
  [H + "how-many-bales-of-hay-per-acre/"]: [H + "when-to-cut-alfalfa-for-hay/", H + "how-to-plant-alfalfa-hay/", H + "how-to-grow-hay/"],
  [H + "how-many-bales-of-hay-per-cow-for-winter/"]: [H + "when-to-stop-feeding-hay-to-cattle/", H + "how-much-hay-bales-cost/", H + "where-buy-hay-bales/"],
  [H + "how-many-flakes-in-a-bale-of-hay/"]: [H + "is-alfalfa-hay-good-for-horses/", H + "alfalfa-hay-vs-pellets/", H + "how-much-hay-bales-cost/"],
  [H + "how-much-does-a-round-bale-of-hay-weigh/"]: [H + "how-many-bales-of-hay-in-a-ton/", H + "how-much-hay-bales-cost/", H + "why-are-hay-bales-wrapped-in-plastic/"],
  [H + "how-much-hay-bales-cost/"]: [H + "where-buy-hay-bales/", H + "how-long-does-a-hay-bale-last/", H + "what-are-hay-bales-used-for/"],
  [H + "how-to-grow-hay/"]: [H + "how-to-plant-alfalfa-hay/", H + "when-to-cut-alfalfa-for-hay/", F + "urea-fertilizer/"],
  [H + "how-to-make-hay/"]: [H + "when-to-cut-alfalfa-for-hay/", H + "how-to-stack-bales-of-hay/", H + "why-are-hay-bales-wrapped-in-plastic/"],
  [H + "how-to-plant-alfalfa-hay/"]: [H + "when-to-cut-alfalfa-for-hay/", H + "what-does-alfalfa-hay-look-like/", H + "does-alfalfa-hay-cause-bloat/"],
  [H + "how-to-stack-bales-of-hay/"]: [H + "what-are-hay-bales-used-for/", H + "why-are-hay-bales-wrapped-in-plastic/", H + "where-buy-hay-bales/"],
  [H + "is-alfalfa-hay-good-for-horses/"]: [H + "alfalfa-hay-vs-pellets/", H + "what-does-alfalfa-hay-look-like/", H + "does-alfalfa-hay-cause-bloat/"],
  [H + "what-are-hay-bales-used-for/"]: [H + "how-to-stack-bales-of-hay/", H + "how-long-does-a-hay-bale-last/", H + "how-much-hay-bales-cost/"],
  [H + "what-does-alfalfa-hay-look-like/"]: [H + "when-to-cut-alfalfa-for-hay/", H + "how-to-plant-alfalfa-hay/", H + "where-buy-hay-bales/"],
  [H + "when-to-cut-alfalfa-for-hay/"]: [H + "how-to-grow-hay/", H + "how-many-bales-of-hay-per-acre/", H + "how-to-stack-bales-of-hay/"],
  [H + "when-to-stop-feeding-hay-to-cattle/"]: [C + "what-is-grazing-cattle/", H + "how-much-hay-bales-cost/", C + "when-is-calving-season-for-cows/"],
  [H + "where-buy-hay-bales/"]: [H + "how-much-hay-bales-cost/", H + "what-does-alfalfa-hay-look-like/", H + "why-are-hay-bales-wrapped-in-plastic/"],
  [H + "why-are-hay-bales-wrapped-in-plastic/"]: [H + "how-to-make-hay/", H + "how-to-stack-bales-of-hay/", H + "what-are-hay-bales-used-for/"],
  [H + "why-do-hay-bales-catch-fire-when-wet/"]: [H + "how-to-stack-bales-of-hay/", H + "when-to-cut-alfalfa-for-hay/", H + "why-are-hay-bales-wrapped-in-plastic/"],
  [A + "how-do-cattle-auctions-work/"]: [A + "how-to-sell-cattle-at-auction/", A + "cattle-auctioneer/", C + "how-to-read-cattle-market-report/"],
  [S + "lamb-vs-goat-meat-price/"]: [S + "lamb-price-per-pound/", S + "how-much-does-a-goat-cost/", H + "can-goats-eat-alfalfa-hay/"],
  [S + "what-is-sheep-grazing/"]: [S + "how-much-does-a-goat-cost/", C + "how-many-acres-per-cow-for-grazing/", H + "does-alfalfa-hay-cause-bloat/"],
};

const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const li = (u, t) => `<li><a href="${u}">${t}</a></li>`;
const guide = (u) => { const g = isOpen(u) && CONTENT[u]; return g ? li(u, esc(g.h1.replace(/<[^>]+>/g, ""))) : ""; };
const list = (items) => `<ul class="rel">${items.join("")}</ul>`;

// Each guide topic: its category page and the price page it supports.
const TOPIC = {
  [C]: ["All cattle guides", "/cattle-prices/", "Feeder cattle prices by state"],
  [H]: ["All hay guides", "/hay-prices/", "Hay prices by state"],
  [A]: ["All livestock auction guides", "/livestock-auctions/", "Livestock auction reports"],
  [S]: ["All sheep and goat guides", "/sheep-goat-prices/", "Sheep and goat prices"],
  [G]: ["All grain guides", "/grain-prices/", "Grain prices by state"],
  [W]: ["All soil and weather guides", "/grain-prices/", "Grain prices by state"],
  [F]: ["All farm cost guides", "/grain-prices/", "Grain prices by state"],
};
// Guides listed on each price hub, after links to their category pages.
// Between them they cover the guides that no state or barn page picks.
const HUB_GUIDES = {
  hub_cattle: [[C], [C + "when-to-wean-calves/", C + "how-many-calves-can-a-cow-have/", C + "how-much-milk-replacer-to-feed-calves/", C + "do-cows-mourn-their-calves/", C + "how-are-kobe-beef-cattle-raised/", C + "do-dairy-cows-produce-milk-without-having-a-calf/", C + "class-3-milk-price/", C + "gallon-of-milk-price/"]],
  hub_hay: [[H], [H + "how-much-hay-bales-cost/", H + "how-big-is-a-bale-of-hay/", H + "how-many-bales-of-hay-per-acre/", H + "how-many-flakes-in-a-bale-of-hay/", H + "do-cows-eat-hay/", H + "how-to-make-hay/"]],
  hub_alfalfa: [[H], [H + "alfalfa-vs-timothy-hay/", H + "when-to-cut-alfalfa-for-hay/", H + "what-does-alfalfa-hay-look-like/"]],
  hub_auctions: [[A], [A + "how-do-cattle-auctions-work/", A + "how-to-sell-cattle-at-auction/", A + "online-cattle-auctions/", A + "cattle-auctioneer/", C + "how-to-read-cattle-market-report/", C + "what-is-a-cull-cow/"]],
  hub_near: [[A], [A + "how-do-cattle-auctions-work/", A + "how-to-sell-cattle-at-auction/", C + "cattle-price-calculator/"]],
  hub_goat: [[S], [S + "how-much-does-a-goat-cost/", S + "lamb-price-per-pound/", S + "lamb-vs-goat-meat-price/", S + "what-is-sheep-grazing/"]],
  hub_goats: [[S], [S + "how-much-does-a-goat-cost/", S + "lamb-vs-goat-meat-price/", H + "can-goats-eat-alfalfa-hay/"]],
  hub_sheep: [[S], [S + "lamb-price-per-pound/", S + "lamb-vs-goat-meat-price/", S + "what-is-sheep-grazing/"]],
  hub_grain: [[G, W, F], [G + "what-is-a-grain-elevator/", G + "how-is-rice-harvested/", G + "how-are-peanuts-harvested/", G + "when-is-cotton-harvested/", W + "types-of-soil/", W + "average-rainfall-by-state/", W + "what-is-a-drought/", F + "farmland-prices-per-acre/", F + "what-is-crop-insurance/"]],
  hub_corn: [[G, F], [G + "corn-price-forecast/", G + "how-many-bushels-of-corn-per-acre/", G + "corn-yield-calculator/", G + "when-to-harvest-corn/", W + "soil-temperature-for-planting/", F + "cost-to-plant-an-acre-of-corn/", F + "fertilizer-prices/"]],
  hub_soybean: [[G, W], [G + "how-many-bushels-of-soybeans-per-acre/", G + "seeding-rate-calculator/", W + "how-to-measure-soil-moisture/", G + "what-is-a-combine-harvester/"]],
  hub_wheat: [[G, F], [G + "how-is-wheat-harvested/", F + "what-is-fertilizer-made-of/", F + "urea-fertilizer/"]],
};

// Related guides at the end of a guide (skipped for hubs and trust pages).
export function nextGuides(path) {
  // While guides are still going out, fill up with open ones on the same topic.
  const own = Object.keys(TOPIC).find((t) => path.startsWith(t));
  const next = NEXT[path] ? [...NEXT[path], ...Object.keys(CONTENT).filter((u) => u !== path && u !== own && own && u.startsWith(own))] : [];
  const items = [...new Set(next)].filter((u) => isOpen(u)).slice(0, 3).map(guide).filter(Boolean);
  const topic = Object.keys(TOPIC).find((t) => path !== t && path.startsWith(t));
  if (NEXT[path] && topic) items.push(li(topic, TOPIC[topic][0]), li(TOPIC[topic][1], TOPIC[topic][2]));
  return items.length ? list(items) : "";
}

const HUB = {
  barn: ["/livestock-auctions/", "All livestock auction reports"],
  hub_astate: ["/livestock-auctions/", "All livestock auction reports"],
  state_cattle: ["/cattle-prices/", "Feeder cattle prices by state"],
  state_hay: ["/hay-prices/", "Hay prices by state"],
  hay_auction: ["/hay-prices/", "Hay prices by state"],
  state_grain: ["/grain-prices/", "Grain prices by state"],
};
const SAME_STATE = [["/cattle-prices/", "cattle prices"], ["/livestock-auctions/", "livestock auctions"], ["/hay-prices/", "hay prices"], ["/grain-prices/", "grain prices"]];

// Which of a state's four possible pages exist (four key lookups).
export async function statePaths(env, slug) {
  const c = SAME_STATE.map(([base]) => `${base}${slug}/`);
  const { results } = await env.DB.prepare("SELECT path FROM pages WHERE html IS NOT NULL AND path IN (?,?,?,?)").bind(...c).all();
  return new Set(results.map((r) => r.path));
}

const VIDEO = "/livestock-auctions/superior-livestock-auction/";
const SOIL_SLUGS = new Set(Object.keys(SOILS).map((c) => ST[c].slug));

// Block for a data page: same-state pages, the hub, then three guides.
// `paths` is the set of pages that exist; `blocks` is searched so a page the
// text already links to is not listed twice.
export function relatedBlock({ path, kind, state, slug, paths, sheep, blocks }) {
  const seen = blocks.filter((b) => b && b[2]).map((b) => b[2]).join("");
  const fresh = (u) => u !== path && !seen.includes(`href="${u}"`);
  const items = [];
  for (const [base, what] of slug ? SAME_STATE : []) {
    const u = `${base}${slug}/`;
    if (paths.has(u) && fresh(u)) items.push(li(u, `${esc(state)} ${what}`));
  }
  // Every state has both weather pages.
  if (slug) items.push(li(`/drought-monitor/${slug}/`, `${esc(state)} drought map`), ...(kind !== "barn" ? [li(`/rainfall-totals/${slug}/`, `${esc(state)} rainfall totals`)] : []), ...(/hay|grain/.test(kind) && SOIL_SLUGS.has(slug) ? [li(`/soil-temperature/${slug}/`, `${esc(state)} soil temperature`)] : []));
  if (/hub_astate|hub_near|hub_cattle|state_cattle/.test(kind) && fresh(VIDEO)) items.push(li(VIDEO, "Superior Livestock video auction prices"));
  if (kind !== "barn" && fresh("/states/")) items.push(li("/states/", "All prices and weather by state"));
  if (HUB[kind] && fresh(HUB[kind][0])) items.push(li(...HUB[kind]));
  if (HUB_GUIDES[kind]) {
    const [cats, guides] = HUB_GUIDES[kind];
    items.push(...cats.filter((t) => fresh(t) && isOpen(t)).map((t) => li(t, TOPIC[t][0])), ...guides.filter(fresh).map(guide).filter(Boolean));
    return ["related", "Guides that go with these prices", list(items)];
  }
  const pools = sheep ? SHEEP : /hay/.test(kind) ? HAY : /grain|corn|soybean|wheat/.test(kind) ? GRAIN : CATTLE;
  const picked = new Set();
  let h = hash(path);
  for (const pool of pools) {
    const open = pool.filter((u) => fresh(u) && isOpen(u));
    if (open.length) picked.add(open[h % open.length]);
    h = Math.floor(h / 7);
  }
  for (const u of pools.flat()) if (picked.size < 3 && fresh(u) && isOpen(u)) picked.add(u);
  items.push(...[...picked].map(guide));
  const title = state ? `More ${esc(state)} prices and guides` : "Related prices and guides";
  return ["related", title, list(items)];
}

// Put the block just before the sources.
export function addRelated(blocks, opts) {
  const b = relatedBlock({ ...opts, blocks });
  const i = blocks.findIndex((x) => x && x[0] === "sources");
  blocks.splice(i >= 0 ? i : blocks.length, 0, b);
}
