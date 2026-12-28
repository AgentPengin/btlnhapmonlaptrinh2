# src/core/AGENTS.md
- Zero platform APIs (window/document/Canvas/localStorage), zero `Math.random()`.
- Randomness only from injected `Rng` (`rng.ts` mulberry32 / scripted).
- One `EventCollector` per action; event `seq` strictly monotonic.
- No `if (guestId === ...)` / relic-id switches: effects live in `src/data/`
  hooks or declarative flags. Relics dispatch left-to-right.
- Bounce/reverse safety cap `MAX_BOUNCES = 12` must hold.
- Relative imports carry `.ts` extensions.
- After edits: `npm run typecheck:core && npm test`.
