// Page images. Rules: docs/IMAGE-RULES.md. Every page gets 3 licensed,
// self-hosted WebP photos with alt text, width/height, lazy loading after
// the first, ImageObject JSON-LD and og:image. Photos are generic livestock,
// hay or grain scenes; captions never claim a photo shows the barn on the page.

import { IMG } from "./images-data.js";

const DOM = "https://barnticker.com";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const POOL = {};
for (const [slug, v] of Object.entries(IMG)) (POOL[v.topic] = POOL[v.topic] || []).push(slug);

// Photos tied to a region only go on pages in or near that region.
const REGION = {
  "longhorn-cattle-texas": ["TX", "OK", "NM"],
  "feeder-cattle-feedlot-texas": ["TX", "OK", "NM", "KS", "CO"],
  "round-bales-bermuda-hay": ["TX", "OK", "AR", "LA", "MS", "AL", "GA"],
  "round-hay-bales-for-sale": ["TX", "OK", "AR", "LA", "MS", "AL", "GA"],
  "hereford-heifers-pasture": null,
};

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function fromPool(topic, seed, st, taken) {
  const list = (POOL[topic] || []).filter((s) => !taken.includes(s) && (!REGION[s] || (st && REGION[s].includes(st))));
  if (!list.length) return null;
  return list[hash(seed + topic + taken.length) % list.length];
}

const FIXED = {
  home: ["cattle-auction-sale-ring", "usda-market-news-reporter", "round-hay-bales-for-sale"],
  video: ["rancher-moving-cattle", "feeder-cattle-in-pen", "beef-cattle-feedlot"],
  hub_auctions: ["cattle-auction-sale-ring", "sale-barn-cattle-pens", "cattle-auction-bidding"],
  hub_cattle: ["hereford-heifers-pasture", "feeder-cattle-in-pen", "beef-cattle-feedlot"],
  hub_hay: ["baling-round-hay-bales", "small-square-hay-bales", "hay-field-round-bales"],
  hub_alfalfa: ["alfalfa-hay-windrows", "swathing-alfalfa-hay", "alfalfa-field-cutting"],
  hub_goat: ["boer-goats-pasture", "meat-goats-grazing", "sheep-grazing-montana"],
  hub_goats: ["boer-goat-doe", "pygmy-goat", "meat-goats-grazing"],
  hub_sheep: ["dorper-sheep-pasture", "sheep-flock-idaho", "sheep-grazing-montana"],
  hub_states: ["beef-heifers-rangeland", "feeder-calves-at-auction", "loading-small-square-bales"],
  hub_grain: ["grain-elevator-nebraska", "corn-belt-contour-rows", "soybeans-close-up"],
  hub_corn: ["corn-field-fertilizer", "farm-grain-bins", "corn-belt-contour-rows"],
  hub_soybean: ["soybean-field-harvest", "soybeans-close-up", "country-grain-elevator"],
  hub_wheat: ["wheat-harvest-combine", "grain-elevator-kansas", "country-grain-elevator"],
  hub_near: ["livestock-auction-buyers", "cattle-in-auction-ring", "feeder-calves-at-auction"],
};
// Grain pages of states with their own photos, or where wheat leads.
const GRAIN_PICK = {
  KS: ["grain-elevator-kansas", "wheat-harvest-combine", "country-grain-elevator"],
  NE: ["grain-elevator-nebraska", "farm-grain-bins", "corn-belt-contour-rows"],
  ND: ["wheat-harvest-combine", "soybean-field-harvest", "farm-grain-bins"],
  SD: ["farm-grain-bins", "wheat-harvest-combine", "soybeans-close-up"],
  IA: ["corn-field-fertilizer", "corn-belt-contour-rows", "soybeans-close-up"],
};
const TOPICS = {
  barn: ["auction", "auction", "cattle"],
  barn_sg: ["goat", "goat", "goat"],
  state_cattle: ["cattle", "auction", "cattle"],
  state_hay: ["hay", "alfalfa", "hay"],
  hay_auction: ["hay", "hay", "alfalfa"],
  hub_astate: ["auction", "cattle", "auction"],
  state_grain: ["grain", "corn", "soy"],
};
// Weather pages: every state gets three of these, one from each list.
const WEATHER = {
  drought: [["drought-cracked-soil", "dry-creek-bed-kansas"], ["dry-stock-pond-ranch", "drought-stressed-corn"], ["drought-stressed-corn", "dry-stock-pond-ranch", "drought-cracked-soil", "dry-creek-bed-kansas"]],
  soil: [["soil-thermometer-dial", "soil-temperature-probe"], ["soil-clods-in-hand", "soil-in-hands", "soil-profile-pit"], ["corn-planter-in-field", "soybean-planter-no-till", "corn-belt-contour-rows", "corn-field-fertilizer"]],
  rain: [["rancher-rain-gauge", "tipping-bucket-rain-gauge", "rain-over-kansas-highway"], ["rain-clouds-over-grassland", "supercell-storm-kansas", "rain-over-kansas-highway"], ["cow-rain-puddles-montana", "corn-plant-flooded-river", "home-rain-gauge"]],
};

