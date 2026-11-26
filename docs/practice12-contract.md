# Practice 12 — Availability Contract

Shared contract for testing two implementations of the Smart Campus room
availability checker against identical inputs and expected outcomes.

## User Story

As a campus student, I want to check whether a room is free for a time slot so
that I can plan my study sessions without double-booking.

## Acceptance Criteria

| AC | Rule | Semantic basis |
|----|------|----------------|
| AC1 | Requested start must be strictly after the reference clock ("now"). | `start > currentTime` |
| AC2 | Duration must be > 0 and ≤ 120 minutes: `0 < end - start ≤ 120`. | `start < end` and `end - start ≤ 120` |
| AC3 | The requested interval must not overlap any existing booking for the same room. Touching endpoints are allowed. | strict `<` overlap; adjacent = no overlap |
| AC4 | A blocked room is always unavailable, regardless of other conditions. | `room.blocked` short-circuits to unavailable |
| AC5 | The check returns a clear available/unavailable decision without modifying the bookings array or room fixtures. | pure function, no mutation |
| AC6 | Invalid or rejected requests produce an understandable feedback message and a machine-readable reason code. | `reasonKey` + human-readable `message` |

## Inputs

| Parameter | Type | Description |
|-----------|------|-------------|
| `roomId` | string | Identifier of the room to check |
| `start` | integer (minutes since midnight) | Requested start time |
| `end` | integer (minutes since midnight) | Requested end time |
| `currentTime` | integer (minutes since midnight) | Reference clock ("now") |
| `bookings` | array of `{id, roomId, start, end, title}` | Existing bookings (read-only) |

## Outputs

| Field | Type | Description |
|-------|------|-------------|
| `available` | boolean | `true` if the room can be booked; `false` otherwise |
| `reasonCode` | string \| null | Machine-readable code; `null` when `available` is `true` |
| `message` | string | Human-readable explanation; "Available" when `available` is `true` |

### Reason codes

| Code | Triggered when |
|------|----------------|
| `invalid_range` | `start < 0`, `start >= end`, or `end > 1440` |
| `start_not_after_current` | `start <= currentTime` |
| `too_long` | `end - start > 120` |
| `room_blocked` | `room.blocked === true` |
| `overlaps_booking` | Requested interval overlaps an existing booking for the same room |

When multiple violations occur, each produces its own reason code and message
(AC6). The test cases below are constructed to isolate a single reason code
per case for deterministic comparison.

## Reference fixtures

**Reference clock:** 480 minutes (08:00)

**Rooms**

| ID | Name | Blocked | Capacity |
|----|------|---------|----------|
| r1 | A-101 | no | 40 |
| r2 | B-204 | no | 25 |
| r3 | C-310 | **yes** | 60 |
| r4 | D-105 | no | 15 |
| r5 | E-220 | no | 30 |

**Bookings**

| ID | Room | Start | End | Title |
|----|------|-------|-----|-------|
| b1 | r1 | 540 (09:00) | 600 (10:00) | CS 101 Lecture |
| b2 | r1 | 720 (12:00) | 780 (13:00) | Faculty Meeting |
| b3 | r2 | 600 (10:00) | 660 (11:00) | Physics Lab |
| b4 | r4 | 840 (14:00) | 900 (15:00) | Painting Workshop |
| b5 | r5 | 480 (08:00) | 540 (09:00) | Morning Seminar |

## Test cases T1–T8

All cases use reference clock = 480 (08:00) and the baseline bookings above.

| ID | Purpose | Room | Start | End | Expected `available` | Expected `reasonCode` | Expected `message` (substring) | Observed (impl A) | Observed (impl B) |
|----|---------|------|-------|-----|---------------------|----------------------|-------------------------------|-------------------|-------------------|
| T1 | Free slot | r1 | 660 (11:00) | 720 (12:00) | `true` | `null` | "Available" | | |
| T2 | Overlap existing booking | r1 | 570 (09:30) | 630 (10:30) | `false` | `overlaps_booking` | "Overlaps existing booking" | | |
| T3 | Blocked room | r3 | 660 (11:00) | 720 (12:00) | `false` | `room_blocked` | "blocked" | | |
| T4 | Duration zero (start == end) | r1 | 660 (11:00) | 660 (11:00) | `false` | `invalid_range` | "0 ≤ start < end" | | |
| T5 | Duration 121 min (exceeds cap) | r2 | 660 (11:00) | 781 (13:01) | `false` | `too_long` | "120 minutes" | | |
| T6 | Start not after current time | r5 | 420 (07:00) | 480 (08:00) | `false` | `start_not_after_current` | "after the current time" | | |
| T7 | Adjacent interval (touching endpoints allowed) | r1 | 600 (10:00) | 660 (11:00) | `true` | `null` | "Available" | | |
| T8 | Bookings array unchanged after check | r1 | 660 (11:00) | 720 (12:00) | — (data-preservation) | — | Deep-equal to baseline bookings | | |

### T8 detail

Run any availability check (e.g. T1), then assert that the `bookings` array is
deep-equal to the baseline fixtures defined above. `available` and `reasonCode`
are not evaluated for T8; the expected outcome is `unchanged === true`.

## Test commands

| Command | Purpose |
|---------|---------|
| `npm test` | Vitest unit suite |
| `npm run typecheck` | TypeScript strict check |
| `npm run lint` | ESLint |
| `npm run build` | Vite production build |

## Baseline status (frozen 2026-11-26)

89 tests passed; typecheck, lint, build all exit 0.
