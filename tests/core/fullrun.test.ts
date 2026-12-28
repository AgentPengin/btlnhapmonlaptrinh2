import { describe, expect, it } from 'vitest';
import {
  advanceStage, buyOffer, createGameState, createSeededRng, executeSpin,
  generateShop, getSpinPreview, placeOnSeat, startStage,
} from '../../src/core/index.ts';
import { DEFAULT_GUEST_ORDER, DEFAULT_REGISTRIES } from '../../src/data/index.ts';

const R = DEFAULT_REGISTRIES;

/** Greedy bot: aim the cone at seats that land near (not over) the sweet spot. */
function botSpin(state: ReturnType<typeof createGameState>, rng: ReturnType<typeof createSeededRng>) {
  let best: { power: number; direction: 'CW' | 'CCW'; score: number } = { power: 5, direction: 'CW', score: -Infinity };
  for (const direction of ['CW', 'CCW'] as const) {
    for (let power = 1; power <= 12; power += 1) {
      const preview = getSpinPreview(state, R, power, direction);
      let score = 0;
      for (const seatIdx of preview.landingSeats) {
        const seat = state.seats[seatIdx];
        if (!seat?.guestId || seat.outTurns > 0) { score -= 30; continue; }
        const after = (seat.drunk + 20) / R.guests[seat.guestId].maxDrunk;
        score += after >= 1 ? -200 : 100 - Math.abs(0.93 - after) * 160;
      }
      if (score > best.score) best = { power, direction, score };
    }
  }
  return executeSpin(state, R, rng, best.power, best.direction);
}

describe('full run loop', () => {
  it('bot plays through stages and shops without getting stuck', () => {
    const rng = createSeededRng(20261228);
    const state = createGameState({
      seed: 20261228, guestOrder: DEFAULT_GUEST_ORDER, credits: 4,
      snacks: ['lac_rang', null, 'xien_nuong', null, null, 'chanh_muoi', null, null],
      relics: ['do_khui_bia'],
      drunk: [45, 60, 70, 65, 40, 55, 35, 45],
    }, R);
    startStage(state, R);
    let guard = 0;
    while (state.runPhase !== 'RUN_WON' && state.runPhase !== 'RUN_LOST' && guard < 60) {
      guard += 1;
      while (state.stageStatus === 'PLAYING') botSpin(state, rng);
      if (state.stageStatus === 'CLEARED') {
        if (state.stage >= 9) { advanceStage(state, R, rng); break; }
        state.runPhase = 'SHOP';
        const shop = generateShop(state, R, rng);
        shop.offers.forEach((offer, i) => {
          if (offer.kind === 'RELIC' || offer.kind === 'SNACK') {
            const result = buyOffer(state, shop, i);
            if (result.ok && result.needsSeat === 'SNACK' && offer.kind === 'SNACK') {
              placeOnSeat(state, 'SNACK', offer.id, Math.floor(rng.next() * 8));
            }
          }
        });
        advanceStage(state, R, rng);
      }
    }
    expect(['RUN_WON', 'RUN_LOST']).toContain(state.runPhase);
    expect(state.stats.totalSpins).toBeGreaterThan(0);
  });
});
