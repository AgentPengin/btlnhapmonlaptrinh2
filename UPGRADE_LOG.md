# LOOPBACK — Nhật ký nâng cấp

Quy trình mỗi vòng: **nghiên cứu → đề xuất → xác minh bằng simulator → áp dụng → đánh giá**.
Simulator: `balance_sim.js` — trích sim thật từ `index.html`, optimizer hill-climb nhiều restart
tìm cách xếp gần tối ưu cho từng tay bài (đã kiểm chứng = 100% brute-force ở ray 6/tay 8,
24 tay ngẫu nhiên), mô phỏng 3 lượt/màn (mỗi lượt lấy max của 2 tay nhờ đổi tay) với bộ bài +
module của "người chơi khá" theo tiến trình. Đây là trần kỹ năng; người thật thấp hơn.

Nguồn nghiên cứu:
- Balatro: editions (Foil/Holo/Polychrome/Negative), vouchers vĩnh viễn, endless sau ante 8,
  shop là lớp ngẫu nhiên chính — https://teemo.dev/game-design/balatro/systems/enhancements-editions-and-seals-rules/
  và https://saschb2b.github.io/game-mechanics/games/balatro/jokers
- Slay the Spire: draft 1-of-3 có quyền skip, deck thinning (bỏ bài mạnh như thêm bài),
  input randomness (ngẫu nhiên trước quyết định, không sau) — https://hayao.dev/docs/codex/anchor-slay-the-spire
  và https://datafield.dev/video-game-design/part-02/chapter-10/case-study-02.html

---

## Vòng 1 — Rõ nghĩa, cân bằng lại, chip mới

### Phản hồi người chơi
Pengin không hiểu chip ↻ "+1 là cộng 1 gì". → Audit toàn bộ mặt chip/module/quầy:
- ↻ đổi mặt thành **↻+1● / ◀ NẠP ĐÈN ▶**, mô tả ghi rõ "+1● ĐÈN cho 2 chip kề bên… Đèn = số lần chip còn kích hoạt được".
- ≡ → **≡◀ COPY TRÁI**; ←2 → **LÙI 2 KHE**; +2 → **NHÂN +**; ×2 → **NHÂN ×**; tutorial nhịp 2 giải thích đèn ngay tại chỗ.
- Thanh thông tin chip dưới ray: hover/chạm chip ở bất cứ đâu (tay, ray, quầy, bộ bài) đều hiện mô tả 1 dòng.
- Lần đầu 1 loại chip xuất hiện trong tay: banner giới thiệu 1 dòng.

### Phát hiện cân bằng (baseline, optimizer)
Mục tiêu cũ (450 → 240.000) thấp hơn trần tối ưu **12–18×** ở màn 1–3 và hàng triệu lần ở cuối game:
module NỔ CUỐI/ÉP XUNG nhân đôi hiệu ứng ×N trong vòng lặp làm điểm nổ số mũ
(màn 4 median tổng 3 lượt 12,7 triệu; màn 9 ~e13). Tần suất chip trong cách xếp tối ưu:
×2 83%, ≡ 79%, ←2 62%, ↻ chỉ 36% (nhịp là phanh chính, không phải đèn).

### Xác minh → quyết định
| Đề xuất | Số đo | Quyết định |
|---|---|---|
| NỔ CUỐI ×3 lần như brief | module riêng lẻ ×26 điểm (median 1 lượt 7.680 → 197.120) | **Nerf**: +1 lần kích hoạt, đúng **1 vụ nổ/lượt** (canh chip nào cháy trước) → ×1,9 |
| ÉP XUNG nhân đôi cả hiệu ứng mượn của ≡ | ×9,2 | **Nerf một phần**: không nhân đôi hiệu ứng mượn; giá 8 → 12🪙 |
| ĐỆM NHỚ chỉ +CỘNG | ×2,1, yếu dần cuối game | **Buff**: thêm +chuỗi NHÂN → ×2,75 |
| TRÀN VÒNG ×2 | ×1,0 median (build-around) | **Buff** ×3 + nạp 1● khe cuối, giá 6🪙 |
| NẾU >100 | ×0,83 median | **Buff**: ngưỡng ≥50, nhảy miễn nhịp +10 CỘNG, giá 6🪙 |
| Chip VÀNG +10🪙 | dùng trong 22% cách xếp tối ưu (chưa tính tiền) | **Nhận**: kinh tế là quyết định thật; trần 🪙5/lượt chống farm |
| Chip HÚT ĐÈN ×3🦇 | dùng 68%, median màn 7 ×2,1 | **Nhận**: mạnh nhưng ăn đèn hàng xóm, giá 9🪙 |
| Chip THÊM NHỊP +2⏱ | dùng 3% (slot + nhịp kích hoạt ăn hết lãi) | **Buff** +10 CỘNG +3 nhịp → dùng 24%. Nhận |
| Chip NHẢY TỚI →2 | dùng 2% | **Loại**: xếp tự do thì nhảy tới bị thống trị hoàn toàn (cứ đừng đặt chip) |
| Chip ĐIỀU KIỆN ?×2 | dùng 66%, median màn 7 ×1,4 | **Nhận**: ngưỡng CỘNG≥50 tạo quyết định thứ tự |
| Xem trước điểm trước RUN | — | **Loại**: giết khoảnh khắc khám phá vòng lặp; thay bằng callout 🔁 VÒNG ×N / 🔥 CHUỖI / slow-mo nhịp cuối |

