# HANDOVER – BarnTicker (barnticker.com) cho Claude Desktop

Viết ngày 16/12/2026 (khoảng 07:40 giờ Việt Nam, 00:40 UTC). Người viết: Claude, phiên cuối trong app Claude Duet.
Người đọc: một phiên Claude mới trong Claude Desktop, chưa từng thấy dự án này. File này phải đủ để làm tiếp mà không cần hỏi lại DUY.

Quy ước trong file:
- **[DUY quyết]** = bước cần DUY đồng ý trước khi làm.
- **[Chưa kiểm]** = mình chưa tự kiểm được, cần kiểm lại trước khi dựa vào.
- Giờ ghi theo UTC, kèm giờ Việt Nam (VN = UTC+7) khi cần.
- Số liệu trong file được đối chiếu với repo (commit 45c4b57, 15/12 19:33 UTC) và D1 lúc 00:35 UTC 16/12. Chỗ hai nguồn lệch nhau có ghi rõ.

---

## 0. Tóm tắt 30 giây

- **BarnTicker** là site dữ liệu nông nghiệp Mỹ: giá bò ở các phiên chợ đấu giá (sale barn), giá bò theo bang, giá cỏ khô (hay) theo bang và chợ đấu giá cỏ, giá cừu dê. Toàn bộ số liệu lấy từ **USDA AMS Market News (MyMarketNews API)**.
- Kiến trúc: **1 Cloudflare Worker tên `barnticker`** + **D1 `barnticker`** + cron 5 lần/ngày. Cron gọi API USDA, lưu báo cáo vào D1, dựng sẵn HTML từng trang vào bảng `pages`. Mỗi lượt xem trang = 1 lần đọc D1, cache edge 30 phút.
- Code: **github.com/duycan2000/barnticker.com** (nhánh `main`). Cloudflare Workers Builds tự deploy mỗi lần push lên `main` (không dùng GitHub Actions).
- Đang chạy tại **https://barnticker.duy-phunghoang.workers.dev**, **vẫn noindex**. DUY nói rõ 15/12: **"Chưa ra mắt"**. Chưa mua domain barnticker.com.
- Hiện có **164 trang đã dựng** trong D1, thêm **21 trang** (14 giá cỏ theo bang + 7 chợ cỏ) đang chờ cron lấy dữ liệu lần đầu, dự kiến xong ở lượt cron 04:20 UTC 16/12 (11:20 VN).
- Việc ngay: kiểm các trang mới lúc **11:30 VN ngày 16/12** (ảnh, Rank Math, tên bang của Rushville), và chờ DUY trả lời câu hỏi Arkansas 43 hay 35 con/trại.

---

## 1. Mục tiêu và ngách

- Ngách: dữ liệu thị trường chăn nuôi Mỹ cho người chăn nuôi, người mua bán bò và cỏ khô. Từ khóa chính kiểu "cattle prices", "feeder cattle prices", "<town> livestock auction", "hay prices <state>", "alfalfa hay prices", "livestock auction near me".
- Dự án gốc: **[A06] Agriculture Niche** (một project khác của DUY trong Claude). Ở đó đã có nghiên cứu từ khóa, kế hoạch trang, kế hoạch 558 bài viết, internal link. Xem mục 12.
- Chiến lược SEO (Doc "Quy trình SEO cho [A06]", rút từ dự án [A01] Laketrack): chỉ cho Google index trang qua được cổng dữ liệu và nội dung, phát hành đợt đầu khoảng 50 trang, chỉ mở đợt tiếp khi ≥ 70% trang đã được index. Link Doc: https://claude.ai/artifact/XZfLs5b8aYZC789Fk8EVML
- MVP DUY chọn ngày 12/12: **phương án A, gia súc + cỏ khô**, chỉ dùng USDA AMS. Doc "Đề xuất MVP cho [A06] Agriculture Data Hub": https://claude.ai/artifact/67GwtsXDjiAdSKFMpQAvrj
- Site đã vượt xa MVP 50 trang (xem mục 8).

---

## 2. Quy tắc của DUY (giữ nguyên lời DUY khi có)

1. **Ảnh** (12/12): "mỗi trang mỗi bài blog phải có ít nhất 3 ảnh liên quan (tìm nguồn trên internet) và optimize ảnh theo rankmath để rank google". Áp dụng cho mọi trang và bài sau này. Chi tiết: `docs/IMAGE-RULES.md` (repo) và `/mnt/project-files/agri-template/IMAGE-RULES.md`. Tóm tắt: ≥ 3 ảnh đúng chủ đề, nguồn hợp pháp (ưu tiên public domain USDA/NRCS, Wikimedia Commons có license rõ), tên file có từ khóa, alt có focus keyword ở 1 ảnh, WebP ≤ ~150 KB, có width/height, lazy trừ ảnh hero, srcset, ImageObject JSON-LD, og:image 1200×630, có trong image sitemap, host trên chính site.
2. **Hạ tầng** (12/12): "không dùng github action. Dùng cloudflare worker vì mình có gói 5 usd. tuy nhiên phải tối ưu vì mình có nhiều website khác trên cloudflare và chạy tech stack tương tự". Nghĩa là: không GitHub Actions; job định kỳ chạy bằng Workers cron trên gói Workers Paid $5 **dùng chung với nhiều site khác** của DUY; giữ CPU, số request, số lần đọc/ghi D1 và KV ở mức thấp. GitHub chỉ giữ code.
3. **Nền sáng là mặc định** (12/12), có nút chuyển sang tối. Chỉ lưu lựa chọn khi người dùng bấm (localStorage key `adh-theme`).
4. **Chống thin content**: DUY nhiều lần yêu cầu thêm phần để trang không mỏng ("Trang chợ đấu giá thêm section để chống thin content. Hãy nghiên cứu đối thủ", "Thêm cho chợ cỏ", "Viết thêm"). Nội dung phải có nguồn, viết như người thật, không bịa số liệu, người, câu trích dẫn.
5. **Chưa ra mắt** (15/12, lời DUY: "Chưa ra mắt"): site giữ noindex, không làm bước ra mắt nào khi DUY chưa nói.
6. **Domain**: DUY tự mua barnticker.com ở bước cuối. Không bao giờ tự mua.
7. **Tác giả**: DUY chọn tên tác giả "Nhóm biên tập BarnTicker" → trang `/authors/barnticker-editorial-team/` (schema Organization). Từ 26/12/2026 DUY đứng tên thật là Founder & Publisher: trang `/authors/duy-phung/` (schema Person).
8. DUY thích câu trả lời **ngắn, thẳng, có việc cụ thể**, viết tiếng Việt.

Quy tắc an toàn khi làm tiếp:
- Secret **`AMS_API_KEY`** đã được DUY đặt làm Worker secret. **Không bao giờ đọc, in, log, copy giá trị của nó**, kể cả vào `.dev.vars` hay ghi chú.
- Không đăng ký tài khoản, không mua gì, không chấp nhận điều khoản thay DUY.

---

## 3. Thương hiệu, logo, thiết kế

- Tên: **BarnTicker**, domain dự kiến **barnticker.com** (chưa mua, chưa kiểm còn trống hay không **[Chưa kiểm]**).
- Logo: **thẻ tai bò màu vàng có chữ "BT"** + chữ "BarnTicker" font **Chivo 800**. DUY chọn 12/12.
  - File cuối: `public/logo/barnticker-logo-light.svg`, `barnticker-logo-dark.svg`, `favicon-final.svg` (repo); bản sao trong `/mnt/project-files/agri-template/logo/final/`. Trang so sánh 5 phương án: https://claude.ai/artifact/64z9tZqkjErvmCBaAip4Hs
- Moodboard: DUY chọn hướng **"04 Elevator Board"** (bảng giá kiểu thang máy ngũ cốc).
- Font: **Big Shoulders Display** 700/800 cho H1/H2, **Chivo** cho chữ thường, **Chivo Mono** cho số (Google Fonts, miễn phí).
- Màu: nền sáng giấy `#F2EDE0`, nền tối `#121310`, màu nhấn hổ phách (chữ nhấn trên nền sáng `#8A4F00`), tông rơm (`--straw`) chỉ dùng cho cột/biểu đồ cỏ khô.
- Mẫu đã duyệt (12/12, DUY: "Ổn rồi" và duyệt cả bộ): trang chủ https://claude.ai/artifact/7hGdVY7B4GVNKMuiLZ1A1T và 16 template trang con có mục lục dính bên trái (sticky TOC) https://claude.ai/artifact/NNK1hqTupRREgRJ75oQxeC : 4 hub, giá bò theo bang, giá cỏ theo bang, sale barn, chợ cỏ, trang blog, chuyên mục blog, bài viết, about, our data, tác giả, liên hệ, privacy.
- Nguồn thiết kế (Python sinh HTML, không deploy): `design/templates-src/` trong repo, bản sao `/mnt/project-files/agri-template/templates-src/`. HTML mẫu: `design/templates/`. CSS và JS thật đang chạy: `public/css/home.css`, `public/css/inner.css`, `public/js/site.js`.
- Trang sale barn chỉ dùng dữ liệu AMS: ngày phiên lấy từ ngày báo cáo, vị trí = tên + thị trấn như AMS ghi, link tới báo cáo USDA. **Không** đăng địa chỉ, số điện thoại, giờ mở cửa của chợ.

---

## 4. Kiến trúc

### 4.1 Tổng quan

```
USDA MyMarketNews API (marsapi.ams.usda.gov/services/v1.2, Basic auth = AMS_API_KEY)
        │  cron 5 lần/ngày
        ▼
Worker "barnticker" (src/index.js → scheduled)
  1. refreshCatalog: danh mục báo cáo AMS, làm mới mỗi 7 ngày → bảng catalog
  2. fetchDueSources: tối đa 18 nguồn/lượt, chỉ nguồn "đến hạn" → bảng reports
  3. renderPages: dựng HTML trang bẩn (dirty) → bảng pages (tối đa 60 trang lá/lượt)
        ▼
D1 "barnticker"  ◄── fetch(): mỗi lượt xem = 1 SELECT html FROM pages WHERE path=?
        ▼
Trình duyệt (cache-control: public, max-age=300, s-maxage=1800)
```

