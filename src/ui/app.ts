import {
  advanceStage, buyOffer, createGameState, createSeededRng, executeSpin,
  generateShop, getSpinPreview, placeOnSeat, rerollShop, sellRelic, startStage,
  swapSeats, swapSnacks, useConsumable,
  type Direction, type GameState, type GuestId, type ShopState, type SnackId,
} from '../core/index.ts';
import { DEFAULT_GUEST_ORDER, DEFAULT_REGISTRIES } from '../data/index.ts';
import { Sfx } from '../audio/sfx.ts';
import { Tutorial } from './tutorial.ts';
import { seatAngle, seatAtPoint, seatPos } from './geometry.ts';
import { replayEvents } from './replay.ts';
import { computeLayout, renderScene, SNACK_GLYPH, type VisualState } from './render.ts';

const R = DEFAULT_REGISTRIES;

function freshRun(seed: number): GameState {
  const state = createGameState({
    seed,
    guestOrder: DEFAULT_GUEST_ORDER,
    snacks: ['lac_rang', null, 'xien_nuong', 'xien_nuong', null, 'chanh_muoi', null, null],
    relics: ['do_khui_bia'],
    credits: 4,
    // The table has been drinking a while before you sit down.
    drunk: [45, 55, 70, 75, 40, 55, 35, 45],
  }, R);
  startStage(state, R);
  return state;
}

