// Balance simulator LOOPBACK: trích sim thật từ index.html, tìm cách xếp tốt nhất
// cho một tay bài (hill-climb nhiều restart + kiểm chứng bằng brute-force ở cỡ nhỏ),
// rồi mô phỏng xác suất qua từng màn với bộ bài/module "người chơi khá" theo tiến trình.
// Chạy: node balance_sim.js [baseline|candidates|final] [trials]
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/index.html", "utf8");
const start = html.indexOf("const CHIP_TYPES");
const end = html.indexOf("/*SIM_END*/");
if (start < 0 || end < 0) { console.error("Không tìm thấy sim"); process.exit(1); }
const { simulate, CHIP_TYPES } = new Function(
  html.slice(start, end) + "\nreturn { simulate, CHIP_TYPES };")();

// RNG có seed để kết quả tái lập được
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
let rng = mulberry32(20261228);
const shuffle = a => { a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
const C = (type,pips,ed) => ({type, pips: pips==null?CHIP_TYPES[type].pips:pips, ed:ed||null});

// ---------- optimizer: tìm cách xếp điểm cao nhất cho 1 tay bài ----------
const cache = new Map();
function scoreRail(rail, opts){
  const key = rail.map(c=>c?c.type+":"+c.pips+(c.ed?"/"+c.ed:""):"_").join(",")+"|"+opts.ticks+"|"+(opts.modules||[]).join(".")+"|"+(opts.bossJumpBurn?1:0)+"|"+(opts.burntSlot==null?-1:opts.burntSlot);
  let v = cache.get(key);
  if (v===undefined){ v = simulate(rail, Object.assign({fast:true},opts)).score; cache.set(key,v); }
  return v;
}
function optimize(hand, nSlots, opts, restarts){
  restarts = restarts || 14;
  const burnt = opts.burntSlot==null ? -1 : opts.burntSlot;
  let best = null, bestScore = -1;
  const kindOrder = {base:0,multAdd:1,multMul:2,copy:3,recharge:4,jump:5};
  function tryArrangement(railIdx){
    // railIdx: mảng độ dài nSlots chứa index trong hand hoặc -1
    let cur = railIdx.slice();
    const toRail = a => a.map(i=>i<0?null:hand[i]);
    let curScore = scoreRail(toRail(cur), opts);
    for (let iter=0; iter<24; iter++){
      let improved = false;
      const used = new Set(cur.filter(i=>i>=0));
      const bench = hand.map((_,i)=>i).filter(i=>!used.has(i));
      // neighbors: swap 2 khe, swap khe<->bench, bỏ chip/thêm chip
      outer:
      for (let i=0;i<nSlots;i++){
        if (i===burnt) continue;
        for (let j=i+1;j<nSlots;j++){
          if (j===burnt) continue;
          [cur[i],cur[j]]=[cur[j],cur[i]];
          const s = scoreRail(toRail(cur), opts);
          if (s>curScore){curScore=s;improved=true;break outer;}
          [cur[i],cur[j]]=[cur[j],cur[i]];
        }
        for (const b of bench){
          const old=cur[i]; cur[i]=b;
          const s = scoreRail(toRail(cur), opts);
          if (s>curScore){curScore=s;improved=true;break outer;}
          cur[i]=old;
        }
        if (cur[i]>=0){ const old=cur[i]; cur[i]=-1;
          const s = scoreRail(toRail(cur), opts);
          if (s>curScore){curScore=s;improved=true;break outer;}
          cur[i]=old;
        }
      }
      if (!improved) break;
    }
    if (curScore>bestScore){ bestScore=curScore; best=cur.slice(); }
  }
  // seed 1: xếp theo loại (cộng -> nhân cộng -> nhân nhân -> copy -> nạp -> nhảy)
  const sorted = hand.map((c,i)=>i).sort((a,b)=>
    (kindOrder[CHIP_TYPES[hand[a].type].kind]??9)-(kindOrder[CHIP_TYPES[hand[b].type].kind]??9));
  const seedArr = new Array(nSlots).fill(-1); let p=0;
  for (let i=0;i<nSlots && p<sorted.length;i++){ if(i===burnt) continue; seedArr[i]=sorted[p++]; }
  tryArrangement(seedArr);
  // seed 2: vòng lặp kinh điển ở cuối ray nếu tay có đủ bộ
  for (let r=1;r<restarts;r++){
    const idx = shuffle(hand.map((_,i)=>i));
    const arr = new Array(nSlots).fill(-1); let q=0;
    for (let i=0;i<nSlots && q<idx.length;i++){ if(i===burnt) continue; if(rng()<0.92) arr[i]=idx[q++]; }
    tryArrangement(arr);
  }
  return {score:bestScore, rail:best.map(i=>i<0?null:hand[i])};
}
// brute-force exact cho cỡ nhỏ (kiểm chứng optimizer)
function exactBest(hand, nSlots, opts){
  const burnt = opts.burntSlot==null ? -1 : opts.burntSlot;
  const slots = []; for(let i=0;i<nSlots;i++) if(i!==burnt) slots.push(i);
  let best=-1; const rail=new Array(nSlots).fill(null); const used=new Array(hand.length).fill(false);
  (function rec(k){
    if (k===slots.length){ const s=scoreRail(rail,opts); if(s>best)best=s; return; }
    rail[slots[k]]=null; rec(k+1);
    const seen=new Set();
    for(let i=0;i<hand.length;i++){ if(used[i])continue;
      const sig=hand[i].type+":"+hand[i].pips; if(seen.has(sig))continue; seen.add(sig);
      used[i]=true; rail[slots[k]]=hand[i]; rec(k+1); used[i]=false; rail[slots[k]]=null; }
  })(0);
  return best;
}

// ---------- mô hình tiến trình ----------
const START_DECK = ["plus15","plus15","plus15","plus8","plus8","plus30","plus2","plus2","plus2","plus4","x2","x2","copy","copy","recharge","recharge","jump2","jump2"];
const TARGETS = [800,2500,5000,15000,22000,45000,700000,1400000,2800000];
function slotsFor(st){return st<=2?6:(st<=6?7:8)}
// snapshot bộ bài/module của "người chơi khá" ở từng màn (mua sắm hợp lý, tiền khả thi)
function snapshot(stage, extra){
  let deck = START_DECK.slice(), mods=[];
  const add=(t)=>deck.push(t), rem=(t)=>{const i=deck.indexOf(t); if(i>=0)deck.splice(i,1)};
  if(stage>=2){ mods.push("cache"); }
  if(stage>=3){ add("x2"); }
  if(stage>=4){ mods.push("race"); rem("plus8"); }
  if(stage>=5){ add("copy"); add("cond"); }
  if(stage>=6){ mods.push("overclock"); rem("plus2"); }
  if(stage>=7){ add("jump3"); add("x3"); }
  if(stage>=8){ mods.push("if100"); rem("plus8"); add("vamp"); }
  if(stage>=9){ mods.push("wrap"); add("x2"); }
  if(extra) extra(deck, mods, add, rem);
  return {deck:deck.map(t=>typeof t==="string"?C(t):t), modules:mods};
}
function stageOpts(stage, mods){
  return {ticks: stage===3?10:14, modules:mods,
    bossJumpBurn: stage===9, burntSlot: stage===6?3:-1};
}
const pct = (arr,q)=>{const a=arr.slice().sort((x,y)=>x-y);return a[Math.min(a.length-1,Math.floor(q*a.length))]};
const fmt = n=>Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,".");

