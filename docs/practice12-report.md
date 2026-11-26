# Practice 12 — Smart Campus Availability Checker Report

**Date:** 2026-11-26
**Contract source of truth:** `docs/practice12-contract.md`
**Implementations compared:** App A (Bolt/Vite/React/TypeScript) vs App B (Appsmith)

---

## 1. Shared Contract

### User Story

As a campus student, I want to check whether a room is free for a time slot so
that I can plan my study sessions without double-booking.

### Acceptance Criteria

| AC | Rule |
|----|------|
| AC1 | Start must be strictly after the reference clock (480 min / 08:00) |
| AC2 | Duration must be > 0 and ≤ 120 minutes (`0 < end - start ≤ 120`) |
| AC3 | No overlap with existing bookings; touching endpoints allowed |
| AC4 | Blocked room is always unavailable |
| AC5 | Check returns a clear decision without modifying bookings |
| AC6 | Invalid/rejected requests produce a reason code and human-readable message |

### Inputs

| Parameter | Type | Description |
|-----------|------|-------------|
| roomId | string | Room identifier |
| start | integer (min since midnight) | Requested start |
| end | integer (min since midnight) | Requested end (= start + duration) |
| currentTime | integer | Fixed reference clock: 480 (08:00) |
| bookings | array | Read-only baseline bookings |

### Outputs

| Field | Type | Description |
|-------|------|-------------|
| available | boolean | true if bookable |
| reasonCode | string \| null | Machine-readable code; null when available |
| message | string | Human-readable explanation |

### Reason codes

`invalid_range`, `start_not_after_current`, `too_long`, `room_blocked`, `overlaps_booking`

### Reference fixtures

**Rooms:** r1 A-101 (active, cap 40), r2 B-204 (active, cap 25), r3 C-310 (blocked, cap 60), r4 D-105 (active, cap 15), r5 E-220 (active, cap 30)

**Bookings:** b1 r1 540–600 CS 101 Lecture, b2 r1 720–780 Faculty Meeting, b3 r2 600–660 Physics Lab, b4 r4 840–900 Painting Workshop, b5 r5 480–540 Morning Seminar

---

## 2. T1–T8 Expected vs Observed

| ID | Purpose | Room | Start | End | Expected available | Expected reasonCode | App A observed (Bolt) | App B observed (Appsmith) |
|----|---------|------|-------|-----|--------------------|---------------------|-----------------------|---------------------------|
| T1 | Free slot | r1 | 660 | 720 | true | null | true, null — PASS | Not verified |
| T2 | Overlap | r1 | 570 | 630 | false | overlaps_booking | false, overlaps_booking — PASS | Not verified |
| T3 | Blocked room | r3 | 660 | 720 | false | room_blocked | false, room_blocked — PASS | Not verified |
| T4 | Duration zero | r1 | 660 | 660 | false | invalid_range | false, invalid_range — PASS | Not verified |
| T5 | Duration 121 min | r2 | 660 | 781 | false | too_long | false, too_long — PASS | Not verified |
| T6 | Past start | r5 | 420 | 480 | false | start_not_after_current | false, start_not_after_current — PASS | Not verified |
| T7 | Adjacent interval | r1 | 600 | 660 | true | null | true, null — PASS | Not verified |
| T8 | Bookings unchanged | r1 | 660 | 720 | unchanged | — | unchanged — PASS | Not verified |

**App A (Bolt) verification method:** Automated test suite — `src/lib/availability.contract.test.ts` (8 tests) run via `npm test`. Full suite: 97 tests passed, 0 failed. Typecheck, lint, build all exit 0.

**App B (Appsmith) verification method:** Manual widget testing per the build guide. No evidence provided — mark as Not verified.

---

## 3. Comparison Matrix

