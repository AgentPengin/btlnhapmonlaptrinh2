import type { BossId, Direction, DrunkZone, GuestId, RelicId, SnackId } from './types.ts';

export type GameEventPayload =
  | { type: 'STAGE_STARTED'; stage: number; zone: number; targetScore: number; activeBossId: BossId | null; zoneBossId: BossId }
  | { type: 'BOTTLE_SPIN_START'; fromSeat: number; power: number; direction: Direction; steps: number; offset: number }
  | { type: 'SEAT_PASS'; seat: number; guestId: GuestId; drunkAfter: number }
  | { type: 'SEAT_LAND'; seat: number; guestId: GuestId; drunkAfter: number; zone: DrunkZone; bounceIndex: number }
  | { type: 'DRUNK_CHANGED'; seat: number; delta: number; drunkAfter: number; reason: string }
  | { type: 'SWEET_SPOT_HIT'; seat: number; guestId: GuestId; drunkAfter: number }
  | { type: 'SCORE_POPUP'; seat: number | null; kind: 'ADD_BASE' | 'ADD_MULT' | 'MUL_MULT'; amount: number; label: string }
  | { type: 'GUEST_ABILITY'; seat: number; guestId: GuestId; label: string }
  | { type: 'SNACK_TRIGGERED'; seat: number; snackId: SnackId; label: string }
  | { type: 'RELIC_TRIGGERED'; relicId: RelicId; label: string }
  | { type: 'BOTTLE_BOUNCE'; fromSeat: number; steps: number; direction: Direction; bounceIndex: number }
  | { type: 'BOTTLE_REVERSE'; fromSeat: number; steps: number; direction: Direction; bounceIndex: number }
  | { type: 'BLACKOUT'; seat: number; guestId: GuestId }
  | { type: 'BLACKOUT_SAVED'; seat: number; guestId: GuestId; label: string }
  | { type: 'CREDITS_CHANGED'; delta: number; creditsAfter: number; reason: string }
  | { type: 'SCORE_BANKED'; spinBase: number; addMult: number; xMult: number; spinScore: number; scoreAfter: number }
  | { type: 'SCORE_LOST'; spinBase: number; addMult: number; xMult: number }
  | { type: 'STAGE_CLEAR'; stage: number; score: number; rewardCredits: number }
  | { type: 'STAGE_FAIL'; stage: number; score: number; targetScore: number }
  | { type: 'RUN_ENDED'; won: boolean; finalStage: number };

export type GameEvent = GameEventPayload & { seq: number };

export class EventCollector {
  private readonly events: GameEvent[] = [];
  private nextSeq = 1;
  emit(payload: GameEventPayload): void {
    this.events.push({ ...payload, seq: this.nextSeq } as GameEvent);
    this.nextSeq += 1;
  }
  getEvents(): GameEvent[] {
    return this.events;
  }
}
