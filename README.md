# LOOPBACK ✦ Trải Bài Hoàng Đạo

> Xếp lá bài. Bẻ cong số phận. Ép vòng hoàng đạo quay vượt khỏi tầm kiểm soát.

Game roguelike deckbuilder kiểu Balatro trên **một trải bài tarot duy nhất**: xếp lá bài
hành tinh lên bàn nhung chàm, bấm **RUN**, ánh trăng quét trái → phải và bị chính các
lá bài điều khiển — kể cả bị sao chổi kéo ngược lại để chạy vòng lặp.
Điểm = **CỘNG × NHÂN**. Hai cái phanh chống vòng lặp vô tận: **sao ✦** của từng lá
(quét trúng 1 lần tắt 1 sao) và **ngân sách nhịp ⏳** (14 nhịp/lượt).

**Chơi ngay:** mở `index.html` bằng trình duyệt (1 file duy nhất, art nhúng sẵn,
không cần cài gì, chạy offline).

Cùng 6 lá `[Mặt Trời +15] [Sao Kim +2] [Sao Hỏa ×2] [Song Tử ≡] [Mặt Trăng ↻] [Sao Chổi ←2]`,
cách xếp khác nhau cho điểm khác nhau trời vực:
xếp thẳng **300** → vòng lặp non tay **800** → vòng tự nuôi **2.400** → đổi ←3 thành **4.800**.

## Cách chơi

1. Kéo lá từ tay bài (xòe quạt ở dưới) lên trải bài — kéo-thả hoặc chạm lá rồi chạm ô.
   Bốc thừa lá so với số ô: chọn lá nào lên bàn là quyết định của bạn.
2. Bấm **RUN**. Ánh trăng quét, lá tắt sao, sợi chỉ vàng cho thấy sao chổi kéo trăng về đâu.
3. Gom đủ điểm mục tiêu trong 3 lượt để qua màn. 9 màn, **Nhật Thực / Nguyệt Thực /
   Sao Chổi Đen** ở màn 3/6/9 siết luật số phận (cắt nhịp, ô bị che, lùi đắt).
   Qua màn 9 mở chế độ **♾ Vô tận**.
4. Giữa các màn vào **Quầy Bói Toán 🔮**: mua lá mới, thỉnh 1 trong 2 **lá Ẩn Chính**
   bẻ luật, mua bùa nâng cấp vĩnh viễn, mở gói bài chọn 1/3, nạp sao, bỏ lá rác.

## Lá bài hành tinh

| Lá | Glyph | Hiệu ứng |
|---|---|---|
| Bình Minh / Mặt Trời / Siêu Tân Tinh | +8 / +15 / +30 | Cộng vào CỘNG (✦✦✦ / ✦✦ / ✦✦) |
| Sao Kim / Sao Mộc | +2 / +4 | Cộng vào NHÂN |
| Sao Hỏa / Hỏa Tinh | ×2 / ×3 | Nhân NHÂN (×3 chỉ 1✦) |
| Song Tử | ≡◀ COPY TRÁI | Kích hoạt lại hiệu ứng lá ngay bên trái, miễn phí — kể cả khi nó đã tắt hết sao |
| Mặt Trăng | ↻+1✦ NẠP SAO | Nạp +1✦ sao cho 2 lá kề bên (trừ ↻ khác) |
| Sao Chổi / Sao Chổi Lớn | ←2 / ←3 | Kéo ánh trăng lùi 2/3 ô |
| Đồng Xu | +10🪙 | +10 CỘNG và +🪙1 mỗi lần kích hoạt (tối đa 🪙5/lượt) |
| Dơi Đêm | ×3🦇 HÚT SAO | NHÂN ×3 nhưng hút 1✦ của 2 lá kề bên |
| Đồng Hồ Cát | +3⏱ | +10 CỘNG và +3 nhịp cho lượt này (1✦) |
| Nhật Nguyệt | ?×2 | CỘNG ≥ 50 thì NHÂN ×2, chưa đủ thì +20 CỘNG |

Lá ở quầy đôi khi có **edition**: ✦BẠC (+10 CỘNG), 🌈CẦU VỒNG (+2 NHÂN),
✨MẠ VÀNG (+🪙1) — áp dụng mỗi lần lá đó kích hoạt.

## Lá Ẩn Chính (bẻ luật số phận, tối đa 5)

| Ẩn Chính | Hiệu ứng |
|---|---|
| ⤾ VÒNG NGÂN HÀ · TRÀN VÒNG | Lùi lọt mép trái → cuốn sang ô cuối, ×3 NHÂN, +1✦ cho lá ô cuối |
| ✦ MẶT TRỜI NỨT · NỔ CUỐI | Lá đầu tiên tắt hết sao trong lượt kích hoạt thêm 1 lần (×2 thành ×4) |
| ▦ ĐỀN PHA LÊ · ĐỆM NHỚ | Kích hoạt cùng loại liên tiếp: +10×chuỗi CỘNG, +chuỗi NHÂN |
| ⚡ NGỌN THÁP · ÉP XUNG | Mỗi lần chạm đốt 2✦ nhưng kích hoạt 2 lần (không nhân đôi hiệu ứng mượn của ≡) |
| ≥50 CÁN CÂN SỐ PHẬN · NẾU ≥50 | CỘNG ≥ 50 thì sao chổi miễn nhịp và +10 CỘNG |

**Bùa** (vĩnh viễn): +2 nhịp/lượt · +1 đổi tay · bốc +1 lá · +1 lượt/màn.

## Kiểm thử & cân bằng

```bash
node test_sim.js        # 35 test luật chơi, gồm 5 ví dụ 300 → 4.800
node balance_sim.js final 40   # mô phỏng cân bằng: optimizer tìm cách xếp tối ưu từng tay bài
```

Quá trình thiết kế/nâng cấp (nghiên cứu → xác minh bằng simulator → áp dụng) ghi ở
[UPGRADE_LOG.md](UPGRADE_LOG.md).

## Cấu trúc

- `index.html` — toàn bộ game (HTML/CSS/JS + art tarot nhúng base64, âm thanh Web Audio tự sinh)
- `art/slice.py` — script cắt sheet art thành từng lá (art gốc giữ ở máy dev; bản chơi đã nhúng sẵn art vào `index.html`)
- `test_sim.js` — test luật chơi, trích sim thật từ `index.html`
- `balance_sim.js` — simulator cân bằng + optimizer cách xếp
- `UPGRADE_LOG.md` — nhật ký vòng lặp nâng cấp
