# State — Mâm Xoay Chốt Hạ
Updated: 2026-12-28 (Milestone 4 complete, MVP done, awaiting Pengin playtest)

## Stack
TypeScript + Vite + Canvas 2D + thin HTML/SVG HUD (chosen over Godot).
Repo: github.com/AgentPengin/btlnhapmonlaptrinh2 (was empty; nothing committed yet).

## Milestone 1 — DONE (pure core + tests)
- `src/core/`: rng (mulberry32 + scripted), types (wrapIndex), events,
  defs (SpinCtx/hooks), state, spin (preview+execute, event log),
  setup (swap seats/snacks, reorder relics, consumables), stage
  (start, persistent drunkness, boss benching).
- `src/data/`: 10 guests, 6 snacks, 10 relics, 4 consumables, 5 bosses, 9 stages.
- Verified: typecheck (core+full), 13/13 tests incl. GDD example = 7,560,
  CW/CCW wrap, blackout pending loss, Chia Khoa Xe rescue, Ruou Gia sweet
  spot 60-74, maxBounces=12 cap, persistent drunkness. Build passes.

## Design decisions (flagged for Pengin)
- PASS drunkness clamps at effectiveMax-1 (pass alone never blacks out).
- Credits gained mid-spin are kept even if a later blackout loses pending score.
- Dai Ca rescue: opposite guest +20 drunk (clamped), once per spin.
- Persistent relief = 15% of effectiveMax (zone change 40%); wake at 65%.
- Quat Tran Hong flips chosen direction on alternating spins; preview shows it.

## Milestone 2 — DONE (playable round table)
- `src/ui/`: geometry, characters (vector guests), render (steel table, aim
  cone, drunk arcs, bottle, popups), replay (event log playback, hitstop,
  shake), app (HUD 4 corners, drag-swap guests/snacks, SPIN gauge drag-release,
  direction toggle, tooltips, stage overlay), style.css (diegetic, no web-app).
- Stage clear advances directly (shop arrives in M3). Keyboard: Space spin,
  arrows power, R direction. Verified typecheck, 15/15 tests, build.
- NOT visually verified by screenshot (headless Chrome blocked); Pengin playtests.

## Milestone 3 — DONE (shop + full loop)
- `src/core/shop.ts`: generate (2 relics/2 snacks/1 guest/1 consumable),
  buy (tray/consumable caps), reroll $3 escalating, sellback 50%, placeOnSeat.
- UI: Quay Tap Hoa overlay between stages, snack/guest placing by tapping a
  seat, consumable tray (tap item then guest; reroll-boss in shop), boss
  telegraph toast at zone start + boss stage, win/lose overlays with stats.
- Guests start pre-drunk [45,60,70,65,40,55,35,45] so sweet-spot chains can
  fire in stage 1 (bot sim: sober start walls at stage 2, pre-drunk reaches
  stage 3 boss, best spin 2,552). Deep balance is M4.
- Verified: typecheck, 20/20 tests incl. shop + full-run bot, build.

## Milestone 4 — DONE (SFX + balance + summary)
- `src/audio/sfx.ts` procedural Web Audio: steel squeak, pass ticks rising in
  pitch, glass clack, sweet-spot keng arpeggio, bounce/reverse sweeps,
  blackout thud+broken cup, banked coin run, shop cha-ching, clear/fail
  jingles. Mute button; unlocks on first gesture.
- Particles: foam on land, gold sparks on sweet spot, confetti on clear.
- Balance sim `npm run balance` (300 runs/bot): GDD targets outran scoring
  ~8x late; retuned targets 800..20000, baseMult +0.5/stage, stronger
  non-example relics, clear reward $8. Tactical bot: avg stage 4.9, reach
  s6 38%, win 1% (bot never rearranges seats; humans should do far better).
  Spam bot avg stage 3.1 — no dominant strategy. Fixed infinite drift loop
  (Mo Tron capped 3 steps/spin) found by the sim.
- Run summary overlay: grade title, 6 stats, relics, seed.
- Verified: typecheck, 20/20 tests, build, balance sim.

## Next
- MVP complete (M1-M4). Awaiting Pengin playtest verdict.
- Do NOT commit/push until Pengin says so.