- File tĩnh trong `public/` (CSS, JS, ảnh, logo, robots.txt, 404.html, _headers) được Cloudflare phục vụ trước, **không chạy Worker**, không tốn request Worker.
- Trang dữ liệu, hub, trang chủ, bài viết, trang tin cậy, `/image-sitemap.xml` đều nằm trong bảng `pages` của D1.

### 4.2 `wrangler.jsonc` (đang dùng)

- `name: barnticker`, `main: src/index.js`, `compatibility_date: 2026-12-01`
- `assets.directory: ./public`, `html_handling: auto-trailing-slash`, `not_found_handling: none`
- D1 binding `DB` → `barnticker`, id `b1e26804-6db2-45da-81fc-e76c989700b7`
- **Cron: `"20 0,2,4,14,22 * * *"` (UTC)** = 05:20, 07:20, 09:20, 11:20, 21:20 giờ VN. Canh giờ USDA ra báo cáo phiên (chiều tối giờ Central Mỹ) và báo cáo tuần (sáng).
- `workers_dev: true`, `preview_urls: false`, `observability.enabled: false`

### 4.3 Deploy

- Cloudflare **Workers Builds** nối với repo, nhánh `main`. Build command: không có. Deploy command: `npx wrangler deploy`. Preview builds tắt.
- **Push lên `main` = deploy production.** Không có GitHub Actions và không được thêm.
- Repo không có `package.json`; wrangler chạy qua `npx`.

### 4.4 Bảng D1

| Bảng | Cột chính | Ghi chú |
|---|---|---|
| `catalog` | slug_id (PK), slug_name, report_title, markets, market_types, offices, published_date, raw, updated_at | 1.053 báo cáo AMS, cập nhật lần cuối 12/12 17:30 UTC (làm mới mỗi 7 ngày) |
| `sources` | slug_id (PK), page, label, kind, active, min_hours, last_fetch, last_status, last_report_date, gap_days | Mỗi dòng = 1 báo cáo AMS gắn với 1 trang. 123 dòng |
| `reports` | (slug_id, report_date, section) PK, body, fetched_at | body nén dạng `{h, c, r}` (cột chung, cột thay đổi, hàng). 1.292 dòng |
| `runs` | id, started_at, cron, note | Nhật ký mỗi lượt cron. 36 lượt tới 00:21 UTC 16/12 |
| `pages` | path (PK), html, meta (JSON, có `imgs`), kind, updated_at, dirty | HTML dựng sẵn |

Kích thước D1 khoảng 28,8 MB (16/12).

### 4.5 Quy tắc "đến hạn" của một nguồn (`fetchDueSources`)

Một nguồn được gọi USDA khi:
- chưa từng lấy (`last_fetch IS NULL`), **hoặc**
- đã qua `min_hours` giờ kể từ lần lấy trước **và** hôm nay ≥ `last_report_date + gap_days`, **hoặc**
- đã 7 ngày chưa lấy (lấy lại an toàn để bắt USDA sửa số).

Nguồn chưa lấy bao giờ được ưu tiên trước. Lần đầu lấy 98 ngày lịch sử, các lần sau 15 ngày (giá ngũ cốc hằng ngày: 6 ngày, được lấy trước). Giới hạn **18 nguồn/lượt** để mỗi lượt ngắn và rẻ.

Giá trị đang dùng (D1 16/12): mọi nguồn `min_hours = 4`; `gap_days` = 5 (barn, chợ cỏ hằng tuần), 7 (một số barn, chợ cỏ, 16 bang bò mới), 10 (11 bang bò cũ), 12 (cỏ trực tiếp 2 tuần/lần), 18 và 35 (cỏ trực tiếp ra thưa).

### 4.6 Cách dựng trang (`src/pages.js` → `renderPages`)

1. Trang có nguồn vừa có báo cáo mới → `dirty = 1`. Trang có dữ liệu mà chưa dựng → thêm vào `pages` với `dirty = 1`.
2. Dựng tối đa 60 trang lá bẩn (barn, state_cattle, state_hay, hay_auction).
3. Nếu có trang nào được dựng: dựng lại **cả 12 hub**, trang chủ, **toàn bộ trang nội dung** (bài viết, blog, trang tin cậy, vì chúng chèn số từ D1 qua `{{token}}`), rồi `/image-sitemap.xml`.
4. Lỗi dựng một trang được ghi vào `meta.error` và lượt sau bỏ qua (dirty = 0).

Muốn dựng lại một trang: `UPDATE pages SET dirty = 1 WHERE path = '...'`, lượt cron tới sẽ dựng. Muốn dựng lại tất cả hub + bài viết: đánh dirty 1 trang lá bất kỳ (các phiên trước hay dùng `/cattle-prices/texas/`).

Trang nội dung chưa có trong D1 được dựng ngay lần đầu có người mở (`servePage` → `renderContentPath`).

### 4.7 Loại trang và URL

| Loại (`kind`) | Mẫu URL | Hàm dựng |
|---|---|---|
| barn | `/livestock-auctions/<state>/<town>/` | `renderBarn` |
| state_cattle | `/cattle-prices/<state>/` | `renderStateCattle` |
| state_hay | `/hay-prices/<state>/` | `renderHay` |
| state_grain (từ 22/12) | `/grain-prices/<state>/` | `renderStateGrain` (`src/grain.js`), `min_hours` 17, `gap_days` 1 |
| hay_auction | `/hay-auctions/<town>-<st>/` | `renderHay` |
| hub_auctions, hub_cattle, hub_hay, hub_alfalfa, hub_goat, hub_states, hub_near, hub_astate | `/livestock-auctions/`, `/cattle-prices/`, `/hay-prices/`, `/hay-prices/alfalfa/`, `/sheep-goat-prices/`, `/states/`, `/livestock-auctions/near-me/`, `/livestock-auctions/{montana,texas,arkansas,alabama,south-carolina}/` | `renderHub` (danh sách `HUBS` đầu `src/pages.js`) |
| home | `/` | `src/home.js` + `src/partials/home.html` |
| article, blog_home, blog_category, trust | `/learn/...`, `/about/`, `/about/data/`, `/contact/`, `/privacy/`, `/authors/barnticker-editorial-team/` | `src/content.js` |

Trang `/livestock-auctions/near-me/` có bộ lọc theo bang và loại hàng (JS nội tuyến, nhớ lựa chọn bằng localStorage). Dữ liệu lấy từ `catalog` (báo cáo 90 ngày gần nhất, bỏ Discontinued/Direct), gom theo thị trấn: 241 thị trấn khi thử local 15/12.

### 4.8 Các file code quan trọng

| File | Vai trò |
|---|---|
| `src/index.js` | `fetch` (gọi `servePage`) và `scheduled` (catalog → nguồn đến hạn → dựng trang) |
| `src/pages.js` (~1.260 dòng) | Phục vụ trang, vòng dựng, mọi renderer dữ liệu, hub, near-me, trang chợ theo bang |
| `src/html.js` | Khung trang chung, header/footer, breadcrumb, FAQ, JSON-LD, `DOM = "https://barnticker.com"`, thẻ meta robots noindex |
| `src/home.js`, `src/partials/` | Trang chủ, header, footer |
| `src/content.js` | Bài viết, blog, trang tin cậy từ `src/content/*.json`, thay `{{token}}` bằng số từ D1 |
| `src/place.js` | `applyPlace`: chèn đoạn văn nghiên cứu có nguồn (`src/content/places/*.json`) vào trang dữ liệu: các section, FAQ, danh sách nguồn |
| `src/seo.js` | Focus keyword theo path từ `src/content/keywords.json` (142 path), hàm viết hoa tiêu đề, link báo cáo USDA |
| `src/images.js`, `src/images-data.js` | Chọn 3 ảnh/trang, figure + srcset, ImageObject, og:image, image sitemap |
| `scripts/rankmath_check.py` | Chấm điểm kiểu Rank Math 0–100 cho 1 file HTML hoặc URL, kèm danh sách cụm từ "giọng AI" |
| `scripts/content-preview.mjs` | Dựng thử toàn bộ spec nội dung ra `/tmp/barnticker-preview/` |
| `docs/agent-team/` | Quy trình đội agent viết và kiểm (mục 6) |
| `docs/IMAGE-RULES.md`, `docs/IMAGE-CREDITS.md` | Quy tắc ảnh và nguồn ảnh |

Lưu ý: **`README.md` trong repo đã cũ** (vẫn nói "toàn bộ số liệu là dữ liệu mẫu" và "Planned later: a Worker cron"). Nên cập nhật khi tiện; việc này không đổi gì trên site.

---

## 5. Nội dung: cách thêm và sửa

### 5.1 Trang nội dung (bài viết, blog, trang tin cậy)

- Mỗi trang là 1 file JSON trong `src/content/`, được `import` ở đầu `src/content.js` và đăng ký vào map `CONTENT`. Định dạng spec: `docs/agent-team/spec-format.md`.
- Số liệu sống viết bằng `{{token}}`, danh sách token: `docs/agent-team/tokens.md`.
- Danh mục: `learn.json` (trang /learn/), `learn-cattle-prices.json`, `learn-hay-prices.json`, `learn-livestock-auctions.json`, `learn-sheep-goat-prices.json`. Thêm bài mới thì phải thêm thẻ bài vào danh mục tương ứng.
- Thông tin chung site (email liên hệ `contact@barnticker.com`...): `src/content/site.json`.

### 5.2 Đoạn văn cho trang dữ liệu (place prose)

- File: `src/content/places/hubs.json`, `state-cattle.json`, `state-hay.json`, `hay-auctions.json`, `barns-a.json`, `barns-b.json`, `barns-c.json`, `barns-d.json`, `auction-states.json`.
- Dạng: `{ "<path>": { "sections": [{id, h, html}], "faq": [[q, a]], "sources": [[title, url]] } }`.
- Hướng dẫn viết cho agent: `docs/agent-team/place-brief.md` (không đưa giá sống vào văn, mỗi số có năm và nguồn, không bịa, không dùng em dash, có danh sách từ cấm, đoạn < 110 chữ, mỗi trang văn riêng).

