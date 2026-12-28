# AGENTS.md — Mâm Xoay Chốt Hạ (Last Round)

Roguelike deckbuilder bàn nhậu quay chai: 8 ghế vòng tròn, sắp chỗ/mồi → canh lực
quay → chuỗi bounce/reverse đẩy độ say sát 96% mà không gục. Balatro-inspired,
TypeScript + Vite + Canvas 2D (HUD HTML/SVG mỏng). Player copy: tiếng Việt ngắn gọn;
code/commits: English.

## Read first
1. `.agents/context/state.md` — living handoff, current milestone.
2. `.agents/context/architecture.md` — layers, event log, hook pipeline.
3. `.agents/context/game-rules.md` — mechanics cheat sheet.
4. `src/core/AGENTS.md` before touching core/data.

## Hard rules
- `src/core/` + `src/data/` are pure: no DOM/Canvas/React, no `Math.random()`
  (seeded `Rng` only). Must pass `npm run typecheck:core`.
- Preview and real spin share ONE power->steps formula (`powerToSteps`).
- `executeSpin` returns an ordered Event Log; UI only replays it.
- Content is data-driven registries in `src/data/`; no guest/relic-id
  if-chains in core (use hooks + declarative flags).
- Circular table math only via `wrapIndex(i, n = 8)`.
- Work milestone by milestone; stop and report after each.
- Never commit/push without Pengin's explicit say-so for that commit.

## Verify
```bash
npm run typecheck && npm test && npm run build
```
