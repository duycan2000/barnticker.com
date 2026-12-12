# BarnTicker image rules (DUY, 2026-12-12)

DUY's ask, his words: "mỗi trang mỗi bài blog phải có ít nhất 3 ảnh liên quan (tìm nguồn trên internet) và optimize ảnh theo rankmath để rank google". Applies to every page and blog post, now and in the future.

## Count
- At least 3 relevant images on every page (data pages, hubs, barn pages, trust pages) and every blog post.
- Relevant means it shows the page's real subject (that state, that barn or region, that livestock or hay type). No generic filler.

## Sources (must be legal to reuse)
- Prefer public domain: USDA / USDA ARS / NRCS / Flickr USDA (US government works), state ag departments marked public domain.
- Otherwise Wikimedia Commons, Unsplash, Pexels, Pixabay or CC BY / CC BY-SA with the license checked on the image's own page.
- Never use images from competitor sites, auction barn sites or Google Images without a clear reuse license.
- Record source URL, author, license for each image (credits file or caption). Give attribution where the license asks for it.
- For a named barn or place, check that the photo really shows that place; otherwise use a generic but correct regional or livestock photo and don't caption it as the barn.

## Rank Math style optimization
- File name: lowercase, hyphens, descriptive with the page keyword (e.g. `texas-feeder-cattle-auction.webp`), never IMG_1234.
- Alt text: describes the image in plain words and includes the focus keyword naturally once on at least one image; no keyword stuffing.
- Title attribute and a short caption where useful.
- Format WebP (or AVIF), compressed, resized to display size (hero max ~1600px wide, inline ~800px); target under ~150 KB each.
- Always set width and height (no layout shift); `loading="lazy"` on all except the first/hero image, hero gets `fetchpriority="high"`.
- Responsive `srcset`/`sizes` where possible.
- Add ImageObject in the page JSON-LD (primary image of the page also as og:image / twitter:image, 1200x630).
- Include images in the image sitemap.
- Host images on the site itself (Cloudflare static assets), not hotlinked.