### 5.3 Thêm 1 trang dữ liệu mới (barn, bang, chợ cỏ)

1. Tìm `slug_id` của báo cáo AMS trong bảng `catalog` (cột `report_title`, `markets`) hoặc trên mymarketnews.ams.usda.gov. Kiểm báo cáo còn ra đều (không Discontinued, có báo cáo gần đây).
2. Thêm dòng vào `sources`:
   ```sql
   INSERT INTO sources (slug_id, page, label, kind, active, min_hours, gap_days)
   VALUES ('1234', '/livestock-auctions/<state>/<town>/', '<tên báo cáo>', 'barn', 1, 4, 5);
   ```
   `kind` ∈ `barn`, `state_cattle`, `state_hay`, `hay_auction`, `state_grain`. Một barn có thể có nhiều nguồn (ví dụ bò + cừu dê) cùng `page`.
3. Thêm focus keyword vào `src/content/keywords.json` (thường "<town> livestock auction", "<state> cattle prices", "hay prices <state>"...).
4. Viết đoạn văn có nguồn vào file `places/*.json` tương ứng (qua đội agent, mục 6).
5. Kiểm ảnh: trang lấy 3 ảnh theo topic từ `src/images-data.js` (đủ cho mọi loại hiện có). Barn chỉ có cừu dê dùng topic `barn_sg`.
6. Push lên `main`. Cron lấy nguồn mới (18 nguồn/lượt), dựng trang và tự đưa trang vào hub, trang bang, near-me, image sitemap.
7. Sau khi trang lên: kiểm HTML trong D1 (`SELECT html FROM pages WHERE path=...`), chấm Rank Math, kiểm ≥ 3 ảnh.

### 5.4 Ảnh

- 28 ảnh, tất cả từ Wikimedia Commons, public domain (phần lớn USDA/NRCS) hoặc CC0. Nguồn, tác giả, license: `docs/IMAGE-CREDITS.md` và `src/images-data.js`.
- File trong `public/img/`: `{slug}-1600|1400|1200.webp` (≤ 150 KB), `{slug}-800.webp`, `{slug}-og.webp` (1200×630). Tổng 8 MB, 84 file. Header `/img/*` cache 1 năm, immutable.
- Alt ảnh đầu: "<focus keyword>: <mô tả>". Ảnh vùng Texas chỉ dùng cho trang Texas.
- Môi trường cloud cũ không tải được ảnh (proxy chặn). Phiên trước phải dùng Chrome của DUY vẽ ảnh ra canvas rồi chuyển WebP. Trên máy DUY, Claude Desktop có thể tải thẳng.
- Thêm ảnh mới: kiểm license trên trang của chính ảnh, chuyển WebP đủ 5 cỡ, thêm vào `images-data.js` + `IMAGE-CREDITS.md`, đặt `topic` đúng.

---

## 6. Kiểm chất lượng: Rank Math checker và đội agent

### 6.1 Chạy checker

```
node scripts/content-preview.mjs              # dựng mọi spec ra /tmp/barnticker-preview/
node scripts/content-preview.mjs --tokens     # in giá trị token từ data-snapshot
python3 -I scripts/rankmath_check.py /tmp/barnticker-preview/<file>.html "<focus keyword>" --type article|list|trust|data
python3 -I scripts/rankmath_check.py https://barnticker.duy-phunghoang.workers.dev/<path>/ "<kw>" --type data
```

Với trang dữ liệu, có thể lấy HTML từ D1 (`SELECT html FROM pages WHERE path=...`), lưu ra file rồi chấm.

### 6.2 Đội agent (writer → reviewer → fix → re-checker)

Chi tiết: `docs/agent-team/README.md`, `writer.md`, `reviewer.md`, `rechecker.md`, `place-brief.md`. Bản sao: `/mnt/project-files/agri-template/agent-team/`.

1. **Writer** viết 1 trang thành spec JSON, chỉ dùng sự kiện có nguồn, số sống dùng `{{token}}`.
2. **Reviewer** dựng trang, chạy checker, đọc xem có giống người viết và có ích không, trả PASS hoặc danh sách sửa đánh số.
3. Nếu FAIL, trả danh sách sửa cho writer. Tối đa 3 vòng.
4. **Re-checker** là agent mới chưa thấy bản nháp, chạy lại mọi kiểm và đối chiếu ngẫu nhiên số liệu với nguồn. Chỉ PASS của re-checker mới được ship.
5. Phiên chính commit, push, báo cáo. Agent con không tự push, không nhắn DUY.

Ngưỡng đạt: Rank Math ≥ 80; bài viết ≥ 1.500 chữ, trang danh sách/dữ liệu ≥ 600, trang tin cậy ≥ 400; không lộ `{{`, `[Author name]`, undefined, null, NaN; không cụm "giọng AI"; mỗi số là token hoặc có nguồn; ≥ 3 ảnh hợp lệ, focus keyword trong 1 alt; ≥ 1 link ngoài dofollow tới nguồn gốc; ≥ 3 internal link tồn tại thật.

Kết quả gần đây: bài viết 91–100 điểm; trang chợ Woodward 93 (thử local); chợ cỏ Rock Valley 89; near-me 96; chợ theo bang MT, TX, AL 96, AR, SC 90 (thiếu từ khóa trong URL).

---

## 7. Làm việc local và trên Cloudflare

Yêu cầu: Node + `npx wrangler` (đăng nhập `npx wrangler login` bằng tài khoản Cloudflare của DUY, **[DUY quyết]** vì là đăng nhập tài khoản), Python 3, git.

```
git clone https://github.com/duycan2000/barnticker.com
cd barnticker.com

# Đọc D1 production (chỉ đọc)
npx wrangler d1 execute barnticker --remote --command "SELECT kind, COUNT(*) FROM pages GROUP BY kind"

# Xem trang local với bản sao D1 (an toàn, không đụng production)
npx wrangler d1 export barnticker --remote --output /tmp/bt.sql
npx wrangler d1 execute barnticker --local --file /tmp/bt.sql
npx wrangler dev                      # mở http://localhost:8787/cattle-prices/texas/

# Chạy thử cron local (cần AMS_API_KEY trong .dev.vars – DUY tự dán, Claude không đọc file đó)
npx wrangler dev --test-scheduled
curl "http://localhost:8787/__scheduled?cron=20+0,2,4,14,22+*+*+*"
```

Lưu ý:
- `.dev.vars` đã nằm trong `.gitignore`. Nếu cần chạy cron local, để DUY tự tạo file và tự dán key. Claude không mở, không in file đó.
- Chạy `wrangler dev --remote` sẽ dùng D1 production; lệnh `/__scheduled` khi đó **ghi vào D1 thật**. Tránh, trừ khi có lý do.
- `npx wrangler deploy` từ máy local cũng deploy production. Cách bình thường là push lên `main` để Workers Builds deploy.
- Nếu Claude Desktop có connector Cloudflare, có thể đọc D1 bằng công cụ D1 query với database id `b1e26804-6db2-45da-81fc-e76c989700b7`.
- Môi trường cloud trước **không mở được workers.dev** (proxy chặn), nên các phiên trước kiểm trang qua HTML trong D1. Trên máy DUY thì mở thẳng được.

Secret và biến:
- `AMS_API_KEY`: Worker secret, Production. **Chỉ biết tên, không đọc giá trị.** Nếu thiếu, cron ghi "missing AMS_API_KEY" vào `runs`.
- Không có KV, R2 hay secret nào khác.

---

## 8. Hiện trạng (16/12/2026, 00:35 UTC)

### 8.1 Trang đã dựng trong D1 (bảng `pages`, `dirty = 0`, không lỗi, trang nào cũng ≥ 3 ảnh)

| Loại | Số trang |
|---|---|
| Sale barn (`barn`) | 52 |
| Giá bò theo bang (`state_cattle`) | 27 |
| Giá cỏ theo bang (`state_hay`) | 6 (+14 đang chờ) |
| Chợ đấu giá cỏ (`hay_auction`) | 3 (+7 đang chờ) |
| Hub dữ liệu (cattle, hay, alfalfa, auctions, sheep-goat, states) | 6 |
| Near-me + 5 trang chợ theo bang | 6 |
| Trang chủ | 1 |
| Bài viết (`article`) | 53 |
| Trang blog /learn/ + 4 chuyên mục | 5 |
| Trang tin cậy (about, our data, author, contact, privacy) | 5 |
| **Tổng trang HTML** | **164** (sẽ thành **185** khi 21 trang chờ lên) |
| `/image-sitemap.xml` | 1 |

Lệch số: ghi chú cũ ghi "54 guides total" sau đợt 4. Repo có 53 file spec loại `article` và D1 có 53 trang `article`; mình dùng **53**.

### 8.2 Nguồn trong D1 (`sources`)

| kind | số nguồn | chưa lấy lần nào |
|---|---|---|
| barn | 66 | 0 |
| state_cattle | 27 | 0 |
| state_hay | 20 | 14 |
| hay_auction | 10 | 7 |

21 nguồn chưa lấy: chợ cỏ Arthur IL (3652), Golden City MO (3723), Leola PA (1725), New Holland PA (1716), Rushville VA (3489), Shipshewana IN (3364), Topeka IN (1650); cỏ trực tiếp Alabama (3050), Arizona (3784), California (2904), Idaho (3056), Kansas (2885), Missouri (2929), Nevada (3926), New Mexico (2939), Oklahoma (3095), Oregon (3057), Tennessee (3793), Utah (3731), Washington-Oregon Columbia Basin (3058), Wyoming (3236).

Vì nguồn chưa lấy được ưu tiên và mỗi lượt lấy 12: lượt **02:20 UTC (09:20 VN)** lấy 12, lượt **04:20 UTC (11:20 VN)** lấy 9 còn lại. Dự kiến tất cả lên trước 11:30 VN. Tin nhắn cũ trong kênh nói "khoảng 13:20 VN" nhưng không có lượt cron nào lúc 06:20 UTC; theo code thì 11:20 VN là đúng hơn **[Chưa kiểm, xem `runs` sau 04:20 UTC]**. Nếu một lượt lỗi, lượt sau là 14:20 UTC (21:20 VN).

