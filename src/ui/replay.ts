import type { GameEvent } from '../core/events.ts';
import { seatAngle, easeOutCubic } from './geometry.ts';
import type { Popup, VisualState } from './render.ts';

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

function popupText(event: GameEvent): Popup | null {
  const now = performance.now();
  switch (event.type) {
    case 'SCORE_POPUP':
      return {
        seat: event.seat,
        text: event.kind === 'ADD_BASE' ? `+${event.amount}`
          : event.kind === 'ADD_MULT' ? `+${event.amount}×` : `×${event.amount}`,
        tone: event.kind === 'ADD_BASE' ? 'base' : event.kind === 'ADD_MULT' ? 'mult' : 'xmult',
        bornAt: now,
      };
    case 'SWEET_SPOT_HIT':
      return { seat: event.seat, text: 'HẤP HỐI!', tone: 'danger', bornAt: now };
    case 'BOTTLE_REVERSE':
      return { seat: event.fromSeat, text: 'ĐẢO CHIỀU!', tone: 'xmult', bornAt: now };
    case 'BLACKOUT':
      return { seat: event.seat, text: 'GỤC BÀN!', tone: 'danger', bornAt: now };
    case 'BLACKOUT_SAVED':
      return { seat: event.seat, text: event.label, tone: 'gold', bornAt: now };
    case 'SCORE_BANKED':
      return { seat: null, text: `+${event.spinScore.toLocaleString('vi-VN')}`, tone: 'gold', bornAt: now };
    case 'SCORE_LOST':
      return { seat: null, text: 'MẤT SẠCH!', tone: 'danger', bornAt: now };
    case 'CREDITS_CHANGED':
      return event.delta > 0
        ? { seat: null, text: `+$${event.delta}`, tone: 'gold', bornAt: now }
        : null;
    default:
      return null;
  }
}

/**
 * Replay the ordered event log: bottle sweeps seat to seat with friction
 * easing, popups fire at the guest, hitstop on sweet spot / blackout.
 */
export async function replayEvents(
  events: GameEvent[],
  visual: VisualState,
  onFrame: () => void,
  onEvent?: (event: GameEvent) => void,
): Promise<void> {
  let direction = 1;
  let angle = visual.bottleAngle;
  let firstMove = true;

  const tweenTo = async (targetSeat: number, durationMs: number): Promise<void> => {
    const targetBase = seatAngle(targetSeat);
    // Rotate in current direction to the target, plus showboat turns first move.
    let delta = (targetBase - angle) % (Math.PI * 2);
    if (direction > 0 && delta < 0) delta += Math.PI * 2;
    if (direction < 0 && delta > 0) delta -= Math.PI * 2;
    if (firstMove) delta += direction * Math.PI * 4;
    const start = angle;
    const startedAt = performance.now();
    await new Promise<void>((resolve) => {
      const frame = (): void => {
        const t = Math.min(1, (performance.now() - startedAt) / durationMs);
        angle = start + delta * easeOutCubic(t);
        visual.bottleAngle = angle;
        onFrame();
        if (t < 1) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });
    angle = start + delta;
    visual.bottleAngle = angle;
    firstMove = false;
  };

  for (const event of events) {
    onEvent?.(event);
    if (event.type === 'SEAT_LAND' || event.type === 'SWEET_SPOT_HIT') {
      visual.particles.push({
        seat: event.seat, kind: event.type === 'SWEET_SPOT_HIT' ? 'spark' : 'foam',
        bornAt: performance.now(), seed: event.seq * 1.7,
      });
    }
    if (event.type === 'STAGE_CLEAR') {
      visual.particles.push({ seat: null, kind: 'confetti', bornAt: performance.now(), seed: 2.4 });
    }
    switch (event.type) {
      case 'BOTTLE_SPIN_START':
        direction = event.direction === 'CW' ? 1 : -1;
        break;
      case 'SEAT_PASS': {
        await tweenTo(event.seat, firstMove ? 620 : 150);
        const seat = visual.seats[event.seat];
        if (seat) seat.drunk = event.drunkAfter;
        visual.shake = Math.max(visual.shake, 1.6);
        onFrame();
        break;
      }
      case 'SEAT_LAND': {
        await tweenTo(event.seat, firstMove ? 700 : 240);
        const seat = visual.seats[event.seat];
        if (seat) seat.drunk = event.drunkAfter;
        visual.shake = Math.max(visual.shake, 3 + event.bounceIndex);
        onFrame();
        await sleep(120);
        break;
      }
      case 'DRUNK_CHANGED': {
        const seat = visual.seats[event.seat];
        if (seat) seat.drunk = event.drunkAfter;
        onFrame();
        break;
      }
      case 'BOTTLE_BOUNCE':
        direction = event.direction === 'CW' ? 1 : -1;
        visual.shake = Math.max(visual.shake, 2.5 + event.bounceIndex);
        await sleep(90);
        break;
      case 'BOTTLE_REVERSE': {
        direction = event.direction === 'CW' ? 1 : -1;
        const popup = popupText(event);
        if (popup) visual.popups.push(popup);
        visual.shake = Math.max(visual.shake, 5);
        onFrame();
        await sleep(150); // hitstop
        break;
      }
      case 'SWEET_SPOT_HIT': {
        const popup = popupText(event);
        if (popup) visual.popups.push(popup);
        visual.shake = Math.max(visual.shake, 6);
        onFrame();
        await sleep(170); // hitstop
        break;
      }
      case 'BLACKOUT': {
        const seat = visual.seats[event.seat];
        if (seat) seat.outTurns = 2;
        const popup = popupText(event);
        if (popup) visual.popups.push(popup);
        visual.shake = 11;
        onFrame();
        await sleep(520);
        break;
      }
      case 'SCORE_POPUP':
      case 'BLACKOUT_SAVED':
      case 'SCORE_BANKED':
      case 'SCORE_LOST':
      case 'CREDITS_CHANGED': {
        const popup = popupText(event);
        if (popup) visual.popups.push(popup);
        onFrame();
        await sleep(event.type === 'SCORE_POPUP' ? 105 : 340);
        break;
      }
      default:
        break;
    }
    visual.popups = visual.popups.filter((p) => performance.now() - p.bornAt < 1250);
  }
  visual.shake = 0;
  onFrame();
}
