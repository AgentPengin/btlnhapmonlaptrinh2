import { describe, expect, it } from 'vitest';
import {
  createGameState, reorderRelics, startStage, swapSeats, swapSnacks, useConsumable,
} from '../../src/core/index.ts';
import { DEFAULT_GUEST_ORDER, DEFAULT_REGISTRIES } from '../../src/data/index.ts';

const R = DEFAULT_REGISTRIES;

describe('setup phase actions', () => {
  it('swaps guests with their drunkness, snacks separately', () => {
    const state = createGameState({
      guestOrder: DEFAULT_GUEST_ORDER, drunk: [10, 20, 0, 0, 0, 0, 0, 0],
      snacks: ['lac_rang', null, null, null, null, null, null, null],
    }, R);
    startStage(state, R);
    expect(swapSeats(state, 0, 1).ok).toBe(true);
    expect(state.seats[0]!.guestId).toBe('co_ao_hoa');
    expect(state.seats[0]!.drunk).toBe(20);
    expect(state.seats[0]!.snackId).toBe('lac_rang');
    expect(swapSnacks(state, 0, 1).ok).toBe(true);
    expect(state.seats[1]!.snackId).toBe('lac_rang');
  });

  it('reorders relics left-to-right', () => {
    const state = createGameState({
      guestOrder: DEFAULT_GUEST_ORDER, relics: ['do_khui_bia', 'dong_xu_ho'],
    }, R);
    expect(reorderRelics(state, 1, 0).ok).toBe(true);
    expect(state.relics).toEqual(['dong_xu_ho', 'do_khui_bia']);
  });

  it('consumables sober, wake and pump drunkness', () => {
    const state = createGameState({
      guestOrder: DEFAULT_GUEST_ORDER, drunk: [90, 50, 50, 0, 0, 0, 0, 0],
    }, R);
    startStage(state, R);
    state.seats[0]!.outTurns = 2;
    state.consumables = ['chen_tra_da', 'khan_lanh', 'xi_ruou_lau'];
    expect(useConsumable(state, R, 0, 0).ok).toBe(true);
    expect(state.seats[0]!.drunk).toBe(60);
    expect(state.seats[0]!.outTurns).toBe(0);
    expect(useConsumable(state, R, 0, 1).ok).toBe(true);
    expect(state.seats[1]!.drunk).toBe(35);
    expect(state.seats[2]!.drunk).toBe(35);
    expect(useConsumable(state, R, 0, 3).ok).toBe(true);
    expect(state.seats[3]!.drunk).toBe(25);
    expect(state.consumables).toEqual([]);
  });
});
