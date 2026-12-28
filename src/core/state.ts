import type { DataRegistries } from './defs.ts';
import { createSeededRng } from './rng.ts';
import {
  DEFAULT_TURNS, NGA_RATIO, SEAT_COUNT, SWEET_SPOT_RATIO,
  type BossId, type DrunkZone, type GameState, type GuestId, type RelicId, type Seat, type SnackId,
} from './types.ts';

export interface CreateStateOptions {
  seed?: number;
  stage?: number;
  credits?: number;
  baseMult?: number;
  guestOrder: GuestId[];
  /** Initial drunk per seat (index-aligned). */
  drunk?: number[];
  snacks?: Array<SnackId | null>;
  relics?: RelicId[];
  zoneBossId?: BossId;
  bottleSeat?: number;
}

export function createGameState(options: CreateStateOptions, registries: DataRegistries): GameState {
  const seed = options.seed ?? 1337;
  const stage = options.stage ?? 1;
  const config = registries.stages.find((s) => s.stage === stage) ?? registries.stages[0]!;
  const rng = createSeededRng(seed ^ (config.zone * 0x9e3779b9));
  const bossIds = Object.keys(registries.bosses) as BossId[];
  const seats: Seat[] = Array.from({ length: SEAT_COUNT }, (_, i) => ({
    guestId: options.guestOrder[i] ?? null,
    drunk: options.drunk?.[i] ?? 0,
    outTurns: 0,
    snackId: options.snacks?.[i] ?? null,
  }));
  return {
    seed, stage: config.stage, zone: config.zone, targetScore: config.targetScore,
    score: 0, turnsLeft: DEFAULT_TURNS, baseMult: options.baseMult ?? 1,
    credits: options.credits ?? 0, bottleSeat: options.bottleSeat ?? 0,
    seats, relics: [...(options.relics ?? [])], consumables: [],
    zoneBossId: options.zoneBossId ?? rng.pick(bossIds),
    activeBossId: null, stageStatus: 'PLAYING', runPhase: 'STAGE',
    spinCount: 0, benchedGuests: [], relicRuntime: {},
    stats: { bestSpinScore: 0, totalSpins: 0, totalBlackouts: 0, totalBounces: 0, sweetSpotHits: 0 },
  };
}

/** Effective blackout threshold for a seat (boss may cap it). */
export function effectiveMax(state: GameState, registries: DataRegistries, seatIdx: number): number {
  const seat = state.seats[seatIdx];
  if (!seat?.guestId) return 100;
  const base = registries.guests[seat.guestId].maxDrunk;
  const cap = state.activeBossId ? registries.bosses[state.activeBossId].effectiveMaxCap : undefined;
  return cap !== undefined ? Math.min(base, cap) : base;
}

export function drunkRatio(state: GameState, registries: DataRegistries, seatIdx: number): number {
  const seat = state.seats[seatIdx];
  if (!seat?.guestId) return 0;
  return seat.drunk / effectiveMax(state, registries, seatIdx);
}

export function drunkZone(ratio: number): DrunkZone {
  if (ratio >= SWEET_SPOT_RATIO) return 'SWEET';
  if (ratio >= NGA_RATIO) return 'NGA';
  return 'TINH';
}
