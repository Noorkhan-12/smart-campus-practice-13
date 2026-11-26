# Smart Campus Room Availability Checker

A single-page web application that lets campus users check whether a specific room is available for a desired time slot. All data is fictional and stored in-memory — no backend, database, login, or real bookings are involved.

## Acceptance criteria

| AC | Description |
|----|-------------|
| AC1 | **Time validity** — 0 ≤ start < end ≤ 1440; start must be strictly after the current time. |
| AC2 | **Duration cap** — booking length must not exceed 120 minutes. |
| AC3 | **Blocked rooms** — a blocked room is always unavailable. |
| AC4 | **Overlap detection** — overlapping existing bookings are rejected; touching endpoints are allowed. |
| AC5 | **Data preservation** — existing booking and room data is never mutated. |
| AC6 | **Multiple reasons** — independent violations each produce a distinct reason and reasonKey. |

## Verification commands

| Command | Purpose |
|---------|---------|
| `npm test` | Run the Vitest unit test suite (89 tests). |
| `npm run typecheck` | TypeScript strict-mode check with no emit. |
| `npm run lint` | ESLint over all source files. |
| `npm run build` | Vite production build. |

All four commands must pass before any change is considered complete.

## Project structure

```
src/
├── App.tsx                  # UI: room selection, filters, time inputs, result display
├── main.tsx                 # React entry point
├── index.css                # Tailwind CSS imports
├── lib/
│   ├── types.ts             # Room, Booking, ReasonKey, AvailabilityResult types
│   ├── sampleData.ts        # Fictional room catalog (5 rooms) and bookings (5 bookings)
│   ├── filterRooms.ts       # Pure function: filter rooms by capacity + equipment
│   ├── availability.ts      # Pure function: checkAvailability (AC1–AC6 enforcement)
│   ├── availability.test.ts # 41 unit tests for availability logic
│   └── filterRooms.test.ts  # 23 unit + integration tests for filtering
```

## Architecture

The app follows a pure-function pipeline:

1. **`sampleData.ts`** defines the fictional room catalog and booking list as static arrays.
2. **`filterRooms.ts`** provides `filterRooms()` (capacity + equipment filtering) and `collectEquipment()` (unique sorted equipment list).
3. **`availability.ts`** provides `checkAvailability()` — the core function that enforces AC1–AC6 and returns either `{status: 'available'}` or `{status: 'unavailable', reasonKeys, reasons}`.
4. **`App.tsx`** wires the pure functions to React state: room selection, filter controls, time selectors, and result rendering. No state is persisted; all data resets on reload.

## Scope restrictions

- **No backend, login, or database integration** — all data is fictional and in-memory.
- **No booking creation or modification** — the app is read-only.
- **No real personal data** — room names, building names, and booking titles are fictional.
- **No unnecessary dependencies** — only React, Vite, Tailwind, Lucide icons, and testing tooling.

## Setup

```bash
npm install      # install dependencies
npm run dev      # start the Vite dev server
```

The dev server runs automatically in the Bolt environment — no manual start needed.

## Tech stack

- React 18 + TypeScript (strict mode)
- Vite 5 build tool
- Tailwind CSS 3 for styling
- Vitest 2 for unit testing
- ESLint 9 with TypeScript-eslint and React Hooks plugins
- Lucide React for icons