### 8.3 Nhật ký lượt cron gần nhất

Lượt 36 lúc 00:21 UTC 16/12: lấy 12 nguồn OK, dựng 75 trang (barn Billings, Lexington KY, Kearney, Lexington NE, Burwell, West Plains, Macon, Ozark, Phillipsburg, Salina UT, Riverton + hub + trang chủ + bài viết). Không có lỗi.

### 8.4 Nguồn thưa hoặc cũ (> 21 ngày không có báo cáo mới)

- Cỏ trực tiếp South Dakota (3183): báo cáo cuối 16/11.
- Knoxville IA feeder (2151): 17/11.
- New Holland PA cừu dê (1913): 23/11.

Lượt lấy gần đây đều trả "ok 0 groups" (không có báo cáo mới). Theo dõi; nếu ngừng hẳn thì cân nhắc tắt (`active = 0`) hoặc ghi chú trên trang **[DUY quyết nếu bỏ trang]**.

### 8.5 Từ khóa (file `/mnt/project-files/agri-template/reports/barnticker_keyword_coverage_2026-12-13.xlsx`, cập nhật 15/12)

- Mới nhất: **475/754 từ khóa có trên trang (63%)**, **191.890/249.690 volume/tháng (77%)**.
- Cách đếm: khớp nguyên cụm trong title, meta, H1–H3, alt, nội dung; biến thể gần không tính, nên là mức tối thiểu. Volume lấy từ `agri_pages_plan.csv` (chỉ 64 KB đầu) và Doc MVP; Semrush đã hết API unit nên không gọi lại.
- **Chưa đếm lại** sau các đợt trang dữ liệu 15/12 (11 + 16 barn, 16 bang bò, 14 bang cỏ, 7 chợ cỏ, near-me, 5 bang chợ).
- "cme feeder cattle" và "feeder cattle futures" cố ý bỏ (điều khoản CME).

### 8.6 Lịch sử commit chính

| Commit | Nội dung |
|---|---|
| 82730eb | Repo khởi tạo: template, Worker chỉ có assets |
| 12703db, 975c5a2 | Pipeline AMS → D1, cron sản xuất |
| ef709d2 | Trang chủ từ dữ liệu thật |
| 5552eab | 3 ảnh/trang, image sitemap |
| 72352d4 | Đoạn văn nghiên cứu cho hub, bang, barn |
| bf050d4, 7c9e642 | 9 bài MVP; /states/; sửa giá cỏ Texas theo kiện; email liên hệ |
| cb5d605, 6e2af22, ade6034, b0bae54, ebd34f5 | Bài viết đợt 1–4 + 2 hub learn |
| 35aeb56 | Dọn trước ra mắt (bảng mobile, breadcrumb, 404, link footer) |
| d8ac110, 2a28fe7 | Trang dự báo giá bò; viết thêm /states/ |
| b9864bf, 8db34f8 | 11 barn mới (đợt 1) |
| c7ea867, 834474d, 8ec1037, c45b0a4 | Đợt 2: 16 bang bò, 16 barn, 14 bang cỏ, 7 chợ cỏ |
| 0786234 | Barn: title ≤ 60, description ≤ 160 ký tự |
| 5fa8f7c, 4413f20 | Section chống thin cho barn và chợ cỏ |
| 45c4b57 | Near-me + 5 trang chợ theo bang (commit mới nhất, 15/12 19:33 UTC) |

---

### 8.7 Internal link (22/12/2026)

- `src/related.js` thêm khối "More <bang> prices and guides" vào mọi trang barn, bang, chợ cỏ, ngũ cốc, và "Related guides" vào mọi bài viết.
- Trang dữ liệu: link tới trang cùng bang (bò, chợ, cỏ, ngũ cốc), link lên hub, và 3 bài viết chọn theo nhóm chủ đề. Trang đã có link sẵn trong nội dung thì không lặp lại.
- Thêm bài mới: thêm một dòng trong `NEXT` (3 bài nên đọc tiếp) và đưa path vào nhóm phù hợp (`CATTLE`, `HAY`, `SHEEP`, `GRAIN`).
- Đổi khuôn trang hoặc header thì trang bang và barn chỉ đổi khi dựng lại. Chạy `UPDATE pages SET dirty = 1` cho các trang đó, mỗi lượt cron dựng tối đa 60 trang.

### 8.8 Hướng dẫn ngũ cốc (22/12/2026)

- Danh mục `/learn/grain-prices/` và 6 bài: khi nào trồng ngô, khi nào thu hoạch ngô, năng suất ngô mỗi acre, năng suất đậu nành mỗi acre, lúa mì được thu hoạch thế nào, kho ngũ cốc là gì.
- Token giá ngũ cốc (Iowa, Illinois, Kansas) lấy từ metadata trang bang, xem `docs/agent-team/tokens.md`.
- Bảng năng suất theo bang dùng dự báo USDA tháng 11/2026. **Sau báo cáo Crop Production tháng 1/2027 cần cập nhật** `corn-bushels-per-acre.json` và `soybean-bushels-per-acre.json` bằng số cuối vụ.

### 8.9 Giá dê, giá cừu và 5 bài mới (23/12/2026)

- `/goat-prices/` và `/sheep-prices/` do `src/sheepgoat.js` dựng, không gọi thêm báo cáo nào. Số lấy từ trường `sgr` trong metadata của 8 trang chợ dê cừu, nên hai trang chỉ xuất hiện sau khi ít nhất một trang chợ được dựng lại với code mới. Trung bình tính theo đầu con, chỉ dùng phiên trong 21 ngày gần nhất.
- Bài mới: `/learn/sheep-goat-prices/` có giá một con dê và giá thịt cừu theo phần thịt; `/learn/grain-prices/` có thu hoạch lúa gạo, thu hoạch lạc và dự báo giá ngô.
- Máy tính trên trang dê cừu không trừ beef checkoff nữa (`calcBlock(..., true)`).
- **Cần cập nhật:** `corn-forecast.json` sau WASDE tháng 1/2027 và báo cáo Prospective Plantings cuối tháng 3; `rice-harvest.json`, `peanut-harvest.json` khi có số cuối vụ tháng 1/2027.
- Sau merge: `UPDATE pages SET dirty=1` cho 8 trang chợ dê cừu, rồi kiểm hai trang mới sau lượt cron kế tiếp.

### 8.10 Đợt từ khóa thứ ba: sữa, phân bón, máy tính cây trồng (23/12/2026)

- 8 bài mới. `/learn/cattle-prices/`: giá một gallon sữa, giá sữa Class III, báo cáo Cattle on Feed. `/learn/grain-prices/`: giá phân bón, phân urê, máy tính năng suất ngô (kèm đậu nành), máy tính GDD, máy gặt đập.
- Ba máy tính chạy trong `public/js/site.js` theo id form: `ycalc` (ngô), `sycalc` (đậu nành), `gdcalc` (GDD). Markup nằm thẳng trong JSON của bài.
- Số liệu trong các bài này là số tĩnh có ghi ngày, không lấy từ D1. Không dùng giá futures.
- **Cần cập nhật định kỳ:** `class-3-milk-price.json` đầu mỗi tháng (thông báo giá của USDA AMS); `cattle-on-feed.json` sau mỗi báo cáo, thường thứ Sáu thứ ba hoặc thứ tư của tháng; `milk-gallon-price.json` khi BLS ra số tháng mới; `fertilizer-prices.json` mỗi quý và trước vụ xuân.
- Sau merge không cần lệnh D1 nào.

### 8.11 Đợt từ khóa thứ tư: đất, thời tiết, phân bón, đất đai và bảo hiểm (24/12/2026)

- 8 bài mới trong `/learn/grain-prices/`: types-of-soil, how-to-measure-soil-moisture, soil-temperature-for-planting, how-to-measure-rainfall, anhydrous-ammonia, what-is-fertilizer-made-of, what-is-crop-insurance, farmland-prices-per-acre.
- Ba máy tính mới trong `public/js/site.js`: `rncalc` (inch mưa ra gallon), `smcalc` (độ ẩm đất từ khối lượng ướt và khô), `cicalc` (bồi thường Revenue Protection). `cicalc` khớp ví dụ của Đại học Illinois (220 bu, 85%: $33.25 và $128.25).
- Giá bảo hiểm là projected price và harvest price do USDA RMA công bố, không phải giá futures.
- **Cần cập nhật định kỳ:** `farmland-prices.json` đầu tháng 8/2027 (USDA Land Values); `crop-insurance.json` đầu tháng 3 (projected price) và tháng 11 (harvest price); `anhydrous-ammonia.json` cùng lúc với `fertilizer-prices.json`.
- Bảng giá thuê đất bỏ trống Kansas: số trong nguồn báo ($234) cao bất thường so với giá đất, chưa đối chiếu được với USDA.
- Sau merge không cần lệnh D1 nào.


### 8.12 Topic cluster (24/12/2026)

- Thêm 2 cụm bài: `/learn/soil-weather/` (5 bài đất, thời tiết) và `/learn/farm-costs/` (6 bài phân bón, giá đất, bảo hiểm), tách từ `/learn/grain-prices/`. URL cũ trả 301 (bảng `MOVED` trong `src/content.js`), sitemap bỏ URL cũ.
- `src/related.js`: `TOPIC` nối mỗi bài với trang trụ bài viết và trang giá của cụm; `HUB_GUIDES` là danh sách bài trên từng trang trụ giá. Thêm bài mới: thêm vào `NEXT`, nhóm phù hợp, và `HUB_GUIDES` nếu bài không nằm trong nhóm nào.
- Từ khóa: `how-much-hay-bales-cost` giữ "how much does a bale of hay cost", trang trụ cỏ khô dùng "hay price guide". `cattle-price-forecast-2026` giữ số dự báo theo quý, `when-will-cattle-prices-go-down` giữ nguyên nhân, chu kỳ đàn và 5 tín hiệu. Khi cập nhật hàng tháng, sửa bảng dự báo ở trang forecast.

