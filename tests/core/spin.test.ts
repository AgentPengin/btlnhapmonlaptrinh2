import { describe, expect, it } from 'vitest';
import {
  advanceStage, createGameState, createScriptedRng, executeSpin, getSpinPreview,
  startStage, wrapIndex, type GameState,
} from '../../src/core/index.ts';
import { DEFAULT_GUEST_ORDER, DEFAULT_REGISTRIES } from '../../src/data/index.ts';

const R = DEFAULT_REGISTRIES;
const noOffset = () => createScriptedRng([0.5]); // offset 0 in [-1, 1]

function makeState(overrides: Partial<Parameters<typeof createGameState>[0]>): GameState {
  const state = createGameState(
    { guestOrder: DEFAULT_GUEST_ORDER, seed: 42, ...overrides }, R,
  );
  startStage(state, R);
  return state;
}

describe('wrapIndex', () => {
  it('handles negative CCW steps', () => {
    expect(wrapIndex(-1)).toBe(7);
    expect(wrapIndex(-9)).toBe(7);
    expect(wrapIndex(8)).toBe(0);
    expect(wrapIndex(15)).toBe(7);
  });
});

describe('spin preview shares the power->steps formula', () => {
  it('shows a 3-seat aim cone for offset [-1, +1]', () => {
    const state = makeState({});
    const preview = getSpinPreview(state, R, 5, 'CW');
    expect(preview.landingSeats).toEqual([4, 5, 6]);
    expect(preview.stepsRange).toEqual([4, 6]);
    const ccw = getSpinPreview(state, R, 2, 'CCW');
    expect(ccw.landingSeats).toEqual([7, 6, 5]);
  });

  it('Tam Van Chan Gio collapses the cone to one seat', () => {
    const state = makeState({ relics: ['tam_van_chan_gio'] });
    expect(getSpinPreview(state, R, 5, 'CW').landingSeats).toEqual([5]);
  });
});

describe('GDD worked example (section 2.3)', () => {
  it('scores exactly 7,560', () => {
    const state = makeState({
      drunk: [0, 52, 76, 75, 0, 0, 0, 0],
      snacks: [null, null, 'xien_nuong', 'xien_nuong', null, null, null, null],
      relics: ['do_khui_bia', 'dong_xu_ho'],
      bottleSeat: 0,
    });
    const result = executeSpin(state, R, noOffset(), 2, 'CW');
    expect(result.ok).toBe(true);
    expect(result.blackout).toBe(false);
    expect(result.spinBase).toBe(240);
    expect(result.addMult).toBe(2.5);
    expect(result.xMult).toBe(9);
    expect(result.spinScore).toBe(7560);
    expect(state.seats[1]!.drunk).toBe(58);
    expect(state.seats[2]!.drunk).toBe(96);
    expect(state.seats[3]!.drunk).toBe(85);
    const types = result.events.map((e) => e.type);
    expect(types).toContain('SEAT_PASS');
    expect(types).toContain('SWEET_SPOT_HIT');
    expect(types).toContain('BOTTLE_BOUNCE');
    expect(types).toContain('SCORE_BANKED');
  });
});

describe('CCW spin wraps around the table', () => {
  it('passes seat 7 and lands seat 6 from seat 0', () => {
    const state = makeState({ bottleSeat: 0 });
    const result = executeSpin(state, R, noOffset(), 2, 'CCW');
    const pass = result.events.find((e) => e.type === 'SEAT_PASS');
    const land = result.events.find((e) => e.type === 'SEAT_LAND');
    expect(pass).toMatchObject({ seat: 7 });
    expect(land).toMatchObject({ seat: 6 });
    expect(state.bottleSeat).toBe(6);
  });
});

describe('blackout', () => {
  it('loses the pending spin score and knocks the guest out for 2 turns', () => {
    const state = makeState({ drunk: [0, 0, 90, 0, 0, 0, 0, 0], bottleSeat: 0 });
    const result = executeSpin(state, R, noOffset(), 2, 'CW');
    expect(result.blackout).toBe(true);
    expect(result.spinScore).toBe(0);
    expect(state.score).toBe(0);
    expect(state.seats[2]!.outTurns).toBe(2);
    expect(result.events.some((e) => e.type === 'SCORE_LOST')).toBe(true);
  });

  it('Chia Khoa Xe rescues once per run and keeps the score', () => {
    const state = makeState({
      drunk: [0, 0, 90, 0, 0, 0, 0, 0], bottleSeat: 0, relics: ['chia_khoa_xe'],
    });
    const result = executeSpin(state, R, noOffset(), 2, 'CW');
    expect(result.blackout).toBe(false);
    expect(state.seats[2]!.drunk).toBe(99);
    expect(result.spinScore).toBeGreaterThan(0);
    expect(result.events.some((e) => e.type === 'BLACKOUT_SAVED')).toBe(true);
  });
});

describe('boss Ruou Gia', () => {
  it('moves the sweet spot down to 60-74 drunk', () => {
    const state = makeState({
      stage: 3, zoneBossId: 'ruou_gia', drunk: [0, 0, 45, 0, 0, 0, 0, 0], bottleSeat: 0,
    });
    expect(state.activeBossId).toBe('ruou_gia');
    const result = executeSpin(state, R, noOffset(), 2, 'CW');
    // Land seat 2: 45 + 20 = 65 of effective max 75 -> sweet spot.
    expect(state.seats[2]!.drunk).toBe(65);
    expect(result.events.some((e) => e.type === 'SWEET_SPOT_HIT')).toBe(true);
  });
});

describe('bounce safety cap', () => {
  it('stops reverse ping-pong at maxBounces = 12', () => {
    const state = makeState({
      guestOrder: Array(8).fill('co_ao_hoa'),
      drunk: Array(8).fill(0),
      bottleSeat: 0,
    });
    const result = executeSpin(state, R, noOffset(), 2, 'CW');
    const reverses = result.events.filter((e) => e.type === 'BOTTLE_REVERSE');
    expect(reverses.length).toBe(12);
    expect(result.blackout).toBe(false);
  });
});

describe('persistent drunkness', () => {
  it('relieves only 15% inside a zone and wakes the fallen at 65%', () => {
    const state = makeState({ drunk: [50, 100, 0, 0, 0, 0, 0, 0] });
    state.seats[1]!.outTurns = 2;
    state.score = state.targetScore;
    state.stageStatus = 'CLEARED';
    const result = advanceStage(state, R, createScriptedRng([0.5]));
    expect(result.ok).toBe(true);
    expect(state.stage).toBe(2);
    expect(state.seats[0]!.drunk).toBe(35);
    expect(state.seats[1]!.drunk).toBe(65);
    expect(state.seats[1]!.outTurns).toBe(0);
  });
});
