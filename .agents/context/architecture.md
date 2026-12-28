# Architecture
- `src/core/` pure logic: `executeSpin(state, registries, rng, power, direction)`
  mutates state, returns ordered `GameEvent[]`. `getSpinPreview` shares
  `powerToSteps` so the aim cone never lies.
- `src/data/` registries: guests/snacks/relics carry hook functions receiving
  `SpinCtx` (addBase/addMult/mulMult/addCredits/changeDrunk/queueBounce/
  queueReverse/addDriftSteps). Core dispatches guest -> snack -> relics
  (left-to-right) per hook: ON_PASS, ON_LAND, ON_SWEET_SPOT, ON_DRUNK_CHANGE,
  ON_BOUNCE (reverse), ON_BLACKOUT, ON_SPIN_END.
- Score: `round(spinBase * (baseMult + addMult) * xMult)`; blackout zeroes
  pending spin score only.
- `src/ui/` (M2) replays events on Canvas; `src/audio/` (M4) procedural SFX.