### 8.13 Đợt từ khóa thứ năm: chợ đấu giá, hạn hán, lượng mưa, gieo trồng (24/12/2026)

- Cụm `/learn/livestock-auctions/` tăng từ 1 lên 4 bài: online-cattle-auctions, cattle-auctioneer, how-to-sell-cattle-at-auction. Bài khác: what-is-a-drought và average-rainfall-by-state (`/learn/soil-weather/`), cost-to-plant-an-acre-of-corn (`/learn/farm-costs/`), seeding-rate-calculator và when-is-cotton-harvested (`/learn/grain-prices/`).
- Ba máy tính mới trong `public/js/site.js`: `aucalc` (so hai chợ sau hao cân, phí, cước), `sdcalc` (lượng hạt giống mỗi mẫu), `cccalc` (lãi và hòa vốn một mẫu ngô).
- `average-rainfall-by-state.json`: số tự tính từ file nClimDiv của NOAA (bình quân 1991 đến 2020, 48 bang lục địa và Alaska, không có Hawaii).
- CSS `div.tbl.fit`: bảng ngắn vừa khít màn hình điện thoại, không phải vuốt ngang.
- **Cần cập nhật định kỳ:** `corn-cost-per-acre.json` khi farmdoc sửa dự toán (thường tháng 8 và đầu năm); `cotton-harvest.json` sau báo cáo USDA tháng 1; mục "Where is the US in drought now" trong `what-is-a-drought.json` mỗi quý; `cattle-auctioneer.json` mỗi tháng 6 (nhà vô địch WLAC); cột 2025 của `average-rainfall-by-state.json` đầu tháng 1/2027.
- Sau merge không cần lệnh D1 nào.

---

### 8.14 Đợt 6: 13 chợ gia súc và 3 trang chợ theo bang (25/12/2026)

- Chợ mới: El Reno, Beaver, Ada (OK); Mandan (ND); Norwood, Tina, New Cambria (MO); Hope, Siloam Springs (AR); Lakeland (FL); La Junta (2 chợ, 2 trang) và Brush (CO). Nội dung ở `src/content/places/barns-f.json`.
- Trang chợ theo bang mới: Oklahoma, Missouri, Iowa (`HUBS` và `AUCTION_STATES` trong `src/pages.js`, nội dung ở `auction-states.json`).
- La Junta có hai chợ khác chủ nên tách trang. Bảng theo thị trấn (near-me, trang bang) chỉ nối tới trang mang tên thị trấn; trang còn lại có trong bảng "Latest sales" và liên kết trong bài.
- `kbarn()` trong `src/seo.js` giữ chữ hoa cho tên riêng khi từ khóa của chợ nằm giữa câu.
- Norwood chỉ có báo cáo cừu và dê, 2 đến 3 tuần một lần, nên `gap_days` là 7.
- Superior Livestock (2713) đã làm ở 8.18. Chưa làm: Northern Livestock Video (2772).

Chạy một lần trong D1 **sau khi merge**:

```sql
INSERT INTO sources (slug_id, page, label, kind, active, min_hours, gap_days) VALUES
('1281','/livestock-auctions/oklahoma/el-reno/','OKC West feeder cattle','barn',1,4,5),
('1825','/livestock-auctions/oklahoma/el-reno/','OKC West slaughter and replacement cattle','barn',1,4,5),
('3794','/livestock-auctions/oklahoma/beaver/','Beaver feeder cattle','barn',1,4,5),
('3795','/livestock-auctions/oklahoma/beaver/','Beaver slaughter and replacement cattle','barn',1,4,5),
('1830','/livestock-auctions/oklahoma/ada/','Ada feeder cattle','barn',1,4,5),
('1843','/livestock-auctions/oklahoma/ada/','Ada slaughter and replacement cattle','barn',1,4,5),
('2097','/livestock-auctions/north-dakota/mandan/','Kist Livestock Auction','barn',1,4,5),
('1806','/livestock-auctions/missouri/norwood/','Producers Auction Yards sheep and goats','barn',1,4,7),
('3635','/livestock-auctions/missouri/tina/','Tina Livestock Market','barn',1,4,5),
('1248','/livestock-auctions/missouri/new-cambria/','New Cambria Livestock Market','barn',1,4,5),
('2058','/livestock-auctions/arkansas/hope/','Hope Livestock Auction','barn',1,4,5),
('2051','/livestock-auctions/arkansas/siloam-springs/','Benton County Sale Barn','barn',1,4,5),
('1607','/livestock-auctions/florida/lakeland/','Cattlemen''s Livestock Auction','barn',1,4,5),
('1901','/livestock-auctions/colorado/la-junta/','Winter Livestock Tuesday sale','barn',1,4,5),
('1903','/livestock-auctions/colorado/la-junta-livestock-commission/','La Junta Livestock Commission','barn',1,4,5),
('1906','/livestock-auctions/colorado/brush/','Livestock Exchange feeder cattle','barn',1,4,5),
('3090','/livestock-auctions/colorado/brush/','Livestock Exchange cows and dairy heifers','barn',1,4,5);
```

### 8.15 Trang hạn hán và lượng mưa theo bang (đợt 7, 27/12/2026)

102 trang mới, chọn theo từ khóa dễ còn trống (nhóm "drought" và "rainfall totals"):
- `/drought-monitor/` + 50 bang: bản đồ quận tự vẽ, % diện tích D0 đến D4, 12 tháng qua, quận khô nhất, lịch sử từ 2000. Nguồn U.S. Drought Monitor (NDMC cho dùng thương mại nếu ghi nguồn đúng câu trong hằng `CREDIT`, đừng sửa câu đó).
- `/rainfall-totals/` + 50 bang: 676 trạm, tổng 24 giờ, 7 ngày, 30 ngày, tháng, năm, so với mức 1991 đến 2020. Nguồn NOAA Regional Climate Centers (ACIS). Không cần API key.

Code: `src/weather.js` (lấy số liệu và dựng trang), gọi từ `run()` trong `src/index.js` trước phần USDA. **Không cần SQL sau khi merge**: lượt cron đầu tiên tự lấy số liệu và dựng đủ 102 trang; sitemap có các trang này khi `renderPages` dựng lại (thường ngay trong lượt đó).
- Chi phí: hạn hán 3 lượt gọi mỗi tuần (bản đồ ra sáng thứ Năm, giờ Mỹ), mưa 1 lượt gọi mỗi ngày ở lượt 14:20 UTC. Dựng 102 trang hết khoảng 0,2 giây CPU khi thử trên máy. Mỗi bộ số liệu là một dòng trong bảng `reports` (`slug_id` là `usdm` và `acis`), dòng cũ hơn 3 tuần tự xóa.
- File tĩnh cron đọc qua `ASSETS`: `public/data/county-maps.json` (hình quận, Census 2023), `rain-stations.json` (trạm, mức trung bình tháng, kỷ lục), `drought-history.json` (thống kê 2000 đến 22/12/2026).
- Chữ riêng từng bang: `src/content/places/weather-states.json`, lấy ý từ NOAA State Climate Summaries 2025. Sửa file này hoặc template thì đánh dirty một trang mỗi nhóm là cả nhóm dựng lại: `UPDATE pages SET dirty = 1 WHERE path IN ('/drought-monitor/','/rainfall-totals/');`
- Mỗi năm nên làm lại `drought-history.json` và kỷ lục trạm (tháng 1).
- Lỗi lấy số liệu ghi trong `runs.note` bắt đầu bằng `weather:`; trang cũ vẫn giữ, lượt cron sau thử lại.

### 8.16 Đợt 8: lượng mưa theo thành phố, 53 chợ gia súc, 10 trang chợ theo bang (29/12/2026)

**Lượng mưa 74 thành phố** (`/rainfall-totals/{bang}/{thanh-pho}/`, loại trang `rain_city`, mã ở `src/raincity.js`)
- Mỗi ngày 3 yêu cầu tới ACIS (RCC), lưu 1 dòng `reports` với slug `acis-city`. Không cần SQL. Mỗi lượt cron dựng tối đa 60 trang nên 74 trang cần 2 lượt.
- Danh sách trạm, mức bình thường và kỷ lục nằm ở `public/data/rain-cities.json`; làm mới mỗi tháng 1 cùng `drought-history.json`. Liên kết thành phố theo bang ở `src/content/places/rain-cities.json`.
- CA, OR, WA, NV, AZ có thêm "rain year" tính từ 1/10.

**Chợ gia súc**: 53 trang, nội dung ở `src/content/places/barns-g.json`. Số liệu trong bài lấy từ báo cáo AMS giữa tháng 12/2026 và có ghi ngày; bảng giá tự cập nhật.
- Bỏ qua có chủ ý: Mobridge SD (báo cáo cuối năm trống), Dublin VA và Weston WV (báo cáo thưa).
- Bowling Green có ở cả MO và KY, Norwood có ở cả MO và NC nên từ khóa có mã bang.

**Trang chợ theo bang mới**: Tennessee, Kentucky, Georgia, Mississippi, North Carolina, Virginia, Florida, South Dakota, Nebraska, Colorado.

**Cron**: chợ vừa tới ngày bán thường lệ được lấy trước (`fetchDueSources` trong `src/index.js`), để kỳ nghỉ dài không làm chậm báo cáo mới. Vẫn 18 nguồn mỗi lượt.

Superior Livestock (2713): xem 8.18.

Chạy một lần trong D1 **sau khi merge**:

