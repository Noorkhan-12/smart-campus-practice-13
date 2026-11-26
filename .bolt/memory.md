# Project memory

## Product intent & audience

- Room/resource booking system with real-time availability checking.
- Users request bookings against time slots; system validates against rules and existing bookings.

## Brand personality & voice

- Utility-focused, precise, professional — scheduling tool context.

## Visual design & UX direction

- UI exists and is stable; no current design work in flight.
- React + Tailwind component patterns; Lucide icons for logos/UI.

## Decisions, constraints & rationale

- **Stack:** Vite + React + TypeScript + Tailwind + Vitest; `@/` alias → `src/`.
- **Quality gates:** typecheck, lint, build must all exit 0; tests across multiple files.
- **Booking rules (authoritative, do not change without explicit approval):**
  - Overlapping booking → `overlaps_booking` (not available).
  - Blocked room → `room_blocked` (not available).
  - Duration ≤ 0 or invalid range → `invalid_range`.
  - Max duration 120 min → `too_long` for >120.
  - Start must be after current time → else `start_not_after_current`.
  - Adjacent (back-to-back) intervals are allowed (`available: true`, `reasonCode: null`).
- **`checkAvailability` API:** returns `{ available: boolean, reasonCode: string | null }`.
- **Test fixtures:** `sampleData` bookings; `currentTime` is configurable per test (contract uses 480).
- **Contract source of truth:** `docs/practice12-contract.md` defines T1–T8 expected cases.
- **Scope discipline:** never modify booking rules, UI, dependencies, or unrelated files unless explicitly requested; stop and explain before changing rules.

## Open questions & assumptions

- Contract is considered aligned with implementation as of last verification (97 tests pass).
- No unresolved defects.
- Assumed T1–T8 contract tests live in `src/lib/availability.contract.test.ts`; existing availability tests use separate fixtures/currentTime values.