# LOOPBACK 🔁

> Viết lỗ hổng cho bộ chấm điểm.

Game roguelike deckbuilder trên **một thanh ray duy nhất**: xếp chip lên ray, bấm **RUN**,
Đầu Đọc quét trái → phải và bị chính các chip điều khiển — kể cả đá ngược lại để chạy vòng lặp.
Điểm = **CỘNG × NHÂN**. Hai cái phanh chống vòng lặp vô tận: **đèn ●** của từng chip
(chạm 1 lần cháy 1 đèn) và **ngân sách nhịp** (14 nhịp/lượt).

**Chơi ngay:** mở `index.html` bằng trình duyệt (1 file duy nhất, không cần cài gì, chạy offline).

Cùng 6 chip `[+15] [+2] [×2] [≡] [↻] [←2]`, cách xếp khác nhau cho điểm khác nhau trời vực:
xếp thẳng **300** → vòng lặp non tay **800** → vòng tự nuôi **2.400** → đổi ←3 thành **4.800**.

## Cách chơi

1. Kéo chip từ tay bài lên ray (kéo-thả hoặc chạm chip rồi chạm khe). Bốc thừa chip so với số khe — chọn chip nào lên ray là quyết định của bạn.
2. Bấm **RUN**. Đầu Đọc quét, chip cháy đèn, cáp cam cho thấy chip nhảy đá Đầu Đọc về đâu.
3. Gom đủ điểm mục tiêu trong 3 lượt để qua màn. 9 màn, sếp ở màn 3/6/9 siết luật máy
   (cắt nhịp, khe cháy, nhảy đắt). Qua màn 9 mở chế độ **♾ Vô tận**.
4. Giữa các màn vào **quầy linh kiện**: mua chip, chọn 1 trong 2 module bẻ luật,
   mua phiếu nâng cấp vĩnh viễn, mở gói chip chọn 1/3, thêm đèn, bỏ chip rác.

## Chip

| Chip | Tên | Hiệu ứng |
|---|---|---|
| +8 / +15 / +30 | CỘNG | Cộng vào CỘNG (●●● / ●● / ●●) |
| +2 / +4 | NHÂN + | Cộng vào NHÂN |
| ×2 / ×3 | NHÂN × | Nhân NHÂN (×3 chỉ 1●) |
| ≡◀ | COPY TRÁI | Kích hoạt lại hiệu ứng chip ngay bên trái, miễn phí — kể cả khi nó đã cháy hết đèn |
| ↻+1● | NẠP ĐÈN | Nạp +1● đèn cho 2 chip kề bên (trừ ↻ khác) |
| ←2 / ←3 | LÙI KHE | Đá Đầu Đọc lùi 2/3 khe |
| +10🪙 | VÀNG | +10 CỘNG và +🪙1 mỗi lần kích hoạt (tối đa 🪙5/lượt) |
| ×3🦇 | HÚT ĐÈN | NHÂN ×3 nhưng hút 1● của 2 chip kề bên |
| +3⏱ | THÊM NHỊP | +10 CỘNG và +3 nhịp cho lượt này (1●) |
| ?×2 | ĐIỀU KIỆN | CỘNG ≥ 50 thì NHÂN ×2, chưa đủ thì +20 CỘNG |

Chip ở quầy đôi khi có **edition**: ✦BẠC (+10 CỘNG), 🌈CẦU VỒNG (+2 NHÂN),
✨MẠ VÀNG (+🪙1) — áp dụng mỗi lần chip đó kích hoạt.

## Module (bẻ luật máy, tối đa 5)

| Module | Hiệu ứng |
|---|---|
| ⤾ TRÀN VÒNG | Nhảy lọt mép trái → cuốn sang khe cuối, ×3 NHÂN, +1● cho chip khe cuối |
| ✦ NỔ CUỐI | Chip đầu tiên cháy hết đèn trong lượt kích hoạt thêm 1 lần (×2 thành ×4) |
| ▦ ĐỆM NHỚ | Kích hoạt cùng loại liên tiếp: +10×chuỗi CỘNG, +chuỗi NHÂN |
| ⚡ ÉP XUNG | Mỗi lần chạm đốt 2● nhưng kích hoạt 2 lần (không nhân đôi hiệu ứng mượn của ≡) |
| ≥50 NẾU ≥50 | CỘNG ≥ 50 thì chip nhảy miễn nhịp và +10 CỘNG |

**Phiếu** (vĩnh viễn): +2 nhịp/lượt · +1 đổi tay · bốc +1 chip · +1 lượt/màn.

## Kiểm thử & cân bằng

```bash
node test_sim.js        # 35 test luật chơi, gồm 5 ví dụ 300 → 4.800
node balance_sim.js final 40   # mô phỏng cân bằng: optimizer tìm cách xếp tối ưu từng tay bài
```

Quá trình thiết kế/nâng cấp (nghiên cứu → xác minh bằng simulator → áp dụng) ghi ở
[UPGRADE_LOG.md](UPGRADE_LOG.md).

## Cấu trúc

- `index.html` — toàn bộ game (HTML/CSS/JS, âm thanh Web Audio tự sinh, không asset ngoài)
- `test_sim.js` — test luật chơi, trích sim thật từ `index.html`
- `balance_sim.js` — simulator cân bằng + optimizer cách xếp
- `UPGRADE_LOG.md` — nhật ký vòng lặp nâng cấp