```sql
INSERT INTO sources (slug_id, page, label, kind, active, min_hours, gap_days) VALUES
('3484','/livestock-auctions/missouri/jackson/','Jackson cattle','barn',1,4,5),
('1803','/livestock-auctions/missouri/jackson/','Jackson sheep and goats','barn',1,20,20),
('1819','/livestock-auctions/missouri/kingdom-city/','Kingdom City livestock auction','barn',1,4,5),
('1237','/livestock-auctions/missouri/unionville/','Unionville livestock auction','barn',1,4,5),
('1622','/livestock-auctions/missouri/windsor/','Windsor livestock auction','barn',1,4,5),
('1810','/livestock-auctions/missouri/bowling-green/','Bowling Green livestock auction','barn',1,4,5),
('1812','/livestock-auctions/missouri/farmington/','Farmington livestock auction','barn',1,4,5),
('3916','/livestock-auctions/missouri/exeter/','Exeter livestock auction','barn',1,4,5),
('1814','/livestock-auctions/missouri/cuba/','Cuba livestock auction','barn',1,4,5),
('1816','/livestock-auctions/missouri/palmyra/','Palmyra feeder and replacement cattle','barn',1,4,5),
('1789','/livestock-auctions/missouri/palmyra/','Palmyra slaughter cattle','barn',1,4,5),
('2093','/livestock-auctions/north-carolina/norwood/','Norwood livestock auction','barn',1,4,5),
('2088','/livestock-auctions/north-carolina/turnersburg/','Turnersburg livestock auction','barn',1,4,5),
('2095','/livestock-auctions/north-carolina/siler-city/','Siler City Monday sale','barn',1,4,5),
('2087','/livestock-auctions/north-carolina/siler-city/','Siler City Friday sale','barn',1,4,5),
('2092','/livestock-auctions/north-carolina/shelby/','Shelby livestock auction','barn',1,4,5),
('2066','/livestock-auctions/tennessee/knoxville/','Knoxville livestock auction','barn',1,4,5),
('2060','/livestock-auctions/tennessee/athens/','Athens livestock auction','barn',1,4,5),
('2062','/livestock-auctions/tennessee/carthage/','Carthage livestock auction','barn',1,4,5),
('2064','/livestock-auctions/tennessee/dickson/','Dickson livestock auction','barn',1,4,5),
('2069','/livestock-auctions/tennessee/unionville/','Unionville livestock auction','barn',1,4,5),
('2026','/livestock-auctions/south-dakota/sioux-falls/','Sioux Falls feeder cattle','barn',1,4,5),
('2016','/livestock-auctions/south-dakota/sioux-falls/','Sioux Falls slaughter cattle, sheep and goats','barn',1,4,5),
('2019','/livestock-auctions/south-dakota/st-onge/','St Onge livestock auction','barn',1,20,10),
('2024','/livestock-auctions/south-dakota/herreid/','Herreid livestock auction','barn',1,4,5),
('2112','/livestock-auctions/mississippi/meridian/','Meridian livestock auction','barn',1,4,5),
('2120','/livestock-auctions/mississippi/lucedale/','Lucedale livestock auction','barn',1,4,5),
('2113','/livestock-auctions/mississippi/hattiesburg/','Hattiesburg livestock auction','barn',1,4,5),
('2118','/livestock-auctions/mississippi/tylertown/','Tylertown livestock auction','barn',1,4,5),
('1942','/livestock-auctions/georgia/jackson/','Jackson livestock auction','barn',1,4,5),
('1949','/livestock-auctions/georgia/carrollton/','Carrollton livestock auction','barn',1,4,5),
('2059','/livestock-auctions/arkansas/ash-flat/','Ash Flat livestock auction','barn',1,4,5),
('2175','/livestock-auctions/virginia/winchester/','Winchester graded feeder cattle','barn',1,4,5),
('3906','/livestock-auctions/virginia/winchester/','Winchester graded slaughter cattle','barn',1,20,14),
('2184','/livestock-auctions/virginia/lynchburg/','Lynchburg livestock auction','barn',1,4,5),
('2206','/livestock-auctions/kentucky/guthrie/','Guthrie livestock auction','barn',1,4,5),
('2198','/livestock-auctions/kentucky/glasgow/','Glasgow livestock auction','barn',1,4,5),
('2188','/livestock-auctions/kentucky/bowling-green/','Bowling Green livestock auction','barn',1,4,5),
('2196','/livestock-auctions/kentucky/ledbetter/','Ledbetter livestock auction','barn',1,4,5),
('2189','/livestock-auctions/kentucky/albany/','Albany livestock auction','barn',1,4,5),
('2036','/livestock-auctions/utah/cedar-city/','Cedar City livestock auction','barn',1,4,5),
('2047','/livestock-auctions/illinois/walnut/','Walnut slaughter cattle','barn',1,4,5),
('2044','/livestock-auctions/illinois/walnut/','Walnut feeder cattle special','barn',1,20,14),
('1974','/livestock-auctions/new-york/canandaigua/','Canandaigua livestock auction','barn',1,4,5),
('1980','/livestock-auctions/new-york/canandaigua/','Canandaigua feeder and replacement cattle','barn',1,4,5),
('2098','/livestock-auctions/north-dakota/napoleon/','Napoleon livestock auction','barn',1,4,5),
('2099','/livestock-auctions/north-dakota/dickinson/','Dickinson livestock auction','barn',1,4,5),
('3724','/livestock-auctions/texas/giddings/','Giddings livestock auction','barn',1,4,5),
('1953','/livestock-auctions/texas/dalhart/','Dalhart livestock auction','barn',1,4,5),
('1857','/livestock-auctions/nebraska/crawford/','Crawford livestock auction','barn',1,20,10),
('1858','/livestock-auctions/nebraska/gordon/','Gordon livestock auction','barn',1,20,14),
('1853','/livestock-auctions/nebraska/ericson/','Ericson livestock auction','barn',1,4,5),
('1773','/livestock-auctions/montana/miles-city/','Miles City livestock auction','barn',1,4,5),
('1422','/livestock-auctions/florida/arcadia/','Arcadia Wednesday sale','barn',1,4,5),
('1609','/livestock-auctions/florida/arcadia/','Arcadia Monday sale','barn',1,4,5),
('1419','/livestock-auctions/florida/okeechobee/','Okeechobee Tuesday sale','barn',1,4,5),
('1608','/livestock-auctions/florida/okeechobee/','Okeechobee Monday sale','barn',1,4,5),
('1826','/livestock-auctions/oklahoma/pawnee/','Pawnee sheep and goats','barn',1,20,10),
('1832','/livestock-auctions/oklahoma/tulsa/','Tulsa livestock auction','barn',1,4,5),
('2152','/livestock-auctions/iowa/sigourney/','Sigourney livestock auction','barn',1,20,14),
('2018','/livestock-auctions/iowa/humeston/','Humeston livestock auction','barn',1,20,14),
('1900','/livestock-auctions/colorado/sterling/','Sterling livestock auction','barn',1,20,10)
ON CONFLICT(slug_id) DO NOTHING;
```

### 8.17 Nhiệt độ đất (29/12/2026, cùng PR với đợt 8)

- `/soil-temperature/` (bản đồ 50 bang, tra theo ZIP) và 16 trang bang: Iowa, Minnesota, Ohio, Kansas, Nebraska, Georgia, Oklahoma, Michigan, Illinois, North Carolina, Missouri, Indiana, Wisconsin, North Dakota, South Dakota, Texas. Mã ở `src/soil.js`, gọi trong `run()` sau `runCities`. Loại trang `soil` và `hub_soil`.
- Nguồn, không cần API key: USDA SCAN (AWDB REST), NOAA USCRN (tệp ngày), mạng của Iowa State qua Iowa Environmental Mesonet. Mỗi lượt 12 yêu cầu, chạy ở lượt 14:20 và 22:20 UTC (lượt sau để lấy trạm báo muộn). Một dòng `reports` với `slug_id` là `soil`. **Không cần SQL sau khi merge.** Một nguồn hỏng thì hai nguồn kia vẫn chạy; dưới 150 trạm thì giữ trang cũ.
- `public/data/soil-stations.json`: trạm, mức trung bình theo tuần, ngày đạt 50°F và 60°F, tính từ số liệu 2011 đến 27/12/2026. Nên làm lại mỗi tháng 1. `public/data/zip/{số đầu}.json`: tọa độ ZIP của Census 2024.
- Chữ riêng từng bang: `src/content/places/soil-states.json`. New Jersey nhiều người tìm nhưng không có trạm nào trong ba mạng này nên không làm trang.
- SCAN ghi số đọc cuối ngày, hai mạng kia ghi trung bình ngày; trang có nói rõ.

### 8.18 Trang đấu giá video Superior Livestock (USDA AMS 2713)
- Trang `/livestock-auctions/superior-livestock-auction/`, mã ở `src/video.js`, kind `video`. Giá theo cân nặng, vùng, tháng giao, từng lô và các phiên trước.
- `cleanLots()` bỏ dòng gõ sai của USDA (cân nặng 6.003 lb, giá 1 USD hoặc 100 USD) trước khi tính trung bình. Trang ghi rõ số dòng đã bỏ.
- Chạy một lần sau khi merge (dòng 2713 đã có trong `sources`):
```sql
UPDATE sources SET page = '/livestock-auctions/superior-livestock-auction/' WHERE slug_id = '2713';
UPDATE pages SET dirty = 1 WHERE path LIKE '/livestock-auctions/tennessee/%';
```
- Số điện thoại, địa chỉ của Superior gõ tay, lấy từ trang của họ tháng 12/2026.

