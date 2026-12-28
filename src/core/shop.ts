import type { DataRegistries } from './defs.ts';
import type { Rng } from './rng.ts';
import {
  MAX_CONSUMABLES, MAX_RELICS,
  type ConsumableId, type GameState, type GuestId, type RelicId, type SnackId,
} from './types.ts';

export type ShopOffer =
  | { kind: 'RELIC'; id: RelicId; price: number; sold: boolean }
  | { kind: 'SNACK'; id: SnackId; price: number; sold: boolean }
  | { kind: 'GUEST'; id: GuestId; price: number; sold: boolean }
  | { kind: 'CONSUMABLE'; id: ConsumableId; price: number; sold: boolean };

export interface ShopState {
  offers: ShopOffer[];
  rerollCost: number;
}

export interface ShopResult {
  ok: boolean;
  reason?: string;
  /** Set when the bought item needs a seat target (snack / guest). */
  needsSeat?: 'SNACK' | 'GUEST';
}

export function generateShop(state: GameState, registries: DataRegistries, rng: Rng): ShopState {
  const offers: ShopOffer[] = [];
  const relicPool = (Object.keys(registries.relics) as RelicId[])
    .filter((id) => !state.relics.includes(id));
  for (const id of rng.shuffle([...relicPool]).slice(0, 2)) {
    offers.push({ kind: 'RELIC', id, price: registries.relics[id].cost, sold: false });
  }
  const snackPool = Object.keys(registries.snacks) as SnackId[];
  for (const id of rng.shuffle([...snackPool]).slice(0, 2)) {
    offers.push({ kind: 'SNACK', id, price: registries.snacks[id].cost, sold: false });
  }
  const seated = new Set(state.seats.map((s) => s.guestId));
  const guestPool = (Object.keys(registries.guests) as GuestId[])
    .filter((id) => !seated.has(id));
  if (guestPool.length > 0) {
    const id = rng.pick(guestPool);
    offers.push({ kind: 'GUEST', id, price: registries.guests[id].cost, sold: false });
  }
  const consumablePool = Object.keys(registries.consumables) as ConsumableId[];
  const consumableId = rng.pick(consumablePool);
  offers.push({
    kind: 'CONSUMABLE', id: consumableId,
    price: registries.consumables[consumableId].cost, sold: false,
  });
  return { offers, rerollCost: 3 };
}

export function rerollShop(
  state: GameState, registries: DataRegistries, rng: Rng, shop: ShopState,
): ShopResult {
  if (state.credits < shop.rerollCost) return { ok: false, reason: 'NOT_ENOUGH_CREDITS' };
  state.credits -= shop.rerollCost;
  const fresh = generateShop(state, registries, rng);
  shop.offers = fresh.offers;
  shop.rerollCost += 1;
  return { ok: true };
}

export function buyOffer(state: GameState, shop: ShopState, index: number): ShopResult {
  const offer = shop.offers[index];
  if (!offer || offer.sold) return { ok: false, reason: 'OFFER_UNAVAILABLE' };
  if (state.credits < offer.price) return { ok: false, reason: 'NOT_ENOUGH_CREDITS' };
  if (offer.kind === 'RELIC' && state.relics.length >= MAX_RELICS) {
    return { ok: false, reason: 'RELIC_TRAY_FULL' };
  }
  if (offer.kind === 'CONSUMABLE' && state.consumables.length >= MAX_CONSUMABLES) {
    return { ok: false, reason: 'CONSUMABLES_FULL' };
  }
  state.credits -= offer.price;
  offer.sold = true;
  if (offer.kind === 'RELIC') state.relics.push(offer.id);
  else if (offer.kind === 'CONSUMABLE') state.consumables.push(offer.id);
  return {
    ok: true,
    needsSeat: offer.kind === 'SNACK' ? 'SNACK' : offer.kind === 'GUEST' ? 'GUEST' : undefined,
  };
}

/** Place a bought snack/guest onto a seat (replacing what was there). */
export function placeOnSeat(
  state: GameState, kind: 'SNACK' | 'GUEST', id: SnackId | GuestId, seatIdx: number,
): ShopResult {
  const seat = state.seats[seatIdx];
  if (!seat) return { ok: false, reason: 'INVALID_SEAT' };
  if (kind === 'SNACK') {
    seat.snackId = id as SnackId;
  } else {
    seat.guestId = id as GuestId;
    seat.drunk = 0;
    seat.outTurns = 0;
  }
  return { ok: true };
}

export function sellRelic(
  state: GameState, registries: DataRegistries, index: number,
): ShopResult {
  const id = state.relics[index];
  if (!id) return { ok: false, reason: 'NO_RELIC' };
  state.credits += Math.floor(registries.relics[id].cost / 2);
  state.relics.splice(index, 1);
  return { ok: true };
}
