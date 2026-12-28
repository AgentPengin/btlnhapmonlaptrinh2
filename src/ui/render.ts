import type { DataRegistries } from '../core/defs.ts';
import { drunkRatio } from '../core/state.ts';
import type { Direction, GameState, Seat, SnackId } from '../core/types.ts';
import { drawGuest } from './characters.ts';
import { seatAngle, seatPos } from './geometry.ts';

export interface Popup {
  seat: number | null;
  text: string;
  tone: 'base' | 'mult' | 'xmult' | 'danger' | 'gold';
  bornAt: number;
}

export interface Particle {
  seat: number | null;
  kind: 'foam' | 'spark' | 'confetti';
  bornAt: number;
  seed: number;
}

export interface VisualState {
  particles: Particle[];
  seats: Seat[];
  bottleAngle: number;
  popups: Popup[];
  shake: number;
  previewSeats: number[] | null;
  previewDanger: boolean;
  direction: Direction;
  hoverSeat: number | null;
  dragSeat: number | null;
  dragPoint: { x: number; y: number } | null;
  dragKind: 'guest' | 'snack' | null;
}

export const SNACK_GLYPH: Record<SnackId, string> = {
  lac_rang: '🥜', xien_nuong: '🍢', chanh_muoi: '🍋',
  coc_bia_hoi: '🍺', lau_ot: '🌶️', nem_chua: '🍖',
};

export interface Layout {
  cx: number;
  cy: number;
  tableR: number;
  seatR: number;
  snackR: number;
  guestScale: number;
}

export function computeLayout(width: number, height: number): Layout {
  const tableR = Math.min(width, height) * 0.335;
  return {
    cx: width / 2,
    cy: height / 2,
    tableR,
    seatR: tableR * 1.24,
    snackR: tableR * 0.82,
    guestScale: Math.max(0.62, tableR / 330),
  };
}

function drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number, timeMs: number): void {
  const grad = ctx.createRadialGradient(w / 2, h * 0.42, 60, w / 2, h / 2, Math.max(w, h) * 0.75);
  grad.addColorStop(0, '#4a4238');
  grad.addColorStop(0.55, '#332e28');
  grad.addColorStop(1, '#1d1a16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  // Concrete seams
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath(); ctx.moveTo((w / 4) * i, 0); ctx.lineTo((w / 4) * i - 40, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, (h / 3) * i); ctx.lineTo(w, (h / 3) * i + 24); ctx.stroke();
  }
  // String lights
  for (let i = 0; i < 9; i += 1) {
    const x = (w / 8) * i;
    const y = 26 + Math.sin(i * 1.7) * 10;
    const flicker = 0.82 + Math.sin(timeMs / 240 + i * 2.1) * 0.18;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 54);
    glow.addColorStop(0, `rgba(255, 205, 110, ${0.75 * flicker})`);
    glow.addColorStop(1, 'rgba(255, 205, 110, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 54, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawTable(ctx: CanvasRenderingContext2D, layout: Layout): void {
  const { cx, cy, tableR } = layout;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 18;
  const steel = ctx.createRadialGradient(cx - tableR * 0.35, cy - tableR * 0.4, tableR * 0.1, cx, cy, tableR);
  steel.addColorStop(0, '#e8ecec');
  steel.addColorStop(0.55, '#b9c0c2');
  steel.addColorStop(0.85, '#8d969a');
  steel.addColorStop(1, '#6e777c');
  ctx.fillStyle = steel;
  ctx.beginPath(); ctx.arc(cx, cy, tableR, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Brushed rings + scratches
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  for (const r of [0.32, 0.55, 0.78, 0.94]) {
    ctx.lineWidth = r === 0.94 ? 3 : 1.4;
    ctx.beginPath(); ctx.arc(cx, cy, tableR * r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(90,100,105,0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 26; i += 1) {
    const a = i * 2.39996;
    const r0 = tableR * (0.25 + ((i * 37) % 60) / 100);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a + 0.22) * (r0 + 14), cy + Math.sin(a + 0.22) * (r0 + 14));
    ctx.stroke();
  }
}

function drawAimCone(
  ctx: CanvasRenderingContext2D, layout: Layout, visual: VisualState, timeMs: number,
): void {
  if (!visual.previewSeats || visual.previewSeats.length === 0) return;
  const { cx, cy, tableR } = layout;
  const angles = visual.previewSeats.map(seatAngle);
  const start = Math.min(...angles) - 0.2;
  const end = Math.max(...angles) + 0.2;
  // Handle wrap across -PI/PI by drawing per-seat wedges instead.
  for (const seat of visual.previewSeats) {
    const a = seatAngle(seat);
    ctx.fillStyle = visual.previewDanger
      ? `rgba(224, 64, 48, ${0.3 + Math.sin(timeMs / 160) * 0.1})`
      : 'rgba(245, 176, 65, 0.32)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, tableR * 0.97, a - 0.21, a + 0.21);
    ctx.closePath();
    ctx.fill();
    const pos = seatPos(cx, cy, tableR * 0.97, seat);
    ctx.strokeStyle = visual.previewDanger ? '#ff5a3c' : '#f5b041';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(pos.x, pos.y, 13, 0, Math.PI * 2); ctx.stroke();
  }
  void start; void end;
  // Direction arrow
  const sign = visual.direction === 'CW' ? 1 : -1;
  const mid = seatAngle(visual.previewSeats[Math.floor(visual.previewSeats.length / 2)]!);
  const arrowPos = {
    x: cx + Math.cos(mid) * tableR * 0.62,
    y: cy + Math.sin(mid) * tableR * 0.62,
  };
  ctx.save();
  ctx.translate(arrowPos.x, arrowPos.y);
  ctx.rotate(mid + (sign > 0 ? Math.PI / 2 : -Math.PI / 2));
  ctx.fillStyle = '#f5b041';
  ctx.beginPath();
  ctx.moveTo(16, 0); ctx.lineTo(-10, -10); ctx.lineTo(-4, 0); ctx.lineTo(-10, 10);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawBottle(ctx: CanvasRenderingContext2D, layout: Layout, angle: number, timeMs: number): void {
  const { cx, cy, tableR } = layout;
  const len = tableR * 0.52;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  // Motion smear
  ctx.fillStyle = 'rgba(245, 200, 90, 0.13)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, len, -0.5, 0.05);
  ctx.closePath(); ctx.fill();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 6;
  // Body
  const glass = ctx.createLinearGradient(0, -22, 0, 22);
  glass.addColorStop(0, '#5da85e');
  glass.addColorStop(0.5, '#2e7d3a');
  glass.addColorStop(1, '#1d5c28');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.roundRect(-len * 0.42, -21, len * 0.62, 42, 16);
  ctx.fill();
  // Neck
  ctx.beginPath();
  ctx.moveTo(len * 0.18, -13);
  ctx.lineTo(len * 0.52, -7);
  ctx.lineTo(len * 0.52, 7);
  ctx.lineTo(len * 0.18, 13);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(len * 0.5, -9, 12, 18);
  // Label
  ctx.fillStyle = '#f3e5c3';
  ctx.beginPath(); ctx.ellipse(-len * 0.08, 0, 30, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9332e';
  ctx.beginPath(); ctx.arc(-len * 0.08, 0, 9, 0, Math.PI * 2); ctx.fill();
  // Highlight + foam sparkle
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(-len * 0.36, -15, len * 0.5, 5);
  if (Math.sin(timeMs / 90) > 0.6) {
    ctx.fillStyle = 'rgba(255,246,220,0.9)';
    ctx.beginPath(); ctx.arc(len * 0.56, -12, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawSeatExtras(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  registries: DataRegistries,
  layout: Layout,
  visual: VisualState,
  timeMs: number,
): void {
  const { cx, cy, tableR, seatR, snackR, guestScale } = layout;
  for (let seatIdx = 0; seatIdx < 8; seatIdx += 1) {
    const seat = visual.seats[seatIdx]!;
    const pos = seatPos(cx, cy, seatR, seatIdx);
    const snackPos = seatPos(cx, cy, snackR, seatIdx);
    const ratio = seat.guestId ? drunkRatio({ ...state, seats: visual.seats }, registries, seatIdx) : 0;

    // Snack plate
    if (seat.snackId && !(visual.dragKind === 'snack' && visual.dragSeat === seatIdx)) {
      ctx.fillStyle = '#f4efe4';
      ctx.beginPath(); ctx.ellipse(snackPos.x, snackPos.y, 30 * guestScale, 21 * guestScale, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c9bda6'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = `${30 * guestScale}px serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(SNACK_GLYPH[seat.snackId], snackPos.x, snackPos.y - 2);
    }

    if (!seat.guestId) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(pos.x, pos.y + 34 * guestScale, 34 * guestScale, 12 * guestScale, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b03a3a';
      ctx.beginPath(); ctx.roundRect(pos.x - 28 * guestScale, pos.y + 22 * guestScale, 56 * guestScale, 13 * guestScale, 5); ctx.fill();
      continue;
    }
    if (!(visual.dragKind === 'guest' && visual.dragSeat === seatIdx)) {
      drawGuest(ctx, seat.guestId, pos.x, pos.y, guestScale, ratio, seat.outTurns > 0, timeMs);
    }

    // Drunk arc hugging the table rim
    const arcR = tableR * 1.015;
    const a0 = seatAngle(seatIdx) - 0.34;
    const a1 = seatAngle(seatIdx) + 0.34;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(20,18,16,0.55)';
    ctx.lineWidth = 11;
    ctx.beginPath(); ctx.arc(cx, cy, arcR, a0, a1); ctx.stroke();
    const color = ratio >= 0.85 ? '#e8402e' : ratio >= 0.6 ? '#f0b429' : '#58b368';
    if (ratio > 0.01) {
      ctx.strokeStyle = color;
      if (ratio >= 0.85) ctx.globalAlpha = 0.72 + Math.sin(timeMs / 130) * 0.28;
      ctx.beginPath(); ctx.arc(cx, cy, arcR, a0, a0 + (a1 - a0) * Math.min(1, ratio)); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Percent label
    const labelPos = seatPos(cx, cy, tableR * 1.1, seatIdx);
    ctx.font = `900 ${Math.max(15, 21 * guestScale)}px "Be Vietnam Pro", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(24,18,12,0.85)';
    const pct = `${Math.round(ratio * 100)}%`;
    ctx.strokeText(pct, labelPos.x, labelPos.y);
    ctx.fillStyle = ratio >= 0.85 ? '#ff6a4d' : '#ffeec4';
    ctx.fillText(pct, labelPos.x, labelPos.y);

    if (visual.hoverSeat === seatIdx) {
      ctx.strokeStyle = 'rgba(255,217,138,0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.arc(pos.x, pos.y, 58 * guestScale, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Drag ghost
  if (visual.dragSeat !== null && visual.dragPoint) {
    const seat = visual.seats[visual.dragSeat]!;
    ctx.globalAlpha = 0.88;
    if (visual.dragKind === 'guest' && seat.guestId) {
      drawGuest(ctx, seat.guestId, visual.dragPoint.x, visual.dragPoint.y, guestScale * 1.08, 0, false, timeMs);
    } else if (visual.dragKind === 'snack' && seat.snackId) {
      ctx.font = '44px serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(SNACK_GLYPH[seat.snackId], visual.dragPoint.x, visual.dragPoint.y);
    }
    ctx.globalAlpha = 1;
  }
}

function drawPopups(
  ctx: CanvasRenderingContext2D, layout: Layout, visual: VisualState, timeMs: number,
): void {
  const colors = { base: '#ffe9bb', mult: '#ffd94d', xmult: '#ff9d3c', danger: '#ff5a3c', gold: '#ffe27a' };
  for (const popup of visual.popups) {
    const age = (timeMs - popup.bornAt) / 1150;
    if (age < 0 || age > 1) continue;
    const pos = popup.seat === null
      ? { x: layout.cx, y: layout.cy - layout.tableR * 0.55 }
      : seatPos(layout.cx, layout.cy, layout.seatR, popup.seat);
    const pop = age < 0.18 ? 0.5 + (age / 0.18) * 0.65 : 1.15 - (age - 0.18) * 0.18;
    ctx.save();
    ctx.translate(pos.x, pos.y - 74 * layout.guestScale - age * 46);
    ctx.scale(pop, pop);
    ctx.globalAlpha = age > 0.75 ? 1 - (age - 0.75) / 0.25 : 1;
    ctx.font = `900 ${popup.seat === null ? 40 : 27}px "Be Vietnam Pro", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(30,16,8,0.9)';
    ctx.strokeText(popup.text, 0, 0);
    ctx.fillStyle = colors[popup.tone];
    ctx.fillText(popup.text, 0, 0);
    ctx.restore();
  }
}

function drawParticles(
  ctx: CanvasRenderingContext2D, layout: Layout, visual: VisualState, timeMs: number,
): void {
  const colors = ['#ffd94d', '#e8543c', '#58b368', '#f5b041', '#7ec8e3'];
  for (const particle of visual.particles) {
    const age = (timeMs - particle.bornAt) / 950;
    if (age < 0 || age > 1) continue;
    const origin = particle.seat === null
      ? { x: layout.cx, y: layout.cy }
      : seatPos(layout.cx, layout.cy, layout.snackR, particle.seat);
    for (let i = 0; i < 16; i += 1) {
      const a = particle.seed + i * 2.39996;
      const speed = particle.kind === 'confetti' ? 190 : 105;
      const dist = speed * age * (0.55 + ((i * 37) % 50) / 70);
      const x = origin.x + Math.cos(a) * dist;
      const y = origin.y + Math.sin(a) * dist - age * age * (particle.kind === 'foam' ? -70 : 120) + age * 90;
      ctx.globalAlpha = 1 - age;
      ctx.fillStyle = particle.kind === 'foam' ? '#fff6e0'
        : particle.kind === 'spark' ? '#ffd94d' : colors[i % colors.length]!;
      ctx.beginPath();
      ctx.arc(x, y, (particle.kind === 'confetti' ? 5 : 4.2) * (1 - age * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  visual.particles = visual.particles.filter((pt) => timeMs - pt.bornAt < 1000);
}

export function renderScene(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  registries: DataRegistries,
  visual: VisualState,
  width: number,
  height: number,
  timeMs: number,
): Layout {
  const layout = computeLayout(width, height);
  ctx.save();
  if (visual.shake > 0.2) {
    ctx.translate(
      Math.sin(timeMs / 17) * visual.shake,
      Math.cos(timeMs / 13) * visual.shake * 0.7,
    );
  }
  drawBackground(ctx, width, height, timeMs);
  drawTable(ctx, layout);
  drawAimCone(ctx, layout, visual, timeMs);
  drawSeatExtras(ctx, state, registries, layout, visual, timeMs);
  drawBottle(ctx, layout, visual.bottleAngle, timeMs);
  drawParticles(ctx, layout, visual, timeMs);
  drawPopups(ctx, layout, visual, timeMs);
  ctx.restore();
  return layout;
}
