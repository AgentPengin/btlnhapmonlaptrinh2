import { describe, expect, it } from 'vitest';
import {
  buyOffer, createGameState, createSeededRng, generateShop, placeOnSeat,
  rerollShop, sellRelic, startStage,
} from '../../src/core/index.ts';
import { DEFAULT_GUEST_ORDER, DEFAULT_REGISTRIES } from '../../src/data/index.ts';

const R = DEFAULT_REGISTRIES;

function shopState(credits = 30) {
  const state = createGameState({
    guestOrder: DEFAULT_GUEST_ORDER, credits, relics: ['do_khui_bia'],
  }, R);
  startStage(state, R);
  return state;
}

describe('shop', () => {
  it('offers 2 relics, 2 snacks, 1 bench guest, 1 consumable', () => {
    const state = shopState();
    const shop = generateShop(state, R, createSeededRng(7));
    expect(shop.offers.filter((o) => o.kind === 'RELIC')).toHaveLength(2);
    expect(shop.offers.filter((o) => o.kind === 'SNACK')).toHaveLength(2);
    expect(shop.offers.filter((o) => o.kind === 'GUEST')).toHaveLength(1);
    expect(shop.offers.filter((o) => o.kind === 'CONSUMABLE')).toHaveLength(1);
    expect(shop.offers.some((o) => o.kind === 'RELIC' && o.id === 'do_khui_bia')).toBe(false);
  });

  it('buying deducts credits, marks sold, snack needs a seat', () => {
    const state = shopState();
    const shop = generateShop(state, R, createSeededRng(7));
    const idx = shop.offers.findIndex((o) => o.kind === 'SNACK');
    const price = shop.offers[idx]!.price;
    const result = buyOffer(state, shop, idx);
    expect(result.ok).toBe(true);
    expect(result.needsSeat).toBe('SNACK');
    expect(state.credits).toBe(30 - price);
    expect(buyOffer(state, shop, idx).ok).toBe(false);
    const offer = shop.offers[idx]!;
    if (offer.kind === 'SNACK') {
      expect(placeOnSeat(state, 'SNACK', offer.id, 4).ok).toBe(true);
      expect(state.seats[4]!.snackId).toBe(offer.id);
    }
  });

  it('reroll costs 3 then escalates; sellback is 50%', () => {
    const state = shopState();
    const shop = generateShop(state, R, createSeededRng(7));
    expect(rerollShop(state, R, createSeededRng(8), shop).ok).toBe(true);
    expect(state.credits).toBe(27);
    expect(shop.rerollCost).toBe(4);
    expect(sellRelic(state, R, 0).ok).toBe(true);
    expect(state.credits).toBe(27 + Math.floor(R.relics.do_khui_bia.cost / 2));
    expect(state.relics).toEqual([]);
  });

  it('blocks buying without credits or tray space', () => {
    const poor = shopState(1);
    const shop = generateShop(poor, R, createSeededRng(7));
    expect(buyOffer(poor, shop, 0).reason).toBe('NOT_ENOUGH_CREDITS');
    const full = shopState();
    full.relics = ['do_khui_bia', 'dong_xu_ho', 'xu_co_lo_vuong', 'chia_khoa_xe', 'dieu_quat_tran'];
    const shop2 = generateShop(full, R, createSeededRng(7));
    const idx = shop2.offers.findIndex((o) => o.kind === 'RELIC');
    expect(buyOffer(full, shop2, idx).reason).toBe('RELIC_TRAY_FULL');
  });
});