### Áp dụng vòng 1
- 4 chip mới vào quầy (vàng/hút đèn/thêm nhịp/điều kiện), tiền vàng cộng sau lượt, nhịp động khi ⏱ kích hoạt.
- Mục tiêu retune theo median optimizer (~10% trần, người thường restart-ít đo được ~1/3–1/10 trần):
  450→**800**, 1.000→**2.500**, 2.200→**5.000**, 4.800→**15.000**, 10.500→**22.000**,
  23.000→**45.000**, 50.000→**700.000**, 110.000→**1.400.000**, 240.000→**2.800.000**.
  (Màn 7 nhảy vọt vì ray 8 khe + ×3/←3; không có hàng hiếm trần vẫn ~1,9tr/3 lượt nên 700k khả thi.)
- Số lớn hiển thị gọn: ≥10tr → "12,34 tr", ≥10tỷ → "x,xx tỷ".
- Test: 20 → **30/30** (5 ví dụ gốc 300/800/1.200/2.400/4.800 vẫn khớp).

### Đánh giá sau vòng 1 → đầu vào vòng 2
- Shop vẫn là "mua cái gì ra cái đó": thiếu **lựa chọn** (StS draft 1-of-3, Balatro pack).
- Module TRÀN VÒNG/NẾU ≥50 yếu theo median nhưng là build-around → cần cho **chọn 1 trong 2 module** thay vì random 1.
- Chưa có trục tiến triển dài hạn trong ván (voucher) và chưa có lý do chơi tiếp sau màn 9 (endless).
- Chip giống hệt nhau mãi mãi → editions tạo "chip của riêng mình" như Balatro.

---

## Vòng 2 — Lựa chọn, tiến triển dài hạn, vô tận

### Đề xuất (từ đánh giá vòng 1 + nghiên cứu)
Balatro: editions/vouchers/endless; Slay the Spire: draft 1-of-3 có skip, deck thinning là quyết định thật.

### Xác minh (probe trên bộ bài màn 5, median 1 lượt, baseline 40.500)
| Đề xuất | Số đo | Quyết định |
|---|---|---|
| Edition BẠC +10 CỘNG / CẦU VỒNG +2 NHÂN / MẠ VÀNG +🪙1 (gắn lên 3 chip) | 40.800 / 44.640 / 32.620 (chưa tính tiền); mọi chip có edition: 96.000 (×2,4 trần) | **Nhận**: 18% chip quầy, 30% trong gói, giá +2/+3/+2🪙. ≡ mượn hiệu ứng không mượn edition |
| Phiếu +2 nhịp | 40.800 (~0%: đèn là phanh khi nhịp dài) | Nhận, giá rẻ 6🪙 (build-around với ⏱/↻) |
| Phiếu bốc +1 chip | 44.640 (+10%) | Nhận, 9🪙 |
| Phiếu +1 đổi tay | ước lượng +~15% (max của 3 tay thay vì 2) | Nhận, 8🪙 |
| Phiếu +1 lượt/màn | +33% tổng điểm màn theo cấu trúc | Nhận, đắt nhất 14🪙 |
| Gói chip chọn 1/3, được skip | giá trị lựa chọn (StS) + nhắc deck thinning ngay trong UI | Nhận, 5🪙, 1 gói/quầy |
| Module chọn 1 trong 2 | module build-around (TRÀN VÒNG/NẾU ≥50) yếu theo median, random 1 cái là phạt may rủi | Nhận |
| ♾ Vô tận sau màn 9 | median 1 lượt màn 9 (optimizer) 7,09tr; mục tiêu ×2,3/màn → màn 10: 6,44tr, màn 12: 34tr | Nhận: sếp luân phiên cắt nhịp/khe cháy/nhảy đắt mỗi 3 màn |

### Áp dụng vòng 2
- Editions (viền bạc/cầu vồng/mạ vàng + tag trên mặt chip), phiếu vĩnh viễn 4 loại,
  gói chip 1/3 có skip, module chọn 1/2, vô tận sau màn 9, trợ giúp cập nhật.
- Kiểm chứng cuối (`node balance_sim.js final 40`): median tổng 3 lượt / mục tiêu =
  màn 1: 10,3× · 2: 9,0× · 3: 7,4× · 4: 7,8× · 5: 6,2× · 6: 5,6× · 7: 24× · 8: 29× · 9: 14×
  (optimizer xếp gần tối ưu + đổi tay; người thường đo được thấp hơn trần ~3–10×,
  màn 7–8 trần cao nhờ hàng hiếm ×3/←3 — không có hàng hiếm vẫn qua được mục tiêu).
- Không loại chip nào thống trị tuyệt đối: ×2 83%, ≡ 76%, ←2 60%, ↻ 44%, ?×2 26%, ×3🦇 10%.
- Test: **35/35** (thêm edition + chip mới + nerf module), JS qua `node --check`,
  DOM smoke test chạy tutorial/quầy/gói/vô tận không lỗi runtime.
  Chưa kiểm chứng trực quan (không có trình duyệt headless) — Pengin là QA hình ảnh.

### Đánh giá → vòng 3 (chưa làm)
- **Seeded run** (?seed= trong URL, chia sẻ ván) và **stakes** (độ khó tăng dần sau khi phá đảo).
- Sếp mới: cấm ≡, ray ngược (Đầu Đọc đi phải→trái), chip ngẫu nhiên bị khóa đèn.
- Màn hình bộ sưu tập (chip/module đã gặp), lưu ván đang chơi (localStorage).
- Nhạc nền procedural + hiệu ứng near-miss khi thiếu <10% mục tiêu.
- Cân bằng tiếp bằng dữ liệu chơi thật của Pengin: màn nào chết nhiều nhất thì chỉnh màn đó.
