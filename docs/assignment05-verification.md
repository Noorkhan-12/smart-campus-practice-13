# Assignment #05 — Task #07 Verification Log

## Baseline (documented, pre-change)

| Command | Result |
|---|---|
| `npm test` | 88 passed, 0 failed |
| `npm run typecheck` | Exit 0, clean |
| `npm run lint` | Exit 0, clean |
| `npm run build` | Exit 0, clean |

## Changes Applied

### M1: Unreachable `shouldTimeout` branch (confirmed risk R2)

**Problem:** `createMockLLMAdapter`'s `shouldTimeout` path delayed `MOCK_TIMEOUT_MS + 100` (5100ms), but `generateExplanationSafe`'s outer timeout fires at 5000ms — the adapter's `return` statement was unreachable dead code.

**Fix:** Added a `timeoutMs` option to `createMockLLMAdapter` (defaults to `MOCK_TIMEOUT_MS + 100`, preserving existing behavior). This makes the branch reachable with a short delay for testing.

**Regression test:** F11 calls the adapter directly with `timeoutMs: 10`, verifying the `shouldTimeout` branch returns `{ explanation: '', source: 'fallback' }` in ~10ms. No flaky timing assertions.

**F07 unchanged:** Still tests the outer timeout in `generateExplanationSafe` winning the race (adapter delayMs: 6000, default timeoutMs: 5100, outer timeout: 5000).

### M2: Unused `@supabase/supabase-js` dependency (confirmed risk R1)

**Investigation:** Grep of `src/` and `vite.config.ts` found zero imports of `supabase` or `@supabase/supabase-js`. No scripts, config, or runtime behavior reference it.

**Fix:** Removed `@supabase/supabase-js` from `package.json` dependencies. Ran `npm install` to update `package-lock.json` consistently.

### Documentation: README test count

Updated README.md from "64 tests" to "89 tests" to reflect actual count.

## Changed Files

| File | Change |
|---|---|
| `src/lib/explainAvailability.ts` | Added `timeoutMs` option to `createMockLLMAdapter`; adapter uses `timeoutMs` instead of hardcoded `MOCK_TIMEOUT_MS + 100` |
| `src/lib/explainAvailability.test.ts` | F07 renamed to "outer timeout"; added F11 testing adapter's `shouldTimeout` branch directly |
| `package.json` | Removed `@supabase/supabase-js` from dependencies |
| `package-lock.json` | Updated by `npm install` to reflect removed dependency |
| `README.md` | Updated test count from 64 to 89 |

## Post-change Verification (executed)

| Command | Exit | Result |
|---|---|---|
| `npm test` | 0 | **89 passed, 0 failed** (3 files, 5.79s) |
| `npm run typecheck` | 0 | Clean |
| `npm run lint` | 0 | Clean |
| `npm run build` | 0 | 1,572 modules; JS 165.02 kB (was 164.99 kB) |

## Before/After Diff Summary

- `explainAvailability.ts`: +1 option param, 1 line changed (hardcoded delay → `timeoutMs` variable)
- `explainAvailability.test.ts`: F07 title updated, +5 lines (F11 test)
- `package.json`: -1 line (`@supabase/supabase-js` entry)
- `package-lock.json`: updated by npm (supabase entries removed)
- `README.md`: 1 word changed (64 → 89)

## Residual Risks

1. **F07 still takes 5 seconds** — tests the real outer timeout (5000ms). Could be sped up by making `MOCK_TIMEOUT_MS` injectable, but that would change public API surface beyond minimal mitigation.
2. **`package-lock.json` audit warning** — `npm install` reported audit issues (pre-existing, not caused by this change). Not addressed per scope.
3. **No git/CI** — still no version control or automated pipeline; review gate remains manual.
