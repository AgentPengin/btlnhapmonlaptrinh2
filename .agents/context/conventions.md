# Conventions
- Strict TS, noUncheckedIndexedAccess, verbatimModuleSyntax, `.ts` import extensions.
- Files < ~300 lines, one responsibility. Player copy concise Vietnamese; code English.
- Every mechanic change needs a test; GDD 7,560 example must stay exact.
- Verify: `npm run typecheck && npm test && npm run build`.