export function mountApp(root: HTMLElement): void {
  root.innerHTML = `
    <canvas id="table"></canvas>
    <div class="hud hud-score"><span class="hud-icon">🍺</span><strong id="score">0 / 300</strong>
      <span id="stage-label" class="hud-sub"></span></div>
    <div class="hud hud-mult"><div class="mult-badge" id="mult">×1</div>
      <div class="caps" id="caps"></div><div class="boss-badge" id="boss"></div></div>
    <div class="hud hud-relics" id="relics"></div>
    <div class="hud hud-consumables" id="consumables"></div>
    <div id="toast"></div>
    <div class="hud hud-spin">
      <button id="help" title="Học lại cách chơi">?</button>
      <button id="mute" title="Bật/tắt tiếng">🔊</button>
      <button id="direction" title="Đảo chiều quay">↻</button>
      <div id="gauge" title="Kéo kim lấy lực, thả để quay">
        <div class="gauge-face"><div id="needle"></div><span>SPIN</span></div>
      </div>
    </div>
    <div id="theatre"><span class="theatre-base">0</span><span class="theatre-x">×</span><span class="theatre-mult">1</span></div>
    <div id="tooltip"></div>
    <div id="overlay" class="hidden"></div>
    <div id="hint">Kéo khách/mồi để đổi chỗ · Kéo đồng hồ SPIN rồi thả để quay chai</div>`;

  const canvas = root.querySelector<HTMLCanvasElement>('#table')!;
  const ctx = canvas.getContext('2d')!;
  const scoreEl = root.querySelector<HTMLElement>('#score')!;
  const stageEl = root.querySelector<HTMLElement>('#stage-label')!;
  const multEl = root.querySelector<HTMLElement>('#mult')!;
  const capsEl = root.querySelector<HTMLElement>('#caps')!;
  const bossEl = root.querySelector<HTMLElement>('#boss')!;
  const relicsEl = root.querySelector<HTMLElement>('#relics')!;
  const consumablesEl = root.querySelector<HTMLElement>('#consumables')!;
  const toastEl = root.querySelector<HTMLElement>('#toast')!;
  const tooltip = root.querySelector<HTMLElement>('#tooltip')!;
  const overlay = root.querySelector<HTMLElement>('#overlay')!;
  const gauge = root.querySelector<HTMLElement>('#gauge')!;
  const needle = root.querySelector<HTMLElement>('#needle')!;
  const directionBtn = root.querySelector<HTMLButtonElement>('#direction')!;
  const muteBtn = root.querySelector<HTMLButtonElement>('#mute')!;
  const sfx = new Sfx();
  muteBtn.addEventListener('click', () => {
    sfx.muted = !sfx.muted;
    muteBtn.textContent = sfx.muted ? '🔇' : '🔊';
  });
  root.addEventListener('pointerdown', () => sfx.unlock(), { once: false });
  const theatre = root.querySelector<HTMLElement>('#theatre')!;
  const theatreBase = theatre.querySelector<HTMLElement>('.theatre-base')!;
  const theatreMult = theatre.querySelector<HTMLElement>('.theatre-mult')!;
  const tutorial = new Tutorial(root, () => updateHud());
  root.querySelector<HTMLButtonElement>('#help')!.addEventListener('click', () => {
    seed = Math.floor(Date.now() % 1_000_000);
    state = freshRun(seed);
    rng = createSeededRng(seed);
    power = 2;
    visual.bottleAngle = seatAngle(state.bottleSeat);
    syncVisualSeats();
    tutorial.restart();
    updateHud();
  });

  let seed = Math.floor(Date.now() % 1_000_000);
  let state = freshRun(seed);
  let rng = createSeededRng(seed);
  let direction: Direction = 'CW';
  let power = 2;
  let busy = false;
  let shop: ShopState | null = null;
  let placing: { kind: 'SNACK' | 'GUEST'; id: SnackId | GuestId } | null = null;
  let consumableTarget: number | null = null;
  let toastTimer = 0;

  function toast(message: string, ms = 3200): void {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), ms);
  }

  function bossTelegraph(): void {
    const boss = R.bosses[state.zoneBossId];
    const zone = R.stages[state.stage - 1]!.zoneName;
    if (state.activeBossId) {
      toast(`⚠ BOSS: ${boss.name} — ${boss.description}`, 5200);
    } else if ([1, 4, 7].includes(state.stage)) {
      toast(`${zone} · Cuối zone chờ sẵn: ${boss.name} — ${boss.description}`, 5200);
    }
  }
  let width = 0;
  let height = 0;

  const visual: VisualState = {
    seats: structuredClone(state.seats),
    bottleAngle: seatAngle(state.bottleSeat),
    popups: [], particles: [], shake: 0, previewSeats: null, previewDanger: false,
    direction, hoverSeat: null, dragSeat: null, dragPoint: null, dragKind: null,
  };

  function syncVisualSeats(): void {
    visual.seats = structuredClone(state.seats);
  }

  function updatePreview(): void {
    if (busy || state.stageStatus !== 'PLAYING') {
      visual.previewSeats = null;
      return;
    }
    const preview = getSpinPreview(state, R, power, direction);
    visual.previewSeats = preview.landingSeats;
    visual.direction = preview.direction;
    visual.previewDanger = preview.landingSeats.some((seatIdx) => {
      const seat = state.seats[seatIdx];
      return !!seat?.guestId && seat.drunk / R.guests[seat.guestId].maxDrunk >= 0.85;
    });
  }

  function updateHud(): void {
    scoreEl.textContent = `${state.score.toLocaleString('vi-VN')} / ${state.targetScore.toLocaleString('vi-VN')}`;
    stageEl.textContent = `Màn ${state.stage} · ${R.stages[state.stage - 1]!.zoneName} · $${state.credits}`;
    multEl.textContent = `×${state.baseMult.toFixed(1).replace(/\.0$/, '')}`;
    capsEl.innerHTML = Array.from({ length: 3 }, (_, i) =>
      `<span class="cap ${i < state.turnsLeft ? 'full' : 'spent'}"></span>`).join('');
    const boss = R.bosses[state.zoneBossId];
    bossEl.textContent = state.activeBossId ? `⚠ ${boss.name}` : `Boss zone: ${boss.name}`;
    bossEl.title = boss.description;
    relicsEl.innerHTML = Array.from({ length: 5 }, (_, i) => {
      const id = state.relics[i];
      if (!id) return '<span class="relic empty">?</span>';
      const def = R.relics[id];
      return `<span class="relic" data-relic="${id}" title="${def.name}: ${def.description}">🏅</span>`;
    }).join('');
    consumablesEl.innerHTML = state.consumables.map((id, i) => {
      const def = R.consumables[id];
      return `<button class="consumable" data-index="${i}" title="${def.name}: ${def.description}">🧯</button>`;
    }).join('');
    consumablesEl.querySelectorAll<HTMLButtonElement>('.consumable').forEach((btn) => {
      btn.addEventListener('click', () => {
        const index = Number(btn.dataset.index);
        const def = R.consumables[state.consumables[index]!];
        if (def.effect.kind === 'REROLL_BOSS') {
          const result = useConsumable(state, R, index);
          toast(result.ok ? `Đã đổi boss zone thành ${R.bosses[state.zoneBossId].name}` : 'Chỉ dùng được trong shop!');
          if (shop && !overlay.classList.contains('hidden')) renderShop();
          updateHud();
        } else {
          consumableTarget = index;
          toast(`${def.name}: chạm vào khách muốn dùng`);
        }
      });
    });
    needle.style.transform = `rotate(${-120 + ((power - 1) / 11) * 240}deg)`;
    directionBtn.textContent = direction === 'CW' ? '↻' : '↺';
    updatePreview();
  }


  function offerCard(offer: ShopState['offers'][number], index: number): string {
    const def = offer.kind === 'RELIC' ? R.relics[offer.id]
      : offer.kind === 'SNACK' ? R.snacks[offer.id]
      : offer.kind === 'GUEST' ? R.guests[offer.id]
      : R.consumables[offer.id];
    const icon = offer.kind === 'RELIC' ? '🏅'
      : offer.kind === 'SNACK' ? SNACK_GLYPH[offer.id]
      : offer.kind === 'GUEST' ? '🪑' : '🧯';
    const tag = offer.kind === 'RELIC' ? 'Mề-đay'
      : offer.kind === 'SNACK' ? 'Mồi' : offer.kind === 'GUEST' ? 'Khách dự bị' : 'Cứu nguy';
    const disabled = offer.sold || state.credits < offer.price;
    return `<div class="offer ${offer.sold ? 'sold' : ''}">
      <div class="offer-icon">${icon}</div>
      <div class="offer-tag">${tag}</div>
      <strong>${def.name}</strong>
      <p>${def.description}</p>
      <button data-buy="${index}" ${disabled ? 'disabled' : ''}>${offer.sold ? 'ĐÃ BÁN' : `$${offer.price}`}</button>
    </div>`;
  }

  function renderShop(): void {
    if (!shop) return;
    const sellRow = state.relics.map((id, i) =>
      `<button class="sell" data-sell="${i}" title="Bán ${R.relics[id].name}">🏅 ${R.relics[id].name} · bán $${Math.floor(R.relics[id].cost / 2)}</button>`).join('');
    overlay.innerHTML = `<div class="overlay-card shop-card">
      <h2>🏪 QUẦY TẠP HÓA CUỐI NGÕ</h2>
      <p>Ví: <strong>$${state.credits}</strong> · Màn tiếp: ${state.stage + 1} · Boss zone: ${R.bosses[state.zoneBossId].name}</p>
      <div class="offers">${shop.offers.map(offerCard).join('')}</div>
      ${sellRow ? `<div class="sell-row">${sellRow}</div>` : ''}
      <div class="shop-actions">
        <button id="reroll" ${state.credits < shop.rerollCost ? 'disabled' : ''}>🎲 Đổi hàng $${shop.rerollCost}</button>
        <button id="enter" class="primary">Vào màn ${state.stage + 1} →</button>
      </div></div>`;
    overlay.classList.remove('hidden');
    overlay.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!shop) return;
        const index = Number(btn.dataset.buy);
        const offer = shop.offers[index]!;
        const result = buyOffer(state, shop, index);
        if (result.ok) sfx.buy();
        if (!result.ok) {
          toast(result.reason === 'RELIC_TRAY_FULL' ? 'Khay mề-đay đầy! Bán bớt đi.'
            : result.reason === 'CONSUMABLES_FULL' ? 'Túi cứu nguy đầy (tối đa 2)!'
            : 'Không đủ tiền!');
          return;
        }
        updateHud();
        if (result.needsSeat && (offer.kind === 'SNACK' || offer.kind === 'GUEST')) {
          placing = { kind: offer.kind, id: offer.id };
          overlay.classList.add('hidden');
          toast(offer.kind === 'SNACK'
            ? 'Chạm vào ghế để đặt đĩa mồi'
            : 'Chạm vào ghế để thay khách (khách cũ về nhà)');
        } else {
          renderShop();
        }
      });
    });
    overlay.querySelectorAll<HTMLButtonElement>('[data-sell]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sellRelic(state, R, Number(btn.dataset.sell));
        updateHud();
        renderShop();
      });
    });
    overlay.querySelector('#reroll')!.addEventListener('click', () => {
      if (shop && rerollShop(state, R, rng, shop).ok) {
        updateHud();
        renderShop();
      }
    });
    overlay.querySelector('#enter')!.addEventListener('click', () => {
      overlay.classList.add('hidden');
      shop = null;
      advanceStage(state, R, rng);
      visual.bottleAngle = seatAngle(state.bottleSeat);
      syncVisualSeats();
      updateHud();
      bossTelegraph();
    });
  }

  function openShop(): void {
    tutorial.notify('shopOpened');
    state.runPhase = 'SHOP';
    shop = generateShop(state, R, rng);
    renderShop();
  }

  function runSummary(title: string): string {
    const st = state.stats;
    const grade = state.runPhase === 'RUN_WON' ? '👑 Tửu Thánh Chốt Hạ'
      : state.stage >= 7 ? '🔥 Cao Thủ Bàn Nhậu'
      : state.stage >= 4 ? '🍻 Dân Nhậu Có Nghề'
      : '🥴 Mới Nhập Bàn';
    const relics = state.relics.map((id) => `<span title="${R.relics[id].name}">🏅</span>`).join(' ') || '—';
    return `<div class="overlay-card summary-card">
      <h2>${title}</h2>
      <div class="grade">${grade}</div>
      <div class="summary-grid">
        <div><strong>${state.stage}/9</strong><span>Màn đạt được</span></div>
        <div><strong>${st.bestSpinScore.toLocaleString('vi-VN')}</strong><span>Best spin</span></div>
        <div><strong>${st.sweetSpotHits}</strong><span>Lần hấp hối vàng</span></div>
        <div><strong>${st.totalBounces}</strong><span>Lần nảy/đảo chiều</span></div>
        <div><strong>${st.totalBlackouts}</strong><span>Lần gục bàn</span></div>
        <div><strong>${st.totalSpins}</strong><span>Lượt quay</span></div>
      </div>
      <p>Mề-đay: ${relics} · Ví còn $${state.credits} · Seed ${seed}</p>
      <button id="next">Làm ván mới</button></div>`;
  }

  function showOverlay(): void {
    if (state.stageStatus === 'CLEARED') {
      if (state.stage >= 9) {
        overlay.innerHTML = runSummary('🏆 CHỐT HẠ TOÀN THẮNG!');
        overlay.classList.remove('hidden');
        overlay.querySelector('#next')!.addEventListener('click', () => {
          overlay.classList.add('hidden');
          seed = Math.floor(Date.now() % 1_000_000);
          state = freshRun(seed);
          rng = createSeededRng(seed);
          visual.bottleAngle = seatAngle(state.bottleSeat);
          syncVisualSeats();
          updateHud();
          bossTelegraph();
        });
      } else {
        toast(`🍻 Qua màn ${state.stage}! Ghé quầy tạp hóa sắm đồ.`);
        openShop();
      }
    } else if (state.stageStatus === 'FAILED') {
      overlay.innerHTML = runSummary('🥴 CẢ BÀN GỤC RỒI');
      overlay.classList.remove('hidden');
      overlay.querySelector('#next')!.addEventListener('click', () => {
        overlay.classList.add('hidden');
        seed = Math.floor(Date.now() % 1_000_000);
        state = freshRun(seed);
        rng = createSeededRng(seed);
        visual.bottleAngle = seatAngle(state.bottleSeat);
        syncVisualSeats();
        updateHud();
        bossTelegraph();
      });
    }
  }

  async function doSpin(): Promise<void> {
    if (busy || state.stageStatus !== 'PLAYING' || state.turnsLeft <= 0) return;
    if (!tutorial.canSpin) return;
    busy = true;
    visual.previewSeats = null;
    tooltip.style.opacity = '0';
    const result = executeSpin(state, R, rng, power, direction);
    let theatreBaseValue = 0;
    let theatreAdd = 0;
    let theatreX = 1;
    theatre.classList.add('show');
    theatreBase.textContent = '0';
    theatreMult.textContent = String(state.baseMult);
    await replayEvents(result.events, visual, () => {}, (event) => {
      sfx.playEvent(event);
      if (event.type === 'SCORE_POPUP') {
        if (event.kind === 'ADD_BASE') theatreBaseValue += event.amount;
        else if (event.kind === 'ADD_MULT') theatreAdd += event.amount;
        else theatreX *= event.amount;
        theatreBase.textContent = String(theatreBaseValue);
        theatreMult.textContent = String(Math.round((state.baseMult + theatreAdd) * theatreX * 10) / 10);
        theatre.classList.remove('pop');
        void theatre.offsetWidth;
        theatre.classList.add('pop');
      }
      if (event.type === 'SCORE_LOST') theatre.classList.add('lost');
    });
    window.setTimeout(() => theatre.classList.remove('show', 'lost'), 1300);
    tutorial.notify('spinDone');
    syncVisualSeats();
    busy = false;
    updateHud();
    showOverlay();
  }

  // --- Canvas sizing + render loop ---
  function resize(): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();
  const loop = (timeMs: number): void => {
    visual.shake *= 0.88;
    renderScene(ctx, state, R, visual, width, height, timeMs);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  updateHud();
  if (!tutorial.early) bossTelegraph();

  // --- Drag guests / snacks to swap ---
  let dragStart: { x: number; y: number } | null = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (placing || consumableTarget !== null) {
      const layout = computeLayout(width, height);
      const seatIdx = seatAtPoint(layout.cx, layout.cy, layout.seatR,
        { x: event.clientX, y: event.clientY }, 84 * layout.guestScale);
      if (seatIdx === null) return;
      if (placing) {
        placeOnSeat(state, placing.kind, placing.id, seatIdx);
        placing = null;
        syncVisualSeats();
        updateHud();
        renderShop();
      } else if (consumableTarget !== null) {
        const result = useConsumable(state, R, consumableTarget, seatIdx);
        toast(result.ok ? 'Đã dùng đồ cứu nguy!' : 'Không dùng được ở ghế này');
        consumableTarget = null;
        syncVisualSeats();
        updateHud();
      }
      return;
    }
    if (busy || state.stageStatus !== 'PLAYING' || !tutorial.canDrag) return;
    const layout = computeLayout(width, height);
    const point = { x: event.clientX, y: event.clientY };
    const guestSeat = seatAtPoint(layout.cx, layout.cy, layout.seatR, point, 62 * layout.guestScale);
    const snackSeat = seatAtPoint(layout.cx, layout.cy, layout.snackR, point, 42 * layout.guestScale);
    if (snackSeat !== null && state.seats[snackSeat]?.snackId &&
        (guestSeat === null || snackSeat !== guestSeat)) {
      visual.dragSeat = snackSeat;
      visual.dragKind = 'snack';
    } else if (guestSeat !== null && state.seats[guestSeat]?.guestId) {
      visual.dragSeat = guestSeat;
      visual.dragKind = 'guest';
    } else {
      return;
    }
    dragStart = point;
    visual.dragPoint = point;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    const layout = computeLayout(width, height);
    const point = { x: event.clientX, y: event.clientY };
    if (visual.dragSeat !== null) {
      visual.dragPoint = point;
      return;
    }
    const seatIdx = seatAtPoint(layout.cx, layout.cy, layout.seatR, point, 62 * layout.guestScale);
    const snackIdx = seatAtPoint(layout.cx, layout.cy, layout.snackR, point, 42 * layout.guestScale);
    visual.hoverSeat = seatIdx;
    const showSeat = snackIdx !== null && state.seats[snackIdx]?.snackId ? snackIdx : seatIdx;
    if (showSeat !== null && !busy) {
      const seat = state.seats[showSeat]!;
      const lines: string[] = [];
      if (seat.guestId) {
        const guest = R.guests[seat.guestId];
        lines.push(`<strong>${guest.name}</strong> · say ${seat.drunk}/${guest.maxDrunk}${seat.outTurns > 0 ? ' · ĐANG GỤC' : ''}`);
        lines.push(guest.description);
      }
      if (seat.snackId) {
        const snack = R.snacks[seat.snackId];
        lines.push(`<strong>${snack.name}</strong>: ${snack.description}`);
      }
      tooltip.innerHTML = lines.join('<br>');
      tooltip.style.left = `${Math.min(width - 280, event.clientX + 18)}px`;
      tooltip.style.top = `${Math.max(12, event.clientY - 70)}px`;
      tooltip.style.opacity = lines.length ? '1' : '0';
    } else {
      tooltip.style.opacity = '0';
    }
  });
  canvas.addEventListener('pointerup', (event) => {
    if (visual.dragSeat === null || !dragStart) return;
    const layout = computeLayout(width, height);
    const point = { x: event.clientX, y: event.clientY };
    const radius = visual.dragKind === 'snack' ? layout.snackR : layout.seatR;
    const target = seatAtPoint(layout.cx, layout.cy, radius, point, 78 * layout.guestScale);
    if (target !== null && target !== visual.dragSeat) {
      if (visual.dragKind === 'guest') swapSeats(state, visual.dragSeat, target);
      else swapSnacks(state, visual.dragSeat, target);
      tutorial.notify('swapDone');
      syncVisualSeats();
      updateHud();
    }
    visual.dragSeat = null;
    visual.dragKind = null;
    visual.dragPoint = null;
    dragStart = null;
  });

  // --- SPIN gauge: drag needle, release to spin ---
  let gaugeActive = false;
  const setPowerFromEvent = (event: PointerEvent): void => {
    const rect = gauge.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let angle = Math.atan2(event.clientY - cy, event.clientX - cx) * (180 / Math.PI) + 90;
    if (angle > 180) angle -= 360;
    const clamped = Math.max(-120, Math.min(120, angle));
    power = Math.round(1 + ((clamped + 120) / 240) * 11);
    updateHud();
  };
  gauge.addEventListener('pointerdown', (event) => {
    if (busy) return;
    gaugeActive = true;
    gauge.setPointerCapture(event.pointerId);
    setPowerFromEvent(event);
  });
  gauge.addEventListener('pointermove', (event) => {
    if (gaugeActive) setPowerFromEvent(event);
  });
  gauge.addEventListener('pointerup', () => {
    if (!gaugeActive) return;
    gaugeActive = false;
    void doSpin();
  });

  directionBtn.addEventListener('click', () => {
    direction = direction === 'CW' ? 'CCW' : 'CW';
    updateHud();
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') {
      event.preventDefault();
      void doSpin();
    } else if (event.key === 'ArrowUp') {
      power = Math.min(12, power + 1);
      updateHud();
    } else if (event.key === 'ArrowDown') {
      power = Math.max(1, power - 1);
      updateHud();
    } else if (event.key.toLowerCase() === 'r') {
      direction = direction === 'CW' ? 'CCW' : 'CW';
      updateHud();
    }
  });
}