| Dimension | App A — Bolt (Vite/React/TS) | App B — Appsmith |
|-----------|------------------------------|-------------------|
| **Setup time** | Not measured | Not measured |
| **Implementation time** | Not measured | Not measured |
| **Debugging time** | Not measured | Not measured |
| **Testing time** | Not measured | Not measured |
| **Customization** | Full code control; Tailwind, Lucide icons, custom components, any npm package | Widget-based; JS Objects for logic; limited to platform's widget catalog and property bindings |
| **Versioning / Export** | Plain source files; git-friendly; full project export | Platform-managed; export via Appsmith dashboard; version history is platform feature, not git |
| **Portability** | Standard Vite project; deploy to any static host | Tied to Appsmith platform; requires Appsmith instance (cloud or self-hosted) to run |
| **Security** | Client-side only; no server, no secrets, no DB in this scope; XSS mitigations via React escaping + input validation | Platform-managed; JS Objects run in sandboxed editor; no direct server or DB access in this scope; depends on Appsmith's isolation model |
| **Ongoing cost** | Free (static hosting); no platform fees | Free tier available; self-hosting has infrastructure cost; cloud tier may have limits |

---

## 4. Platform Recommendation

**For this specific use case** (a pure client-side availability checker with no database, no login, and no API), both platforms can implement the contract. The tradeoff:

- **Bolt/Vite** is better suited when you need full code control, portable source, git versioning, or plan to extend with a real backend later. The contract is verified with 97 passing automated tests.
- **Appsmith** is better suited for rapid internal tools where non-developers may maintain the app and a visual builder is preferred, but automated test coverage is limited to manual validation.

**Recommendation:** For a production booking system that will grow (database, auth, persistence), Bolt offers stronger testing, portability, and extensibility. For a one-off internal scheduling widget, Appsmith's visual builder reduces setup friction.

---

## 5. Security Checklist

| Item | App A — Bolt | App B — Appsmith |
|------|--------------|-------------------|
| **Input validation / XSS** | React escapes output by default; numeric inputs validated in `checkAvailability` (NaN, range, type checks). No `dangerouslySetInnerHTML` used. | JS Object validates inputs programmatically. Widget text binding escapes by default. No raw HTML injection observed. Not verified beyond static review. |
| **Permissions** | No auth, no server, no DB — no permission surface in this scope. | No auth, no DB connector configured — no permission surface in this scope. |
| **Sharing** | Static build; share via hosting URL. No authenticated access. | Appsmith app sharing controlled by platform workspace roles. Not verified. |
| **Secrets** | No secrets, API keys, or environment variables used in the checker logic. | No secrets or connectors configured. Not verified. |
| **Connectors** | None — pure client-side, no external API calls. | None configured. Not verified. |
| **Updates** | `npm` dependency updates controlled by developer; lockfile pins versions. | Platform updates managed by Appsmith; developer has no direct control over framework version. |
| **Safe runtime checks** | `checkAvailability` handles null room, NaN, invalid ranges gracefully — returns unavailable with reason. All paths return a result object. | JS Object `checkAvailability` checks room existence and type. Edge cases (NaN, null) not verified in Appsmith. |

---

## 6. AI-Use Reflection

| Aspect | Detail |
|--------|--------|
| **What AI did** | Authored the shared contract (`docs/practice12-contract.md`); wrote and ran the contract test file (`availability.contract.test.ts`); verified the Bolt implementation against T1–T8; produced the Appsmith build guide with exact widget names, bindings, and JS Object. |
| **What AI did not do** | Did not build or test the Appsmith app (no platform access). Did not run manual UI tests. Did not measure any time metrics. |
| **Human responsibilities** | Assemble and test the Appsmith app following the guide; capture screenshots for T1–T8; record actual observed outcomes and timing; fill in the "App B observed" and time columns. |
| **Risk of invention** | All App A results are from actual test runs (97/97 pass). All App B fields are marked "Not verified" — no results were fabricated. Time columns are "Not measured" — no times were estimated. |
| **Contract fidelity** | The contract preserves existing rule semantics from the frozen baseline. No booking rules were changed. The Appsmith JS Object mirrors the same logic as the TypeScript implementation. |

---

## 7. Outstanding Evidence Needed

| Evidence | Status |
|----------|--------|
| App B T1–T8 observed outcomes | Not verified |
| App B screenshots | Not provided |
| Setup / implementation / debugging / testing time (both apps) | Not measured |
| Appsmith security review (permissions, sharing, connectors) | Not verified |
| Appsmith platform capabilities beyond static review | Not verified |

---

*This report marks all unprovided evidence explicitly. No results, times, screenshots, or platform capabilities were invented.*
