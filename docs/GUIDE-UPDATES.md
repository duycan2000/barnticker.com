# Cập nhật số liệu gõ tay trong guide

Số trong `src/content/*.json` không tự đổi (trừ `{{token}}`). File này cho biết guide nào lấy số từ đâu, khi nào có số mới. Sau khi sửa xong, ghi ngày vào cột cuối.

## Cách làm
1. Tải nguồn bằng `curl -sSL` rồi `pdftotext -layout`. Đừng dùng WebFetch cho link cố định (`ams_3195.pdf`, `ams_3356.pdf`): nó có thể trả bản lưu cũ cả tháng.
2. Chỉ dùng số có trong nguồn. Nguồn chưa ra thì để nguyên số cũ kèm ngày của nó.
3. Sửa bảng, rồi tìm số cũ trong cả bài: `title`, `desc`, `lede`, FAQ, `sources`, và các bài khác dùng chung số đó (`grep` số cũ trong `src/content`).
4. Tính lại mọi phép tính dựa trên số đó, và đọc lại câu so sánh ("cao nhất", "giảm", "gần gấp đôi").
5. Đổi `upd[0]`, `upd[1]` và `modified`.
6. `node scripts/content-preview.mjs`, rồi `scripts/rankmath_check.py` cho từng trang đã sửa (từ 80 điểm).
7. Mở PR. DUY merge thì trang tự dựng lại ở lượt cron có trang cần dựng, không cần SQL.

## Mỗi tháng
| File | Nguồn | Khi nào có số mới | Số đang dùng |
|---|---|---|---|
| class-3-milk-price, milk-gallon-price | AMS `dymclassprices.pdf`, `dymadvancedprices.pdf` | cuối tháng hoặc đầu tháng sau; Class I ra trước khoảng ngày 23 | 30/12/2026 |
| class-3-milk-price (all-milk), corn-forecast (giá theo tháng) | NASS Agricultural Prices `agprMMYY` | cuối tháng (29/1, 26/2/2027) | 30/12/2026 |
| milk-gallon-price (giá kệ) | BLS qua FRED `APU0000709112` | khoảng giữa tháng | tháng 11/2026 |
| milk-gallon-price (30 thành phố) | AMS `ams_3356.pdf` | khoảng ngày 20 | 22/12/2026, trung bình cả năm |
| cattle-on-feed | NASS Cattle on Feed | 22/1, 19/2, 19/3/2027 | 18/12/2026 |
| corn-forecast | WASDE, ERS Feed Outlook | 12/1, 10/2, 10/3, 9/4/2027 | 10/12/2026 |
| cattle-price-forecast, cattle-prices-go-down, why-cattle-prices-high, lamb-goat-meat-price | WASDE, ERS Livestock Outlook (LDP) | LDP kế tiếp 19/1/2027 | LDP 16/12/2026 (riêng cattle-price-forecast còn dùng bản tháng 11) |

## Mỗi quý hoặc trước mùa vụ
| File | Nguồn | Số đang dùng |
|---|---|---|
| fertilizer-prices, anhydrous-ammonia, urea-fertilizer, learn-farm-costs | DTN hằng tuần, AMS `ams_3195.pdf` hai tuần một lần | DTN 21 đến 25/12/2026, AMS 24/12/2026 |
| what-is-a-drought (mục "now") | Drought Monitor Summary | 29/12/2026 |

## Theo mùa
- **12/1/2027** (Crop Production Annual Summary, WASDE, Cotton Ginnings): corn-bushels-per-acre, soybean-bushels-per-acre, corn-yield-calculator, corn-forecast, cotton-harvest, rice-harvest, peanut-harvest. Tìm thêm các bài nhắc "November 2026 forecast".
- **Giữa tháng 1**: average-rainfall-by-state (cột năm 2026 từ NOAA nClimDiv); `public/data/drought-history.json`, `rain-stations.json`, `rain-cities.json`, `soil-stations.json`.
- **29/1/2027** (Cattle, Sheep and Goats): how-many-beef-cattle-in-us, why-cattle-prices-high, cattle-prices-go-down và bài nào có số đàn 1/1/2026.
- **Trước 18/3/2027**: viết lại cattle-price-forecast cho năm 2027, bài này mở cuối cùng trong QUEUE.
- **Tháng 3**: crop-insurance (giá dự kiến); **31/3**: corn-forecast (Prospective Plantings).
- **Tháng 6**: cattle-auctioneer. **Tháng 7**: Cattle giữa năm. **Tháng 8**: farmland-prices, corn-cost-per-acre. **Tháng 11**: crop-insurance (giá thu hoạch).
