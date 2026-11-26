## Project
Smart Campus room availability checker; fictional in-memory booking data.
## Acceptance criteria
- AC1: Time validity — 0 ≤ start < end ≤ 1440; start must be strictly after the current time.
- AC2: Duration cap — booking length must not exceed 120 minutes.
- AC3: Blocked rooms — a blocked room is always unavailable.
- AC4: Overlap detection — overlapping existing bookings are rejected; touching endpoints are allowed.
- AC5: Data preservation — existing booking and room data is never mutated.
- AC6: Multiple reasons — independent violations each produce a distinct reason and reasonKey.
## Constraints
Preserve AC1–AC6 and the existing UI. No backend, login, database integration, booking creation, real personal data, or unnecessary dependencies. No unrelated refactoring.
## Safe commands
- `npm test` — run the Vitest unit suite.
- `npm run typecheck` — TypeScript strict-mode check (no emit).
- `npm run lint` — ESLint over all source files.
- `npm run build` — Vite production build.
## Prohibited actions
- Do not install new packages or add dependencies.
- Do not deploy or push to any remote.
- Do not add backend, authentication, database, or booking-creation features.
- Do not mutate booking or room fixtures in tests; use deep copies.
- Do not modify the existing UI layout or visual design.
## Engineering rules
Prefer pure functions and minimal changes; use at most 2 justified patterns.
Do not mutate booking fixtures; keep responsive UI feedback.
## Verification
Run existing tests and add focused regression tests.
Report changed files, rationale and test evidence.
## Review gate
A human reviewer must approve all changes before merge or deploy.
Required evidence: diff of changed files, full test output, typecheck output, lint output, and build output.
No change is considered complete until all four verification commands pass and the reviewer confirms AC1–AC6 are preserved.