// Three photo slugs for a page, stable across renders.
export function pickImages(kind, path, st) {
  if (FIXED[kind]) return FIXED[kind];
  if (kind === "state_grain" && GRAIN_PICK[st]) return GRAIN_PICK[st];
  const lists = WEATHER[kind.replace("hub_", "").replace("_city", "")];
  if (lists) {
    const pick = [];
    lists.forEach((l, i) => { const open = l.filter((x) => IMG[x] && !pick.includes(x)); pick.push(open[hash(path + i) % open.length]); });
    return pick;
  }
  const topics = TOPICS[kind] || ["auction", "cattle", "hay"];
  const out = [];
  for (const t of topics) {
    const s = fromPool(t, path, st, out) || fromPool("auction", path, st, out);
    if (s) out.push(s);
  }
  return out;
}

// kw: the page's focus keyword, used once in the first photo's alt text.
export function imageSet(kind, path, st, kw) {
  return pickImages(kind, path, st).map((slug, i) => {
    const v = IMG[slug];
    const alt = i === 0 && kw ? `${kw[0].toUpperCase() + kw.slice(1)}: ${v.alt[0].toLowerCase() + v.alt.slice(1)}` : v.alt;
    return { ...v, slug, alt };
  });
}

function credit(v) {
  return `Photo: <a href="${esc(v.src)}" rel="nofollow noopener">${esc(v.by)}</a>, ${v.lic === "CC0" ? "CC0" : /^CC BY/.test(v.lic) ? `<a href="${esc(v.licUrl)}" rel="nofollow noopener">${esc(v.lic)}</a>` : "public domain"}`;
}

export function figure(im, { hero = false, cls = "pfig" } = {}) {
  const [lg, lw, lh] = im.lg, [sm, sw] = im.sm;
  if (im.portrait) return `<figure class="pfig pfig-person"><img src="/img/${sm}" srcset="/img/${sm} ${sw}w, /img/${lg} ${lw}w" sizes="260px" width="${lw}" height="${lh}" alt="${esc(im.alt)}" title="${esc(im.cap)}" fetchpriority="high" decoding="async"><figcaption>${esc(im.cap)}</figcaption></figure>`;
  const load = hero ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"';
  const sizes = hero ? "(min-width: 1200px) 1140px, 100vw" : "(min-width: 1100px) 760px, 100vw";
  return `<figure class="${cls}${hero ? " pfig-hero" : ""}"><img src="/img/${sm}" srcset="/img/${sm} ${sw}w, /img/${lg} ${lw}w" sizes="${sizes}" width="${lw}" height="${lh}" alt="${esc(im.alt)}" title="${esc(im.cap)}" ${load}><figcaption>${esc(im.cap)}. <span>${credit(im)}</span></figcaption></figure>`;
}

export function imagesLd(path, imgs) {
  return imgs.map((im, i) => im.portrait ? { "@type": "ImageObject", "@id": `${DOM}${path}#img${i + 1}`, contentUrl: `${DOM}/img/${im.lg[0]}`, width: im.lg[1], height: im.lg[2], caption: im.cap, description: im.alt } : ({
    "@type": "ImageObject",
    "@id": `${DOM}${path}#img${i + 1}`,
    contentUrl: `${DOM}/img/${im.lg[0]}`,
    width: im.lg[1],
    height: im.lg[2],
    caption: im.cap,
    description: im.alt,
    creditText: im.by,
    creator: { "@type": "Organization", name: im.by },
    license: im.licUrl,
    acquireLicensePage: im.src,
  }));
}

export function ogTags(im) {
  if (!im) return "";
  return `<meta property="og:image" content="${DOM}/img/${im.og[0]}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(im.alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${DOM}/img/${im.og[0]}">`;
}

// Hero photo goes at the end of the page header; the other two go before
// the 3rd and 6th content sections (or at the end if the page is short).
export function placeImages(body, imgs) {
  if (!imgs || !imgs.length) return body;
  let out = body;
  const hdr = out.indexOf("</div></header>");
  if (hdr >= 0) out = out.slice(0, hdr) + "\n " + figure(imgs[0], { hero: true }) + "\n" + out.slice(hdr);
  const rest = imgs.slice(1);
  const marks = [];
  const re = /<section class="blk"/g;
  let m;
  while ((m = re.exec(out))) marks.push(m.index);
  const at = [marks[2], marks[5]];
  // insert from the end so earlier offsets stay valid
  const ins = rest.map((im, i) => [at[i], im]).sort((a, b) => (b[0] ?? Infinity) - (a[0] ?? Infinity));
  for (const [pos, im] of ins) {
    const f = figure(im) + "\n";
    if (pos == null) {
      const end = out.lastIndexOf("\n </div>\n</div>");
      out = end >= 0 ? out.slice(0, end) + "\n" + f + out.slice(end) : out + f;
    } else out = out.slice(0, pos) + f + out.slice(pos);
  }
  return out;
}

export function imageSitemap(entries) {
  const urls = entries.map(({ path, imgs }) => ` <url><loc>${DOM}${path}</loc>${imgs.map((s) => `<image:image><image:loc>${DOM}/img/${IMG[s] ? IMG[s].lg[0] : s}</image:loc></image:image>`).join("")}</url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join("\n")}\n</urlset>\n`;
}

// Fixed photos chosen by the writer for a content page (slugs from images-data.js).
export function imagesFor(slugs, kw) {
  return (slugs || []).filter((s) => IMG[s]).map((slug, i) => {
    const v = IMG[slug];
    const k = kw ? (kw[0].toUpperCase() + kw.slice(1)).replace(/barnticker/gi, "BarnTicker").replace(/\busda\b/gi, "USDA") : "";
    const alt = i === 0 && k ? `${k}: ${v.alt[0].toLowerCase() + v.alt.slice(1)}` : v.alt;
    return { ...v, slug, alt };
  });
}
