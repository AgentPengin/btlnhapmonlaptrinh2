// Test sim LOOPBACK: trích CHIP_TYPES + simulate() từ index.html rồi chạy các ví dụ trong brief.
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/index.html", "utf8");
const start = html.indexOf("const CHIP_TYPES");
const end = html.indexOf("/*SIM_END*/");
if (start < 0 || end < 0) { console.error("Không tìm thấy sim trong index.html"); process.exit(1); }
const code = html.slice(start, end);
const { simulate } = new Function(code + "\nreturn { simulate, CHIP_TYPES };")();

const C = (type, pips) => ({ type, pips: pips == null ? 2 : pips });
let pass = 0, fail = 0;
function check(name, got, want) {
  const ok = got === want;
  console.log((ok ? "✓" : "✗") + " " + name + " → " + got + (ok ? "" : "  (mong đợi " + want + ")"));
  ok ? pass++ : fail++;
}
const run = (rail, opts) => simulate(rail, Object.assign({ ticks: 14 }, opts)).score;

// 5 ví dụ bắt buộc trong brief (mỗi chip 2●, CỘNG=10, NHÂN=1, 14 nhịp)
check("[+15][+2][×2][≡][↻] = 300 (25×12)",
  run([C("plus15"), C("plus2"), C("x2"), C("copy"), C("recharge")]), 300);
check("[+15][+2][←2][×2][≡][↻] = 800 (40×20)",
  run([C("plus15"), C("plus2"), C("jump2"), C("x2"), C("copy"), C("recharge")]), 800);
check("[+15][+2][×2][≡][←2][↻] = 1200 (25×48)",
  run([C("plus15"), C("plus2"), C("x2"), C("copy"), C("jump2"), C("recharge")]), 1200);
check("[+15][+2][×2][≡][↻][←2] = 2400 (25×96)",
  run([C("plus15"), C("plus2"), C("x2"), C("copy"), C("recharge"), C("jump2")]), 2400);
check("...đổi ←2 thành ←3 = 4800",
  run([C("plus15"), C("plus2"), C("x2"), C("copy"), C("recharge"), C("jump3")]), 4800);

// ≡ copy xác chết: ×2 chỉ 1●, cháy ngay lần đầu, ≡ vẫn copy được vỏ
// CỘNG 25; NHÂN: 1+2=3, ×2=6, ≡ copy ×2 (đã 0●) =12 → 300
check("≡ copy chip đã cháy đèn = 300",
  run([C("plus15"), C("plus2"), C("x2", 1), C("copy")]), 300);

// ↻ không nạp cho ↻ khác: [↻][↻][+15] — ↻ đầu không nạp được ai (hàng xóm là ↻),
// ↻ thứ hai nạp +15 (2→3● nhưng chỉ chạy 1 lần). CỘNG 25, NHÂN 1 → 25.
// Kiểm thêm pips cuối: ↻ đầu còn 1● (không được nạp lại), +15 còn 2●.
const r1 = simulate([C("recharge"), C("recharge"), C("plus15")], { ticks: 14 });
check("↻ không nạp ↻: điểm = 25", r1.score, 25);
check("↻ không nạp ↻: ↻ đầu còn 1●", r1.pips[0], 1);
check("↻ nạp chip thường: +15 còn 2● (được +1 rồi đốt 1)", r1.pips[2], 2);

// TRÀN VÒNG: [+15][←3] ở ray 4 khe: +15→25, ←3 lọt mép trái → cuốn sang khe cuối (trống)
// + ×2 NHÂN. Điểm 25×2=50. Không có module: kẹt khe 1, +15 chạy lần nữa → 40×1=40.
check("TRÀN VÒNG cuốn sang khe cuối + ×3 = 75",
  run([C("plus15"), C("jump3"), null, null], { modules: ["wrap"] }), 75);
check("Không module: nhảy lọt mép kẹt khe 1 = 40",
  run([C("plus15"), C("jump3"), null, null]), 40);

// NỔ CUỐI: ×2 với 1● cháy đèn cuối → kích hoạt thêm 1 lần = ×4. [+15][×2(1●)] → 25×4=100
// (bản gốc ×3 lần làm điểm phình ×1000 theo balance_sim — đã nerf, xem UPGRADE_LOG)
check("NỔ CUỐI: ×2 cháy đèn cuối thành ×4 = 100",
  run([C("plus15"), C("x2", 1)], { modules: ["race"] }), 100);

// ÉP XUNG: [+15] đốt 2● kích hoạt 2 lần → CỘNG 10+30=40
check("ÉP XUNG: +15 kích hoạt 2 lần = 40",
  run([C("plus15")], { modules: ["overclock"] }), 40);

// ĐỆM NHỚ: [+15][+15] lần hai cùng loại → +10 CỘNG, +1 NHÂN. (10+15+15+10)×(1+1)=100
check("ĐỆM NHỚ: chuỗi cùng loại = 100",
  run([C("plus15"), C("plus15")], { modules: ["cache"] }), 100);

// NẾU ≥50: [+30][+30][+30][←2] ticks=4. CỘNG 100 sau 3 chip; ←2 miễn phí nhịp + thưởng +10
// → quay lại +30 lần nữa (nhịp 4) → CỘNG 140. Không module: ←2 ăn nhịp 4, hết → 100.
check("NẾU ≥50: nhảy miễn phí nhịp +10 CỘNG = 140",
  run([C("plus30"), C("plus30"), C("plus30"), C("jump2")], { ticks: 4, modules: ["if100"] }), 140);
check("Không module, 4 nhịp: = 100",
  run([C("plus30"), C("plus30"), C("plus30"), C("jump2")], { ticks: 4 }), 100);