function runStages(trials, extra, label){
  console.log("\n=== " + label + " (trials/màn=" + trials + ", optimizer=người chơi xếp gần tối ưu, mỗi lượt max của 2 tay nhờ đổi tay) ===");
  console.log("Màn | Mục tiêu | p25 tổng 3 lượt | median | p75 | % qua màn | median/mục tiêu");
  const usage = {}; let usageHands=0;
  for(let stage=1; stage<=9; stage++){
    const snap = snapshot(stage, extra), n=slotsFor(stage), opts=stageOpts(stage,snap.modules);
    const totals=[];
    for(let t=0;t<trials;t++){
      let total=0;
      for(let run=0;run<3;run++){
        let bestRun=0;
        for(let d=0;d<2;d++){ // tay đầu + đổi tay 1 lần
          const hand = shuffle(snap.deck).slice(0,n+2);
          const r = optimize(hand,n,opts,10);
          if(r.score>bestRun) bestRun=r.score;
          if(d===0){ usageHands++;
            const types=new Set(r.rail.filter(Boolean).map(c=>c.type));
            types.forEach(ty=>usage[ty]=(usage[ty]||0)+1);
          }
        }
        total+=bestRun;
      }
      totals.push(total);
    }
    const pass = totals.filter(x=>x>=TARGETS[stage-1]).length/trials*100;
    console.log(stage+"   | "+fmt(TARGETS[stage-1]).padStart(8)+" | "+fmt(pct(totals,.25)).padStart(15)+" | "+
      fmt(pct(totals,.5)).padStart(7)+" | "+fmt(pct(totals,.75)).padStart(7)+" | "+pass.toFixed(0).padStart(7)+"% | "+
      (pct(totals,.5)/TARGETS[stage-1]).toFixed(2)+"x");
  }
  console.log("\nTần suất loại chip xuất hiện trong cách xếp tốt nhất (% tay bài):");
  Object.entries(usage).sort((a,b)=>b[1]-a[1]).forEach(([ty,c])=>
    console.log("  "+ty.padEnd(10)+(c/usageHands*100).toFixed(0)+"%"));
}

function validateOptimizer(){
  console.log("=== Kiểm chứng optimizer vs brute-force (ray 6, tay 8, 24 tay ngẫu nhiên) ===");
  let gaps=[];
  for(let t=0;t<24;t++){
    const hand = shuffle(START_DECK).slice(0,8).map(x=>C(x));
    const opts={ticks:14,modules:[]};
    const exact=exactBest(hand,6,opts), opt=optimize(hand,6,opts,14).score;
    gaps.push(exact?opt/exact:1);
  }
  const avg=gaps.reduce((a,b)=>a+b,0)/gaps.length;
  console.log("optimizer đạt trung bình "+(avg*100).toFixed(1)+"% của tối ưu thật, tệ nhất "+(Math.min(...gaps)*100).toFixed(1)+"%");
}

const mode = require.main===module ? (process.argv[2]||"baseline") : "lib";
const trials = parseInt(process.argv[3]||"40");
if(mode==="baseline"){ validateOptimizer(); runStages(trials,null,"BASELINE (game hiện tại)"); }
else if(mode==="candidates"){
  // Đánh giá chip ứng viên: chèn vào bộ bài từ màn 4, đo độ phình điểm + tần suất dùng
  const cands = process.argv[4] ? process.argv[4].split(",") : [];
  for(const cand of cands){
    if(!CHIP_TYPES[cand]){ console.log("Chưa có chip "+cand+" trong sim — bỏ qua"); continue; }
    runStages(trials,(deck,mods,add)=>{ /* áp từ snapshot mọi màn để so sánh trần */ add(cand); add(cand); },
      "ỨNG VIÊN +2× "+cand+" trong bộ bài");
  }
}
else if(mode==="final"){ validateOptimizer(); runStages(trials,null,"FINAL"); }
module.exports={optimize,exactBest,simulate,CHIP_TYPES,C,snapshot,scoreRail};
