import type { DataRegistries, HookName, SpinCtx } from './defs.ts';
import { EventCollector, type GameEvent } from './events.ts';
import type { Rng } from './rng.ts';
import { drunkRatio, drunkZone, effectiveMax } from './state.ts';
import {
  BOUNCE_LAND_DRUNK, LAND_DRUNK, MAX_BOUNCES, PASS_DRUNK, SEAT_COUNT, wrapIndex,
  type Direction, type GameState,
} from './types.ts';

export interface SpinPreview {
  power: number;
  direction: Direction;
  offsetRange: [number, number];
  stepsRange: [number, number];
  /** Possible landing seats for each offset in range (aim cone). */
  landingSeats: number[];
}

export interface SpinResult {
  ok: boolean;
  reason?: string;
  events: GameEvent[];
  spinBase: number;
  addMult: number;
  xMult: number;
  spinScore: number;
  blackout: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Shared power -> steps formula for preview and real spin (single source of truth). */
export function powerToSteps(power: number, offset: number): number {
  return clamp(Math.round(power + offset), 1, 14);
}

function offsetRange(state: GameState, registries: DataRegistries): [number, number] {
  if (state.relics.some((id) => registries.relics[id].flags?.zeroOffset)) return [0, 0];
  const boss = state.activeBossId ? registries.bosses[state.activeBossId] : null;
  return boss?.offsetRange ?? [-1, 1];
}

function effectiveDirection(
  state: GameState, registries: DataRegistries, chosen: Direction,
): Direction {
  const boss = state.activeBossId ? registries.bosses[state.activeBossId] : null;
  if (boss?.flipDirectionEachSpin && state.spinCount % 2 === 1) {
    return chosen === 'CW' ? 'CCW' : 'CW';
  }
  return chosen;
}

export function getSpinPreview(
  state: GameState, registries: DataRegistries, power: number, direction: Direction,
): SpinPreview {
  const range = offsetRange(state, registries);
  const dir = effectiveDirection(state, registries, direction);
  const sign = dir === 'CW' ? 1 : -1;
  const landingSeats: number[] = [];
  for (let offset = range[0]; offset <= range[1]; offset += 1) {
    landingSeats.push(wrapIndex(state.bottleSeat + sign * powerToSteps(power, offset)));
  }
  return {
    power, direction: dir, offsetRange: range,
    stepsRange: [powerToSteps(power, range[0]), powerToSteps(power, range[1])],
    landingSeats,
  };
}

interface QueuedHop {
  steps: number;
  reverse: boolean;
  label: string;
}

export function executeSpin(
  state: GameState,
  registries: DataRegistries,
  rng: Rng,
  power: number,
  direction: Direction,
): SpinResult {
  const events = new EventCollector();
  const empty: SpinResult = {
    ok: false, events: [], spinBase: 0, addMult: 0, xMult: 1, spinScore: 0, blackout: false,
  };
  if (state.stageStatus !== 'PLAYING') return { ...empty, reason: 'STAGE_NOT_PLAYING' };
  if (state.turnsLeft <= 0) return { ...empty, reason: 'NO_TURNS_LEFT' };

  const range = offsetRange(state, registries);
  const offset = range[0] === range[1] ? range[0] : rng.nextInt(range[0], range[1]);
  const steps = powerToSteps(power, offset);
  let dir = effectiveDirection(state, registries, direction);
  const fromSeat = state.bottleSeat;

  state.turnsLeft -= 1;
  state.spinCount += 1;
  state.stats.totalSpins += 1;
  const outBefore = new Set(
    state.seats.map((s, i) => (s.outTurns > 0 ? i : -1)).filter((i) => i >= 0),
  );
  events.emit({
    type: 'BOTTLE_SPIN_START', fromSeat, power, direction: dir, steps, offset,
  });

  let spinBase = 0;
  let addMult = 0;
  let xMult = 1;
  let blackout = false;
  let driftSteps = 0;
  let driftUsed = 0;
  let maxBounces = MAX_BOUNCES;
  const hopQueue: QueuedHop[] = [];
  const landCounts = new Map<number, number>();
  let daiCaRescueUsed = false;

  const ctx: SpinCtx = {
    state, events, seat: fromSeat, bounceIndex: 0,
    get blackoutHappened() { return blackout; },
    addBase(amount, label) {
      spinBase += amount;
      events.emit({ type: 'SCORE_POPUP', seat: ctx.seat, kind: 'ADD_BASE', amount, label });
    },
    addMult(amount, label) {
      addMult += amount;
      events.emit({ type: 'SCORE_POPUP', seat: ctx.seat, kind: 'ADD_MULT', amount, label });
    },
    mulMult(factor, label) {
      xMult *= factor;
      events.emit({ type: 'SCORE_POPUP', seat: ctx.seat, kind: 'MUL_MULT', amount: factor, label });
    },
    addCredits(amount, reason) {
      state.credits += amount;
      events.emit({ type: 'CREDITS_CHANGED', delta: amount, creditsAfter: state.credits, reason });
    },
    changeDrunk(seatIdx, delta, reason) {
      const seat = state.seats[seatIdx];
      if (!seat?.guestId || delta === 0) return;
      const before = seat.drunk;
      seat.drunk = clamp(seat.drunk + delta, 0, effectiveMax(state, registries, seatIdx));
      if (seat.drunk === before) return;
      events.emit({
        type: 'DRUNK_CHANGED', seat: seatIdx, delta: seat.drunk - before,
        drunkAfter: seat.drunk, reason,
      });
      if (delta < 0) dispatchRelics('ON_DRUNK_CHANGE', seatIdx);
    },
    drunkRatio: (seatIdx) => drunkRatio(state, registries, seatIdx),
    effectiveMax: (seatIdx) => effectiveMax(state, registries, seatIdx),
    queueBounce(hopSteps, label) {
      hopQueue.push({ steps: hopSteps, reverse: false, label });
    },
    queueReverse(hopSteps, label) {
      hopQueue.push({ steps: hopSteps, reverse: true, label });
    },
    addDriftSteps(n) { driftSteps += Math.max(0, Math.min(n, 3 - driftUsed)); },
  };

  function dispatchRelics(hook: HookName, seatIdx: number): void {
    ctx.seat = seatIdx;
    for (const relicId of state.relics) {
      const fn = registries.relics[relicId].hooks?.[hook];
      if (fn) {
        events.emit({ type: 'RELIC_TRIGGERED', relicId, label: registries.relics[relicId].name });
        fn(ctx);
      }
    }
  }

  function dispatchGuestSnack(hook: HookName, seatIdx: number): void {
    const seat = state.seats[seatIdx];
    if (!seat?.guestId) return;
    ctx.seat = seatIdx;
    const guestFn = registries.guests[seat.guestId].hooks?.[hook];
    if (guestFn) {
      events.emit({ type: 'GUEST_ABILITY', seat: seatIdx, guestId: seat.guestId, label: registries.guests[seat.guestId].name });
      guestFn(ctx);
    }
    if (seat.snackId) {
      const snackFn = registries.snacks[seat.snackId].hooks?.[hook];
      if (snackFn) {
        events.emit({ type: 'SNACK_TRIGGERED', seat: seatIdx, snackId: seat.snackId, label: registries.snacks[seat.snackId].name });
        snackFn(ctx);
      }
    }
  }

  function resolvePass(seatIdx: number): void {
    const seat = state.seats[seatIdx];
    if (!seat?.guestId || seat.outTurns > 0) return;
    const guest = registries.guests[seat.guestId];
    const cap = effectiveMax(state, registries, seatIdx) - 1;
    seat.drunk = clamp(seat.drunk + PASS_DRUNK, 0, Math.max(0, cap));
    events.emit({ type: 'SEAT_PASS', seat: seatIdx, guestId: seat.guestId, drunkAfter: seat.drunk });
    const boss = state.activeBossId ? registries.bosses[state.activeBossId] : null;
    ctx.seat = seatIdx;
    ctx.addBase(guest.passBase * (boss?.passBaseMultiplier ?? 1), guest.name);
    dispatchGuestSnack('ON_PASS', seatIdx);
    dispatchRelics('ON_PASS', seatIdx);
  }

  /** Returns false when a blackout cut the chain. */
  function resolveLand(seatIdx: number, bounceIndex: number): boolean {
    const seat = state.seats[seatIdx];
    if (!seat?.guestId) return true;
    const guest = registries.guests[seat.guestId];
    const snack = seat.snackId ? registries.snacks[seat.snackId] : null;
    ctx.seat = seatIdx;
    ctx.bounceIndex = bounceIndex;

    const repeatPenalty =
      state.activeBossId && (landCounts.get(seatIdx) ?? 0) >= 1
        ? (registries.bosses[state.activeBossId].repeatLandDrunkPenalty ?? 0)
        : 0;
    landCounts.set(seatIdx, (landCounts.get(seatIdx) ?? 0) + 1);

    const drunkGain =
      (bounceIndex === 0 ? LAND_DRUNK : BOUNCE_LAND_DRUNK) +
      (snack?.landDrunkDelta ?? 0) + repeatPenalty;
    seat.drunk = Math.max(0, seat.drunk + drunkGain);
    const effMax = effectiveMax(state, registries, seatIdx);

    if (seat.drunk >= effMax) {
      // Rescue 1: Dai Ca opposite seat tanks the blackout (once per spin).
      const opposite = state.seats[wrapIndex(seatIdx + SEAT_COUNT / 2)];
      if (!daiCaRescueUsed && opposite?.guestId === 'dai_ca_bung_bia' && opposite.outTurns === 0) {
        daiCaRescueUsed = true;
        seat.drunk = effMax - 1;
        const oppIdx = wrapIndex(seatIdx + SEAT_COUNT / 2);
        opposite.drunk = Math.min(
          opposite.drunk + 20, effectiveMax(state, registries, oppIdx) - 1,
        );
        events.emit({ type: 'BLACKOUT_SAVED', seat: seatIdx, guestId: seat.guestId, label: 'Đại Ca gánh thay!' });
      } else {
        // Rescue 2: Chia Khoa Xe relic, once per run.
        const rescueRelic = state.relics.find(
          (id) => registries.relics[id].flags?.rescueBlackoutOncePerRun,
        );
        const runtime = rescueRelic ? (state.relicRuntime[rescueRelic] ??= {}) : null;
        if (rescueRelic && runtime && !runtime['used']) {
          runtime['used'] = true;
          seat.drunk = effMax - 1;
          events.emit({ type: 'BLACKOUT_SAVED', seat: seatIdx, guestId: seat.guestId, label: 'Chìa Khóa Xe cứu nguy!' });
        } else {
          blackout = true;
          seat.outTurns = 2;
          state.stats.totalBlackouts += 1;
          events.emit({ type: 'BLACKOUT', seat: seatIdx, guestId: seat.guestId });
          dispatchRelics('ON_BLACKOUT', seatIdx);
          return false;
        }
      }
    }

    const ratio = drunkRatio(state, registries, seatIdx);
    const zone = drunkZone(ratio);
    events.emit({
      type: 'SEAT_LAND', seat: seatIdx, guestId: seat.guestId,
      drunkAfter: seat.drunk, zone, bounceIndex,
    });
    if (zone === 'SWEET') {
      state.stats.sweetSpotHits += 1;
      events.emit({ type: 'SWEET_SPOT_HIT', seat: seatIdx, guestId: seat.guestId, drunkAfter: seat.drunk });
    }

    const sweetTable = state.seats.filter(
      (s, i) => s.guestId && s.outTurns === 0 && drunkRatio(state, registries, i) >= 0.85,
    ).length;
    const retrigger =
      sweetTable >= 3 &&
      state.relics.some((id) => registries.relics[id].flags?.retriggerLandWhenSweetTable);
    const effectCount = retrigger ? 2 : 1;

    for (let t = 0; t < effectCount; t += 1) {
      ctx.seat = seatIdx;
      ctx.addBase(guest.landBase, guest.name);
      if (snack?.landBase) ctx.addBase(snack.landBase, snack.name);
      if (zone === 'NGA') ctx.addMult(0.5, 'Ngà ngà');
      if (zone === 'SWEET') ctx.mulMult(2, 'Hấp hối vàng ×2');
      dispatchGuestSnack('ON_LAND', seatIdx);
      if (zone === 'SWEET') dispatchGuestSnack('ON_SWEET_SPOT', seatIdx);
      dispatchRelics('ON_LAND', seatIdx);
      if (zone === 'SWEET') dispatchRelics('ON_SWEET_SPOT', seatIdx);
    }
    return true;
  }

  /** Walk `walkSteps` seats from `start`, passing intermediates, landing at the end. */
  function walk(start: number, walkSteps: number, bounceIndex: number): number {
    const sign = dir === 'CW' ? 1 : -1;
    let remaining = walkSteps;
    let pos = start;
    let passGuard = 0;
    while (remaining > 1 && passGuard < 32) {
      passGuard += 1;
      pos = wrapIndex(pos + sign);
      remaining -= 1;
      resolvePass(pos);
      if (driftSteps > 0) {
        remaining += driftSteps;
        driftUsed += driftSteps;
        driftSteps = 0;
      }
      if (blackout) return pos;
    }
    let landSeat = wrapIndex(pos + sign);
    // Slide past empty / unconscious seats without scoring.
    for (let guard = 0; guard < SEAT_COUNT; guard += 1) {
      const seat = state.seats[landSeat];
      if (seat?.guestId && seat.outTurns === 0) break;
      landSeat = wrapIndex(landSeat + sign);
    }
    const target = state.seats[landSeat];
    if (target?.guestId && target.outTurns === 0) {
      resolveLand(landSeat, bounceIndex);
    }
    return landSeat;
  }

  let current = walk(fromSeat, steps, 0);
  let bounceIndex = 0;
  while (!blackout && hopQueue.length > 0 && bounceIndex < maxBounces) {
    const hop = hopQueue.shift()!;
    bounceIndex += 1;
    state.stats.totalBounces += 1;
    if (hop.reverse) {
      dir = dir === 'CW' ? 'CCW' : 'CW';
      maxBounces += state.relics.some((id) => registries.relics[id].flags?.reverseExtendsBounceCap) ? 1 : 0;
      events.emit({ type: 'BOTTLE_REVERSE', fromSeat: current, steps: hop.steps, direction: dir, bounceIndex });
      ctx.seat = current;
      ctx.bounceIndex = bounceIndex;
      dispatchRelics('ON_BOUNCE', current);
    } else {
      events.emit({ type: 'BOTTLE_BOUNCE', fromSeat: current, steps: hop.steps, direction: dir, bounceIndex });
    }
    current = walk(current, hop.steps, bounceIndex);
  }
  hopQueue.length = 0;
  state.bottleSeat = current;

  ctx.seat = current;
  ctx.bounceIndex = bounceIndex;
  dispatchRelics('ON_SPIN_END', current);

  // Unconscious guests recover one turn per spin (not the one who just fell).
  for (const idx of outBefore) {
    const seat = state.seats[idx];
    if (seat && seat.outTurns > 0) seat.outTurns -= 1;
  }

  let spinScore = 0;
  if (blackout) {
    events.emit({ type: 'SCORE_LOST', spinBase, addMult, xMult });
  } else {
    spinScore = Math.round(spinBase * (state.baseMult + addMult) * xMult);
    state.score += spinScore;
    if (spinScore > state.stats.bestSpinScore) state.stats.bestSpinScore = spinScore;
    events.emit({
      type: 'SCORE_BANKED', spinBase, addMult, xMult, spinScore, scoreAfter: state.score,
    });
  }

  if (state.score >= state.targetScore) {
    state.stageStatus = 'CLEARED';
    const reward = 8 + state.turnsLeft * 2;
    state.credits += reward;
    events.emit({ type: 'STAGE_CLEAR', stage: state.stage, score: state.score, rewardCredits: reward });
  } else if (state.turnsLeft <= 0) {
    state.stageStatus = 'FAILED';
    state.runPhase = 'RUN_LOST';
    events.emit({ type: 'STAGE_FAIL', stage: state.stage, score: state.score, targetScore: state.targetScore });
    events.emit({ type: 'RUN_ENDED', won: false, finalStage: state.stage });
  }

  return { ok: true, events: events.getEvents(), spinBase, addMult, xMult, spinScore, blackout };
}