// Sếp cuối: nhảy đốt 2● → ←2 (2●) chỉ nhảy được 1 lần.
// [+15][+2][←2]: 25, NHÂN 3, nhảy về khe1 (+15→40), +2→NHÂN 5, ←2 đã cháy → 40×5=200
check("Sếp cuối: nhảy đốt 2● = 200",
  run([C("plus15"), C("plus2"), C("jump2")], { bossJumpBurn: true }), 200);

// ≡ nối ≡ lần ngược trái; ≡ cạnh khe trống thì xịt
check("≡≡ lần ngược: [+15][≡][≡] = 55", run([C("plus15"), C("copy"), C("copy")]), 55);
check("≡ cạnh khe trống xịt: [ ][≡][+15] = 25", run([null, C("copy"), C("plus15")]), 25);

// Hết nhịp cắt vòng lặp: ví dụ 2400 nhưng chỉ 6 nhịp → dừng ở NHÂN 12 → 300
check("Cắt nhịp 6: vòng lặp 2400 còn 300",
  run([C("plus15"), C("plus2"), C("x2"), C("copy"), C("recharge"), C("jump2")], { ticks: 6 }), 300);

// ===== Chip mới vòng 1 =====
// VÀNG: [+10🪙][+10🪙] CỘNG 30, tiền +2
const rg = simulate([C("gold"), C("gold")], {ticks:14});
check("VÀNG: điểm = 30", rg.score, 30);
check("VÀNG: tiền +2", rg.moneyEarned, 2);
// VÀNG trần 🪙5/lượt: vòng lặp ≡↻←2 với gold ở vị trí copy... xếp gold copy recharge jump
const rg2 = simulate([C("gold"),C("copy"),C("recharge"),C("jump2")], {ticks:14});
check("VÀNG: trần tiền 5/lượt", rg2.moneyEarned, 5);
// HÚT ĐÈN: [+15][×3🦇][+2] → CỘNG 25 (plus15 bị hút còn 1● sau khi đã chạy),
 // NHÂN: ×3 rồi +2 = 5 → 125. plus2 bị hút 2→1 rồi đốt 1 = 0●
const rv = simulate([C("plus15"), C("vamp"), C("plus2")], {ticks:14});
check("HÚT ĐÈN: 25×5 = 125", rv.score, 125);
check("HÚT ĐÈN: chip kề bị hút đèn", rv.pips[2], 0);
// THÊM NHỊP: [+3⏱][+15][←2] ticks=3: clock(+10 CỘNG,+3 nhịp→6), +15→35, ←2 về khe1,
 // clock đã cháy, +15→50, ←2→khe1, +15 cháy... CỘNG 50
check("THÊM NHỊP: kéo dài lượt = 50",
  run([C("clock",1), C("plus15"), C("jump2")], {ticks:3}), 50);
// ĐIỀU KIỆN chưa đủ CỘNG: [?×2] → +20 → CỘNG 30
check("ĐIỀU KIỆN CỘNG<50: +20 = 30", run([C("cond")]), 30);
// ĐIỀU KIỆN đủ: [+30][+15][?×2] CỘNG 55 ≥50 → NHÂN ×2 → 110
check("ĐIỀU KIỆN CỘNG≥50: ×2 = 110",
  run([C("plus30"), C("plus15"), C("cond")]), 110);
// NỔ CUỐI chỉ 1 vụ/lượt: [×2(1●)][×2(1●)] chip đầu nổ ×4, chip hai chỉ ×2 → NHÂN 8, CỘNG 10 → 80
check("NỔ CUỐI 1 vụ/lượt = 80",
  run([C("x2",1), C("x2",1)], {modules:["race"]}), 80);
// ÉP XUNG không nhân đôi hiệu ứng mượn của ≡: [×2][≡] ÉP XUNG: ×2 đốt2● chạy2 lần ×4,
 // ≡ đốt2● copy ×2 một lần ×2 → NHÂN 8 → 80
check("ÉP XUNG + ≡ không nhân đôi mượn = 80",
  run([C("x2"), C("copy")], {modules:["overclock"]}), 80);

// ===== Edition vòng 2 =====
const CE = (type, ed, pips) => ({type, ed, pips: pips == null ? 2 : pips});
// BẠC: [+15✦] → CỘNG 10+15+10=35
check("Edition BẠC +10 CỘNG = 35", run([CE("plus15","foil")]), 35);
// CẦU VỒNG: [+15🌈] → CỘNG 25, NHÂN 1+2=3 → 75
check("Edition CẦU VỒNG +2 NHÂN = 75", run([CE("plus15","holo")]), 75);
// MẠ VÀNG: [+15✨] → tiền +1
check("Edition MẠ VÀNG tiền +1",
  simulate([CE("plus15","gild")], {ticks:14}).moneyEarned, 1);
// ≡ mượn hiệu ứng không mượn edition: [×2🌈][≡] → ×2 kích hoạt: NHÂN 2+2=4;
 // ≡ copy ×2: NHÂN 8 (không +2 cầu vồng lần nữa) → CỘNG 10 → 80
check("≡ không mượn edition = 80", run([CE("x2","holo"), C("copy")]), 80);
// Edition của chính ≡ vẫn áp: [×2][≡🌈] → NHÂN 2, copy ×2 → 4, +2 cầu vồng → 6 → 60
check("Edition của ≡ tự áp = 60", run([C("x2"), CE("copy","holo")]), 60);

console.log("\n" + pass + " đạt, " + fail + " trượt");
process.exit(fail ? 1 : 0);
