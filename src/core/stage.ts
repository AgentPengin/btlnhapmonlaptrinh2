import type { DataRegistries } from './defs.ts';
import { EventCollector, type GameEvent } from './events.ts';
import type { Rng } from './rng.ts';
import { effectiveMax } from './state.ts';
import {
  DEFAULT_TURNS, SEAT_COUNT, type BossId, type GameState,
} from './types.ts';

export function startStage(
  state: GameState, registries: DataRegistries,
): { ok: boolean; events: GameEvent[] } {
  const events = new EventCollector();
  const config = registries.stages.find((s) => s.stage === state.stage) ?? registries.stages[0]!;
  state.zone = config.zone;
  state.targetScore = config.targetScore;
  state.score = 0;
  state.stageStatus = 'PLAYING';
  state.runPhase = 'STAGE';
  state.activeBossId = config.isBoss ? state.zoneBossId : null;
  const boss = state.activeBossId ? registries.bosses[state.activeBossId] : null;
  state.turnsLeft = boss?.turnsOverride ?? DEFAULT_TURNS;

  if (boss?.emptyOppositeSeats) {
    for (const seatIdx of [1, 1 + SEAT_COUNT / 2]) {
      const seat = state.seats[seatIdx];
      if (seat?.guestId) {
        state.benchedGuests.push({ seat: seatIdx, guestId: seat.guestId, drunk: seat.drunk });
        seat.guestId = null;
        seat.drunk = 0;
        seat.outTurns = 0;
      }
    }
  }
  events.emit({
    type: 'STAGE_STARTED', stage: state.stage, zone: state.zone,
    targetScore: state.targetScore, activeBossId: state.activeBossId, zoneBossId: state.zoneBossId,
  });
  return { ok: true, events: events.getEvents() };
}

/**
 * Advance after a cleared stage. Drunkness persists inside a zone
 * (-15% of max, unconscious guests wake at 65%); a new zone rests harder (-40%).
 */
export function advanceStage(
  state: GameState, registries: DataRegistries, rng: Rng,
): { ok: boolean; reason?: string; events: GameEvent[] } {
  if (state.stageStatus !== 'CLEARED') return { ok: false, reason: 'STAGE_NOT_CLEARED', events: [] };
  // Restore benched guests first.
  for (const benched of state.benchedGuests) {
    const seat = state.seats[benched.seat];
    if (seat && !seat.guestId) {
      seat.guestId = benched.guestId;
      seat.drunk = benched.drunk;
    }
  }
  state.benchedGuests = [];
  state.activeBossId = null;

  const next = registries.stages.find((s) => s.stage === state.stage + 1);
  if (!next) {
    state.runPhase = 'RUN_WON';
    const events = new EventCollector();
    events.emit({ type: 'RUN_ENDED', won: true, finalStage: state.stage });
    return { ok: true, events: events.getEvents() };
  }
  const newZone = next.zone !== state.zone;
  const reliefRatio = newZone ? 0.3 : 0.15;
  state.seats.forEach((seat, i) => {
    if (!seat.guestId) return;
    const effMax = effectiveMax(state, registries, i);
    if (seat.outTurns > 0) {
      seat.outTurns = 0;
      seat.drunk = Math.round(effMax * 0.65);
    } else {
      seat.drunk = Math.max(0, Math.round(seat.drunk - effMax * reliefRatio));
    }
  });
  state.stage = next.stage;
  // The table builds tolerance: permanent base multiplier growth per stage.
  state.baseMult = Math.round((state.baseMult + 0.5) * 10) / 10;
  if (newZone) {
    const bossIds = (Object.keys(registries.bosses) as BossId[]).filter((b) => b !== state.zoneBossId);
    state.zoneBossId = rng.pick(bossIds);
  }
  return startStage(state, registries);
}
