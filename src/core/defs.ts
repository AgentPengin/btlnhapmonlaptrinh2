import type { EventCollector } from './events.ts';
import type {
  BossId, ConsumableId, Direction, GameState, GuestId, RelicId, Seat, SnackId, StageConfig,
} from './types.ts';

/** Mutable scoring context handed to guest/snack/relic hooks during a spin. */
export interface SpinCtx {
  state: GameState;
  events: EventCollector;
  /** Seat currently being resolved. */
  seat: number;
  bounceIndex: number;
  blackoutHappened: boolean;
  addBase(amount: number, label: string): void;
  addMult(amount: number, label: string): void;
  mulMult(factor: number, label: string): void;
  addCredits(amount: number, reason: string): void;
  /** Change a seat's drunkness (negative = sobering, may trigger relics). */
  changeDrunk(seat: number, delta: number, reason: string): void;
  drunkRatio(seat: number): number;
  effectiveMax(seat: number): number;
  /** Queue an extra hop after this land resolves. */
  /** Queue a hop continuing in the current direction. */
  queueBounce(steps: number, label: string): void;
  queueReverse(steps: number, label: string): void;
  /** Extend the current walk by extra pass steps (grease drift). */
  addDriftSteps(steps: number): void;
}

export type HookName =
  | 'ON_STAGE_START' | 'ON_PASS' | 'ON_LAND' | 'ON_DRUNK_CHANGE' | 'ON_SWEET_SPOT'
  | 'ON_BOUNCE' | 'ON_BLACKOUT' | 'ON_SPIN_END' | 'ON_STAGE_END';

export type HookFn = (ctx: SpinCtx) => void;
export type HookMap = Partial<Record<HookName, HookFn>>;

export interface GuestDef {
  id: GuestId;
  name: string;
  look: string;
  passBase: number;
  landBase: number;
  maxDrunk: number;
  description: string;
  cost: number;
  shopOnly?: boolean;
  hooks?: HookMap;
}

export interface SnackDef {
  id: SnackId;
  name: string;
  cost: number;
  description: string;
  /** Base points on land. */
  landBase?: number;
  /** Drunk change applied to the landing seat before blackout check. */
  landDrunkDelta?: number;
  hooks?: HookMap;
}

export interface RelicDef {
  id: RelicId;
  name: string;
  rarity: 'COMMON' | 'UNCOMMON' | 'RARE';
  cost: number;
  description: string;
  /** Declarative flags read generically by core (no relic-id checks in core). */
  flags?: {
    zeroOffset?: boolean;
    rescueBlackoutOncePerRun?: boolean;
    retriggerLandWhenSweetTable?: boolean;
    reverseExtendsBounceCap?: boolean;
  };
  hooks?: HookMap;
}

export type ConsumableEffect =
  | { kind: 'SOBER_SEAT'; amount: number; wake: boolean }
  | { kind: 'SOBER_SEAT_AND_NEIGHBORS'; amount: number }
  | { kind: 'DRUNK_SEAT'; amount: number }
  | { kind: 'REROLL_BOSS' };

export interface ConsumableDef {
  id: ConsumableId;
  name: string;
  cost: number;
  description: string;
  target: 'SEAT' | 'SHOP';
  effect: ConsumableEffect;
}

export interface BossDef {
  id: BossId;
  name: string;
  description: string;
  effectiveMaxCap?: number;
  offsetRange?: [number, number];
  flipDirectionEachSpin?: boolean;
  turnsOverride?: number;
  passBaseMultiplier?: number;
  emptyOppositeSeats?: boolean;
  repeatLandDrunkPenalty?: number;
}

export interface DataRegistries {
  guests: Record<GuestId, GuestDef>;
  snacks: Record<SnackId, SnackDef>;
  relics: Record<RelicId, RelicDef>;
  consumables: Record<ConsumableId, ConsumableDef>;
  bosses: Record<BossId, BossDef>;
  stages: StageConfig[];
}

export type { Seat };
