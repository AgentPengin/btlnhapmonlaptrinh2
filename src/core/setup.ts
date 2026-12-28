import type { DataRegistries } from './defs.ts';
import { wrapIndex, type GameState } from './types.ts';

export interface ActionResult {
  ok: boolean;
  reason?: string;
}

/** Setup phase: free, unlimited. Guests swap seats (drunkness travels with them). */
export function swapSeats(state: GameState, a: number, b: number): ActionResult {
  const seatA = state.seats[a];
  const seatB = state.seats[b];
  if (!seatA || !seatB) return { ok: false, reason: 'INVALID_SEAT' };
  [seatA.guestId, seatB.guestId] = [seatB.guestId, seatA.guestId];
  [seatA.drunk, seatB.drunk] = [seatB.drunk, seatA.drunk];
  [seatA.outTurns, seatB.outTurns] = [seatB.outTurns, seatA.outTurns];
  return { ok: true };
}

export function swapSnacks(state: GameState, a: number, b: number): ActionResult {
  const seatA = state.seats[a];
  const seatB = state.seats[b];
  if (!seatA || !seatB) return { ok: false, reason: 'INVALID_SEAT' };
  [seatA.snackId, seatB.snackId] = [seatB.snackId, seatA.snackId];
  return { ok: true };
}

export function reorderRelics(state: GameState, from: number, to: number): ActionResult {
  if (from < 0 || to < 0 || from >= state.relics.length || to >= state.relics.length) {
    return { ok: false, reason: 'INVALID_INDEX' };
  }
  const [moved] = state.relics.splice(from, 1);
  state.relics.splice(to, 0, moved!);
  return { ok: true };
}

export function useConsumable(
  state: GameState, registries: DataRegistries, index: number, targetSeat?: number,
): ActionResult {
  const id = state.consumables[index];
  if (!id) return { ok: false, reason: 'NO_CONSUMABLE' };
  const def = registries.consumables[id];
  const effect = def.effect;
  if (effect.kind === 'REROLL_BOSS') {
    if (state.runPhase !== 'SHOP') return { ok: false, reason: 'SHOP_ONLY' };
    const others = (Object.keys(registries.bosses) as Array<keyof typeof registries.bosses>)
      .filter((b) => b !== state.zoneBossId);
    state.zoneBossId = others[state.seed % others.length]!;
  } else {
    if (targetSeat === undefined || !state.seats[targetSeat]?.guestId) {
      return { ok: false, reason: 'INVALID_TARGET' };
    }
    const apply = (seatIdx: number, delta: number): void => {
      const seat = state.seats[seatIdx];
      if (seat?.guestId) seat.drunk = Math.max(0, seat.drunk + delta);
    };
    if (effect.kind === 'SOBER_SEAT') {
      apply(targetSeat, -effect.amount);
      if (effect.wake) state.seats[targetSeat]!.outTurns = 0;
    } else if (effect.kind === 'SOBER_SEAT_AND_NEIGHBORS') {
      apply(targetSeat, -effect.amount);
      apply(wrapIndex(targetSeat - 1), -effect.amount);
      apply(wrapIndex(targetSeat + 1), -effect.amount);
    } else {
      apply(targetSeat, effect.amount);
    }
  }
  state.consumables.splice(index, 1);
  return { ok: true };
}