### 8.19 Kiểm SEO, GEO và AEO toàn site (30/12/2026)
- Kết quả quét 519 trang: 0 link hỏng, Rank Math thấp nhất 88. Trang mỏng nhất là mưa theo thành phố, hạn hán, mưa theo bang và 10 trang chợ theo bang mới.
- **Link nội bộ**: trang thời tiết nối thẳng tới trang giá cùng bang (`pricePages()`, `stateLinks()` trong `src/weather.js`), trang giá nối về mưa và nhiệt độ đất (`src/related.js`), `/states/` liệt kê trang thời tiết của đủ 50 bang.
- **Nội dung tự tính từ dữ liệu**: mức trợ cấp hạn hán LFP, mưa mùa trồng, mưa 30 ngày so với bình thường, hạn hán theo quận của từng thành phố, so sánh thành phố, so sánh giá giữa các chợ trong bang (`spreadBlock()`).
- **Nội dung viết tay có nguồn**: quy định bán bò ở TN, KY, MS, VA, FL, NE, CO, SD, GA, NC (`places/auction-states.json`). Kiểm lại mỗi năm: phí Nebraska 1,40 USD (từ 8/2026), phí Colorado, quy tắc LFP 4 tuần D2 (USDA, 7/2026), bỏ phiếu Georgia (3 năm một lần).
- **Schema**: mọi trang có `WebPage` với `dateModified`; trang dữ liệu có thêm `Dataset`.
- **`/llms.txt`**: dựng cùng lúc với sitemap, chỉ gồm trang đang mở. Không có gì bảo đảm các AI đọc file này.
- **`robots.txt`**: sau khi ra mắt, nêu tên và cho phép các bot AI trong `AI_BOTS` (`src/ai.js`), gồm cả bot huấn luyện. Muốn chặn bot huấn luyện thì tách GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, meta-externalagent, CCBot ra nhóm `Disallow: /`.
- **IndexNow** (`src/ai.js`): không chạy khi `LAUNCHED = false`. Sau khi ra mắt, gửi toàn bộ trang một lần, sau đó chỉ gửi trang vừa đổi. Key công khai nằm ở `public/`.
- **Ngày ra mắt**: vào Cloudflare, mục cài đặt lưu lượng bot AI của tên miền, kiểm rằng không chặn bot AI.
- Chạy một lần sau khi merge (nhóm thời tiết dựng lại ngay, các trang còn lại mất 3 đến 4 lượt cron):
```sql
UPDATE pages SET dirty = 1 WHERE path IN ('/drought-monitor/', '/rainfall-totals/', '/soil-temperature/') OR kind = 'rain_city';
UPDATE pages SET dirty = 1 WHERE kind IN ('barn', 'state_cattle', 'state_hay', 'hay_auction', 'state_grain', 'video');
```

### 8.20 Lỗi Dataset trong Search Console (02/01/2027)
- Google báo `description` sai độ dài (phải từ 50 đến 5.000 ký tự) ở 30 trang giá cỏ khô và thiếu `license` ở cả 384 trang có `Dataset`.
- Mọi `Dataset` giờ đi qua `dataset()` trong `src/html.js`, hàm này tự thêm `license` = `/terms/#reuse`. Trang mới cũng dùng hàm này và viết mô tả dài hơn 50 ký tự. Đừng đổi `id` `reuse` trong `terms.json`.
- Chạy một lần sau khi merge. Chạy câu đầu trước để 30 trang lỗi nặng dựng lại ở lượt cron kế tiếp, câu sau chạy khi câu đầu đã xong:
```sql
UPDATE pages SET dirty = 1 WHERE kind IN ('state_hay', 'hay_auction', 'state_grain', 'rain_city') OR path IN ('/drought-monitor/', '/rainfall-totals/', '/soil-temperature/');
UPDATE pages SET dirty = 1 WHERE kind IN ('barn', 'state_cattle', 'video');
```

## 9. Giới hạn dữ liệu (đã quyết, đừng làm lại nếu DUY không đổi ý)

- **Chỉ USDA AMS Market News.** Dữ liệu USDA phần lớn là public domain; ghi nguồn "U.S. Department of Agriculture", không dùng logo USDA.
- **Bỏ cash bids của công ty** (CHS, ADM, New Coop...): không thấy điều khoản cho phép dùng lại; New Coop chỉ ghi "All rights reserved", nguồn thường là DTN/Bushel.
- **Bỏ giá futures CME**: điều khoản CME cấm hiển thị công khai.
- **Bỏ chợ không có báo cáo AMS** (ví dụ Keosauqua, Emory, Pipestone MN livestock, Waverly, Turlock, Blackfoot, Pocahontas, Sulphur Springs, Navasota, Chehalis, Monroe NC): phải lấy giá từ web của chính chợ. Cộng lại khoảng 20.000 lượt tìm/tháng.
- Ngũ cốc, đất, mưa, chi phí đầu vào: chưa có trang dữ liệu, nên các bài thuộc nhóm này đang chờ.
- Lịch sử trong D1 chỉ khoảng 3 tháng (lần đầu lấy 98 ngày), nên chưa so được với cùng kỳ năm trước hay mùa vụ theo năm.

---

## 10. Vấn đề đã biết và điều chưa kiểm

1. **Arkansas 43 hay 35 con/trại: đã xong, thống nhất 35 con theo Đại học Arkansas (PR đã merge 21–22/12).** Ghi chú cũ: Trang `/livestock-auctions/arkansas/` (file `places/auction-states.json`) dùng số Arkansas Farm Bureau: 43 con mỗi trại. Trang `/cattle-prices/arkansas/` (`places/state-cattle.json`) dùng số University of Arkansas Division of Agriculture: 35 con. Đã hỏi DUY 15/12 19:33 UTC "Có thống nhất theo Đại học Arkansas không?", chưa có câu trả lời. **[DUY quyết]**
2. **Rushville VA (chợ cỏ, nguồn 3489)**: báo cáo hiện tại không ghi tên bang; writer xác nhận Virginia từ báo cáo USDA-VA 2019. Khi trang lên, kiểm trang hiển thị đúng "Rushville, VA" và breadcrumb/hub đúng bang.
3. **Mobile 390px chưa kiểm thật**: công cụ trình duyệt trước chỉ thu nhỏ được tới 500px. Cần kiểm ở 360–390px.
4. **Biến động tuần trên phiên nhỏ bị nhiễu**: % thay đổi tuần qua tuần có thể nhảy mạnh khi ít đầu con. Chưa có ngưỡng ẩn.
5. **Giá cỏ Texas**: trước đây trung bình alfalfa/grass bị trống (đơn vị theo kiện). Đã sửa ở commit 7c9e642 (quy đổi theo kiện) **[Chưa kiểm lại trên trang hiện tại]**.
6. **Lỗi đã sửa 15/12**: cỏ trộn (mixed hay) và rơm bị tính sai loại; đã sửa ở 4413f20, giá trung bình các trang cỏ đổi nhẹ.
7. **Câu chữ "mềm": đã kiểm với nguồn 22/12/2026.** Giữ nguyên vì khớp nguồn: Woodward (Oklahoma Historical Society ghi "the state's first commercial-grade cattle auction"), số liệu Washington từ HistoryLink 2020 (trên trang đã ghi rõ năm), diện tích alfalfa New Mexico (NASS: 115.000 acre), mọi thứ hạng bang ghi "our count". Thứ hạng quận 2022 khớp hồ sơ quận NASS, trừ ba quận không mở được file nên chưa kiểm trực tiếp: Greene MO (hạng 23 bò), Fayette KY (hạng 1 ngựa, hạng 50 bò) và Bond IL (hạng 27 sữa). Đã sửa: Billings (báo cáo 14/12 không có câu "last Monday sale", nay dẫn theo ngày phát hành ở ESMIS), Greeley (bỏ câu 70–80% cừu Mỹ, vốn là lời chủ tịch Mountain States Rosen), Joplin (bài Drovers viết lại từ podcast, không có ngày), Knoxville IA (NASS giấu số một số quận), Virginia (bỏ số "30 bang"), Springfield và Kingsville MO (Missouri hạng 3 về bò thịt, không phải hạng 2), và ba trang Missouri ghi tổng số trại thành số trại có bò.
8. **Torrington WY** (2103/2101): lấy được lúc 14:20 UTC 15/12, đã dựng. Không còn vấn đề đã biết.
9. **Arthur IL** còn một báo cáo phiên thứ Bảy theo mùa (AMS 3872) chưa thêm.
10. **Email** `contact@barnticker.com` đã ghi trên site nhưng **chưa nhận được thư** cho tới khi mua domain và bật Email Routing.
11. **Chưa có `sitemap.xml` cho trang**, chỉ có `/image-sitemap.xml`. Cần thêm trước khi ra mắt.
12. **CPU cron**: mỗi lượt có trang mới là dựng lại 12 hub + trang chủ + toàn bộ ~63 trang nội dung + sitemap (lượt gần đây dựng 75–119 trang). Observability đang tắt nên chưa biết CPU thật **[Chưa kiểm]**. Ý tưởng tối ưu nếu cần: chỉ dựng lại trang nội dung khi token nó dùng đổi giá trị, hoặc dựng nội dung 1 lần/ngày.
13. **File `agri_pages_plan.csv` của [A06]** có URL trùng và primary keyword lệch. Không sửa file gốc; site dùng `src/content/keywords.json` làm chuẩn.
14. Lượng nội dung lặp trong khung template (đo 15/12): barn ~340 chữ chung, bang bò ~400, chợ cỏ ~290, bang cỏ ~170. Tỷ lệ 6-gram chung 0,33–0,47 (gồm cả nhãn bảng). Không trang nào bị đánh giá thin; `/states/` mỏng nhất đã được viết thêm ~1.266 chữ.

---

## 11. Kế hoạch

### 11.1 Việc ngay (16/12)

1. **Kiểm lúc 11:30 VN (04:30 UTC) ngày 16/12** (DUY: "Hẹn kiểm 11:30 mai", sau đó "Giữ 11:30"):
   - Xem bảng `runs`: lượt 02:20 và 04:20 UTC có lỗi không, còn nguồn nào `last_report_date IS NULL` không.
   - Với mỗi trang mới (khoảng 53 trang dữ liệu đợt 2 + near-me + 5 trang chợ theo bang): trang tồn tại, ≥ 3 ảnh (`json_array_length(json_extract(meta,'$.imgs'))`), không lộ `{{`, NaN, undefined, null; chấm `rankmath_check.py` ≥ 80.
   - Rushville VA hiển thị đúng bang.
   - Trang nào chưa lên thì ghi rõ để kiểm lại sau lượt 14:20 UTC (21:20 VN).
   - Lưu ý: trong app Claude Duet vẫn còn một lịch kiểm tự động lúc 04:30 UTC 16/12. Nếu DUY làm việc này trong Claude Desktop thì có thể hai bên cùng kiểm; kết quả không xung đột vì chỉ đọc.
2. **Hỏi lại DUY câu Arkansas 43 hay 35** nếu chưa trả lời. Khi có câu trả lời: sửa file `places/*.json` tương ứng, push, đánh dirty trang đó. **[DUY quyết]**
3. Cập nhật `README.md` cho đúng hiện trạng (không đổi gì trên site).

### 11.2 Mở rộng (các hướng đã đề xuất cho DUY, chờ DUY chọn) **[DUY quyết]**

