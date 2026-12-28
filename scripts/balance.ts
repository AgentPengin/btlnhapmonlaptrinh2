import {
  advanceStage, buyOffer, createGameState, createSeededRng, executeSpin,
  generateShop, getSpinPreview, placeOnSeat, startStage,
  type Direction, type GameState, type Rng,
} from '../src/core/index.ts';
import { DEFAULT_GUEST_ORDER, DEFAULT_REGISTRIES } from '../src/data/index.ts';

const R = DEFAULT_REGISTRIES;
type BotKind = 'tactical' | 'spam' | 'casual';

function freshRun(seed: number): GameState {
  const state = createGameState({
    seed, guestOrder: DEFAULT_GUEST_ORDER, credits: 4,
    snacks: ['lac_rang', null, 'xien_nuong', null, null, 'chanh_muoi', null, null],
    relics: ['do_khui_bia'],
    drunk: [45, 60, 70, 65, 40, 55, 35, 45],
  }, R);
  startStage(state, R);
  return state;
}

function tacticalAim(state: GameState): { power: number; direction: Direction } {
  let best: { power: number; direction: Direction; score: number } =
    { power: 5, direction: 'CW', score: -Infinity };
  for (const direction of ['CW', 'CCW'] as const) {
    for (let power = 1; power <= 12; power += 1) {
      const preview = getSpinPreview(state, R, power, direction);
      let score = 0;
      for (const seatIdx of preview.landingSeats) {
        const seat = state.seats[seatIdx];
        if (!seat?.guestId || seat.outTurns > 0) { score -= 40; continue; }
        const guest = R.guests[seat.guestId];
        const after = (seat.drunk + 20) / guest.maxDrunk;
        score += after >= 1 ? -260 : 110 - Math.abs(0.93 - after) * 170;
        if (seat.snackId) score += 18;
        // Chain potential: bounce/reverse guests in sweet range.
        if (after >= 0.85 && ['anh_ao_hong', 'co_ao_hoa'].includes(seat.guestId)) score += 45;
      }
      // Pass value: sweeping past many awake guests.
      score += power * 2.2;
      if (score > best.score) best = { power, direction, score };
    }
  }
  return best;
}

function shopPhase(state: GameState, rng: Rng, bot: BotKind): void {
  state.runPhase = 'SHOP';
  const shop = generateShop(state, R, rng);
  const order = shop.offers.map((_, i) => i);
  if (bot === 'tactical') {
    order.sort((a, b) => {
      const rank = (k: string) => (k === 'RELIC' ? 0 : k === 'SNACK' ? 1 : k === 'CONSUMABLE' ? 2 : 3);
      return rank(shop.offers[a]!.kind) - rank(shop.offers[b]!.kind);
    });
  }
  for (const i of order) {
    const offer = shop.offers[i]!;
    if (bot === 'spam' && offer.kind === 'GUEST') continue;
    const result = buyOffer(state, shop, i);
    if (result.ok && result.needsSeat) {
      // Tactical: snack in front of a chain guest; guest replaces weakest seat.
      let seatIdx = Math.floor(rng.next() * 8);
      if (bot === 'tactical' && result.needsSeat === 'SNACK') {
        const chain = state.seats.findIndex((s) => s.guestId === 'anh_kinh_den' || s.guestId === 'anh_ao_hong');
        if (chain >= 0) seatIdx = chain;
      }
      if (offer.kind === 'SNACK' || offer.kind === 'GUEST') {
        placeOnSeat(state, offer.kind, offer.id, seatIdx);
      }
    }
  }
}

export const stageScores: Record<number, number[]> = {};
function playRun(seed: number, bot: BotKind): { stage: number; won: boolean; best: number; blackouts: number } {
  const rng = createSeededRng(seed);
  const state = freshRun(seed);
  let guard = 0;
  while (state.runPhase !== 'RUN_WON' && state.runPhase !== 'RUN_LOST' && guard < 80) {
    guard += 1;
    while (state.stageStatus === 'PLAYING') {
      const aim = bot === 'tactical' ? tacticalAim(state)
        : bot === 'spam' ? { power: 5, direction: 'CW' as Direction }
        : { power: 1 + Math.floor(rng.next() * 12), direction: (rng.next() < 0.5 ? 'CW' : 'CCW') as Direction };
      executeSpin(state, R, rng, aim.power, aim.direction);
    }
    if (bot === 'tactical') (stageScores[state.stage] ??= []).push(state.score);
    if (state.stageStatus === 'CLEARED') {
      if (state.stage >= 9) { advanceStage(state, R, rng); break; }
      shopPhase(state, rng, bot);
      advanceStage(state, R, rng);
    }
  }
  return {
    stage: state.stage, won: state.runPhase === 'RUN_WON',
    best: state.stats.bestSpinScore, blackouts: state.stats.totalBlackouts,
  };
}

const RUNS = 300;
process.on('exit', () => {
  for (const [stage, scores] of Object.entries(stageScores)) {
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const sorted = [...scores].sort((a, b) => a - b);
    console.log(`stage ${stage}: n=${scores.length} avg score ${avg} median ${sorted[Math.floor(sorted.length/2)]} p90 ${sorted[Math.floor(sorted.length*0.9)]}`);
  }
});
for (const bot of ['tactical', 'spam', 'casual'] as BotKind[]) {
  const results = Array.from({ length: RUNS }, (_, i) => playRun(1000 + i * 7919, bot));
  const wins = results.filter((r) => r.won).length;
  const avgStage = results.reduce((a, r) => a + r.stage, 0) / RUNS;
  const reach = (s: number) => Math.round(results.filter((r) => r.stage >= s).length / RUNS * 100);
  const avgBest = Math.round(results.reduce((a, r) => a + r.best, 0) / RUNS);
  const avgBlackouts = (results.reduce((a, r) => a + r.blackouts, 0) / RUNS).toFixed(1);
  console.log(
    `${bot.padEnd(9)} win ${wins}/${RUNS} (${Math.round(wins / RUNS * 100)}%) · avg stage ${avgStage.toFixed(1)} · ` +
    `reach s3 ${reach(3)}% s6 ${reach(6)}% s9 ${reach(9)}% · avg best spin ${avgBest} · blackouts/run ${avgBlackouts}`,
  );
}
