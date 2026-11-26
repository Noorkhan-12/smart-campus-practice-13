# Agentic Code Review — Practice #11 Task #06

## Scope

Read-only review of the "Explain Availability" feature added in Tasks #03–#05.
Files reviewed: `src/lib/explainAvailability.ts`, `src/lib/explainAvailability.test.ts`,
`src/App.tsx`, `src/lib/availability.ts` (unchanged), `AGENTS.md`, `README.md`.

## Findings

### Finding 1 — Multi-sentence reason produces >2-sentence explanation (AC2 violation)

**Severity:** High
**Classification:** Confirmed
**Evidence:** `src/lib/explainAvailability.ts` lines 105–106, 139–140

The `overlaps_booking` reason from `checkAvailability` (in `availability.ts` line 75) is:
`"Overlaps existing booking "Faculty Meeting" (12:00–13:00). Touching endpoints are allowed."`

This contains two sentences separated by a period. When `buildFallback` or the mock
adapter embeds this reason into the explanation template, the result is:

> "Room A-101 is not available from 11:00 to 12:00. Overlaps existing booking "Faculty Meeting" (12:00–13:00). Touching endpoints are allowed."

That is 3 sentences. `validateExplanation` (line 84) splits on `[.!?]+` and rejects
anything with more than 2 sentences. The mock adapter detects this and returns a
fallback — but the fallback uses the same template, producing the same 3-sentence
text. `generateExplanationSafe` re-validates and falls back again, but ultimately
returns the same invalid text without re-checking. The final output violates the
2-sentence constraint from AC2.

The existing test F02 does not catch this because it uses a shortened single-sentence
reason (`'Overlaps existing booking "Faculty Meeting" (12:00–13:00).'`) instead of
the real two-sentence reason.

**Verification:** Call `buildFallback` with an input whose `reasons[0]` contains a
period mid-string. Count the sentences in the output. Observe >2.

### Finding 2 — Uncleared timeout timer causes unhandled promise rejection

**Severity:** Medium
**Classification:** Confirmed
**Evidence:** `src/lib/explainAvailability.ts` lines 157–162

`generateExplanationSafe` uses `Promise.race` with a `setTimeout`-based rejection
promise. When the adapter resolves before the timeout, the timeout timer continues
running. After 5 seconds it fires, rejecting a promise that nobody is listening to
anymore — producing an unhandled promise rejection. In Node.js and browsers this can
log a warning or, in strict environments, trigger an error handler.

**Verification:** Call `generateExplanationSafe` with a fast adapter (delayMs: 1).
Wait 6 seconds. Observe an unhandled rejection warning in the console or test output.

### Finding 3 — `shouldTimeout` mock path is effectively dead code

**Severity:** Low
**Classification:** Plausible/Unverified
**Evidence:** `src/lib/explainAvailability.ts` lines 124–127

When `shouldTimeout` is true, the adapter awaits `MOCK_TIMEOUT_MS + 100` (5100ms)
before returning. But `generateExplanationSafe`'s own timeout fires at 5000ms,
so the adapter's return statement on line 126 is never reached. The test F07
passes because the outer timeout wins the race, not because the adapter's
timeout path executes. This is not a bug — the feature works correctly — but the
adapter's timeout simulation code is misleading dead code.

**Verification:** Add a `console.log` before line 126. Run test F07. Observe the
log never appears.

## Manual Code Inspection Cross-Check

Manual inspection of `availability.ts` confirms the deterministic checker is
unchanged — no modifications to booking rules, overlap logic, or the reason
strings. The `App.tsx` changes are additive only: new state variables, a new
handler, and a visually distinct panel. The existing result panel, room selection,
filters, and time inputs are untouched. No new dependencies were added.

## Selected Fixes (Task #07)

Two confirmed findings selected for repair:

1. **Finding 1** — Truncate the reason to its first sentence before embedding it
   in the explanation template (both in `buildFallback` and the mock adapter).
   Also fixed `validateExplanation` to recognize "not available" as a valid
   negative expression (it was rejecting correct unavailable explanations
   because they contain the word "available").
2. **Finding 2** — Clear the timeout timer when the adapter resolves first,
   preventing the unhandled rejection.

## Repair Results

| Fix | Files changed | Description |
|---|---|---|
| Finding 1 | `explainAvailability.ts` | Added `firstSentence()` helper; used in both `buildFallback` and mock adapter. Fixed `validateExplanation` unavailable-status regex to permit "not available". |
| Finding 2 | `explainAvailability.ts` | Added `clearTimeout(timeoutId)` in both success and catch paths of `generateExplanationSafe`. |
| Regression test | `explainAvailability.test.ts` | Added test F10: multi-sentence reason is truncated and passes validation. |

## Post-repair verification

| Command | Exit | Result |
|---|---|---|
| `npm test` | 0 | 88 passed, 0 failed (3 test files) |
| `npm run typecheck` | 0 | Clean |
| `npm run lint` | 0 | Clean |
| `npm run build` | 0 | 1,572 modules, 3 output files |

## Unresolved issues

- **Finding 3** (low severity, plausible/unverified): The `shouldTimeout` path in
  the mock adapter is effectively dead code because the outer timeout in
  `generateExplanationSafe` fires first. Not repaired — it does not affect
  correctness and removing it would reduce the adapter's self-contained testability.
- **Manual UI verification pending:** The explanation panel has not been visually
  confirmed in a browser.