A. **Thêm chợ có báo cáo USDA**: Tama IA (~870 lượt/tháng), North Platte NE (670), Toppenish WA (530), Buffalo MO (510, cừu dê), Belen NM (500), cùng khoảng 170 báo cáo chợ nhỏ chưa có trong `sources` (KY, TN, AL, GA, MS, MO, VA, NC, SC, FL, WV). Thêm Arthur IL phiên thứ Bảy (3872). Chợ video (Superior Livestock ~4.400 từ khóa, Western Video) chưa làm, cần kiểm có báo cáo AMS không.
B. **Thêm trang chợ theo bang** cho các bang còn lại có barn AMS. Ohio (870) và Michigan (510) không có barn AMS.
C. **Mở sang giá ngũ cốc**: lượt tìm lớn nhất kế hoạch, nhưng là phần mới hoàn toàn: chỉ dùng báo cáo AMS theo vùng (không futures, không cash bids công ty). Sau đó mới viết bài ngũ cốc, đất, mưa, chi phí đầu vào.
D. **Các dòng còn lại của kế hoạch bài viết** (`articles_plan.csv`): phạm vi 148 dòng của 4 hub (bò, cỏ, chợ, cừu dê) gần như đã xong; phần còn lại chủ yếu trùng, rác, hoặc lạc đề. Các hub khác chờ trang dữ liệu.
E. **Chống thin thêm**: so cùng kỳ năm trước và mùa vụ (cần lịch sử dài hơn, tức là lấy lùi thêm báo cáo, tốn D1), trang lưu từng phiên (archive) cho barn.
F. **Ảnh cho từng chợ**: hiện ảnh chung theo chủ đề và vùng; ảnh đúng chợ chỉ dùng khi chắc là đúng nơi.
G. Đếm lại độ phủ từ khóa sau các đợt 15/12 và cập nhật file xlsx.

Thứ tự gợi ý (DUY chưa duyệt): 11.1 → A (5 chợ lớn trước) → G → kiểm mobile → chờ DUY về ra mắt → C.

### 11.3 Danh sách ra mắt (chỉ làm khi DUY nói ra mắt) **[DUY quyết từng bước]**

1. DUY tự mua **barnticker.com** (Claude không mua).
2. Gắn custom domain cho Worker `barnticker` trong Cloudflare (Workers & Pages → barnticker → Settings → Domains & Routes), cả `barnticker.com` và `www` (redirect www → apex). Có thể thêm `routes`/`custom_domain` trong `wrangler.jsonc`.
3. Bật **Cloudflare Email Routing** cho `contact@barnticker.com` chuyển về hộp thư DUY chọn (DUY cung cấp địa chỉ nhận).
4. **Mở index**: đổi `LAUNCHED = true` trong `src/release.js` (một dòng duy nhất, từ 27/12/2026). Khi đó chỉ `barnticker.com` mở cho Google; `workers.dev` vẫn noindex và robots.txt vẫn chặn. Trước khi đổi, kiểm mọi trang trong D1 đã dựng lại không còn meta noindex: `SELECT COUNT(*) FROM pages WHERE html LIKE '%name="robots"%'` phải bằng 0.
5. **Lịch đăng guide** (DUY 27/12: chỉ lên vài bài, còn lại đăng từ từ): cũng ở `src/release.js`. Danh sách `LAUNCH` mở ngày `LAUNCH_DAY`, danh sách `QUEUE` mỗi ngày mở 1 bài. Bài chưa mở trả 404 trên domain, không có trong sitemap, link tới nó tự được gỡ; trên `workers.dev` vẫn xem được. **Bài mới phải thêm vào `QUEUE`**, nếu không sẽ không bao giờ mở. Nếu dời ngày ra mắt thì đổi `LAUNCH_DAY`.
6. Kiểm canonical, og:url, JSON-LD đều là `https://barnticker.com` (hằng `DOM` trong `src/html.js` đã đúng).
7. Kiểm mobile thật ở 360–390px trên trang chủ, barn, bang, chợ cỏ, bài viết, near-me.
8. Thêm site vào **Google Search Console** (DUY xác minh quyền sở hữu domain), gửi `sitemap.xml` và `image-sitemap.xml`. Theo Doc quy trình SEO: phát hành theo đợt, mở đợt sau khi ≥ 70% đã index **[DUY quyết cách chia đợt]**.
9. ~~Kiểm lại các câu "mềm" ở mục 10.7 và câu Arkansas.~~ Đã xong 22/12/2026.
10. Cân nhắc bật observability tạm thời để đo CPU cron sau ra mắt.

---

## 12. Tài nguyên và đường dẫn

### Repo và hạ tầng
- Repo: https://github.com/duycan2000/barnticker.com (public, nhánh `main`)
- Site preview: https://barnticker.duy-phunghoang.workers.dev (noindex)
- Worker: `barnticker` (tài khoản Cloudflare "Default" của DUY)
- D1: `barnticker`, id `b1e26804-6db2-45da-81fc-e76c989700b7`

### Thư mục dự án trong app Claude Duet (không có sẵn trong Claude Desktop trừ khi DUY tải về)
`/mnt/project-files/agri-template/`: `HANDOVER.md` (file này), `IMAGE-RULES.md`, `agent-team/`, `reports/barnticker_keyword_coverage_2026-12-13.xlsx`, `index.html` (mẫu trang chủ), `templates/`, `templates-src/`, `logo/`. Ghi chú làm việc của từng task: `/mnt/project-files/.task-notes/*/working-notes.md`. Hầu hết nội dung quan trọng đã có trong repo (`docs/`, `design/`, `public/logo/`). Thứ chỉ có ở thư mục dự án: file xlsx độ phủ từ khóa, moodboard gốc.

### Dự án [A06] Agriculture Niche (project khác của DUY trong Claude)
Các file kế hoạch:
- `agri-keywords-v2/agri_pages_plan.csv`: kế hoạch trang và cụm từ khóa (có URL trùng, primary keyword lệch).
- `agri-keywords-v2/articles_plan.csv`: kế hoạch 558 bài viết (cột phase 1/2/3, hub, từ khóa, volume).
- `agri-keywords-v2/internal_links_agri.csv` / `.jsonl`: kế hoạch internal link.
- `agri-keywords-v2/agri_keywords_full_merged.csv`, `agri_keywords_excluded_noise.csv`, `agri_keywords_semrush.csv`: từ khóa.
- `agri-keywords-v2/sale_barn_state_assignment.csv`, `scripts/ams_markets.csv`: danh sách sale barn và chợ AMS.
- `agri-keywords-v2/serp_check_phase1.csv`, `serp_top10_detail.csv`: kiểm SERP.
- `Agriculture Analysis.pdf`, `HANDOVER_Weather_Field_Conditions_US.md`, `Weather_Field_Conditions_Keywords_US.xlsx`: nghiên cứu ban đầu (thời tiết/điều kiện đồng ruộng, chưa dùng).
Việc còn mở ở [A06] từ 12/12: 242 sale barn cần xem tay, tiêu đề bài nhóm C, khoảng 9.000 từ khóa chưa có KD.

### Tài liệu trên claude.ai (DUY mở bằng tài khoản Claude của mình)
- Đề xuất MVP: https://claude.ai/artifact/67GwtsXDjiAdSKFMpQAvrj
- Quy trình SEO [A06]: https://claude.ai/artifact/XZfLs5b8aYZC789Fk8EVML
- Mẫu trang chủ: https://claude.ai/artifact/7hGdVY7B4GVNKMuiLZ1A1T
- 16 template trang con: https://claude.ai/artifact/NNK1hqTupRREgRJ75oQxeC
- 5 phương án logo: https://claude.ai/artifact/64z9tZqkjErvmCBaAip4Hs

---

## 13. Truy vấn D1 hữu ích

```sql
-- Tổng quan trang
SELECT kind, COUNT(*) n, SUM(dirty) dirty, MAX(updated_at) last FROM pages GROUP BY kind;
-- Nguồn chưa lấy hoặc lỗi
SELECT slug_id, page, last_status FROM sources WHERE last_report_date IS NULL OR last_status NOT LIKE 'ok%';
-- Nhật ký cron
SELECT id, started_at, substr(note,1,400) FROM runs ORDER BY id DESC LIMIT 5;
-- Trang thiếu ảnh hoặc lỗi dựng
SELECT path, kind FROM pages WHERE meta IS NOT NULL AND (json_array_length(json_extract(meta,'$.imgs')) < 3 OR json_extract(meta,'$.error') IS NOT NULL);
-- Trang lộ placeholder
SELECT path FROM pages WHERE html LIKE '%{{%' OR html LIKE '%NaN%' OR html LIKE '%undefined%';
-- Tìm báo cáo AMS cho một thị trấn
SELECT slug_id, report_title, markets FROM catalog WHERE report_title LIKE '%Tama%' OR markets LIKE '%Tama%';
-- Đánh dirty để dựng lại
UPDATE pages SET dirty = 1 WHERE path = '/hay-auctions/rushville-va/';
```

---

## 14. Prompt đầu tiên dán vào Claude Desktop

```
Mình đang làm tiếp dự án BarnTicker (barnticker.com). Hãy đọc kỹ file docs/HANDOVER.md trong repo
github.com/duycan2000/barnticker.com (nhánh main) trước khi làm gì. Tuân thủ mục 2 (quy tắc của mình):
không GitHub Actions, Workers cron trên gói $5 dùng chung nên phải tiết kiệm CPU/D1, mỗi trang ≥ 3 ảnh
tối ưu Rank Math, nền sáng mặc định, nội dung có nguồn và viết như người, site vẫn noindex cho tới khi
mình nói ra mắt. Không bao giờ đọc hay in giá trị secret AMS_API_KEY.

Việc đầu tiên: làm mục 11.1 (kiểm các trang mới sau lượt cron 04:20 UTC ngày 16/12: ảnh, Rank Math,
tên bang Rushville VA), rồi báo mình ngắn gọn bằng tiếng Việt: trang nào ổn, trang nào lỗi, việc gì
cần mình quyết. Đừng làm bước nào có ghi [DUY quyết] khi chưa hỏi mình.
```
