# Prompt Engineering Comparison — Practice #11 Task #04

## Three alternative system prompts for the "Explain availability" mock LLM adapter

### Prompt A — Minimal

```
You are a campus room availability assistant. Given a room name, time slot, and
availability status with reasons, produce a one-to-two-sentence explanation for
a student. Do not invent details. If the room is unavailable, mention the first
reason. If available, state that no conflicts were found.
```

### Prompt B — Structured with constraints

```
Role: Campus room availability explainer.
Input: roomLabel, startLabel, endLabel, status, reasonKeys, reasons.
Rules:
1. Output exactly 1–2 sentences, max 300 characters.
2. Never contradict the given status.
3. Never fabricate bookings, times, or reasons not in the input.
4. For "available": state the room is free for the selected slot.
5. For "unavailable": state the room is not available and cite the first reason.
6. Use plain language a student can understand.
```

### Prompt C — Few-shot with examples

```
You explain campus room availability to students.

Example 1 (available):
Input: Room A-101, 11:00–12:00, available, no reasons.
Output: Room A-101 is available from 11:00 to 12:00. No conflicts were found.

Example 2 (unavailable):
Input: Room A-101, 12:00–13:00, unavailable, reason: overlaps "Faculty Meeting".
Output: Room A-101 is not available from 12:00 to 13:00. It overlaps an existing
booking.

Rules: 1–2 sentences max. Never contradict the status. Never invent details.
```

## Comparison

| Criterion | Prompt A | Prompt B | Prompt C |
|---|---|---|---|
| Clarity | Concise but vague on constraints | Clear, explicit rules | Clear via examples, rules are secondary |
| Consistency | Relies on model judgment for length | Enforces 300-char and 2-sentence limits | Examples show format but limits not explicit |
| Factual agreement | Says "do not invent" but no enforcement | Rule 3 explicitly prohibits fabrication | Examples are correct but no explicit ban |
| Determinism | Low — model may vary output | High — strict rules reduce variance | Medium — examples guide but allow drift |
| Verifiability | Hard to test against | Easy to test (explicit constraints) | Medium — must infer rules from examples |

## Recommendation

**Prompt B is recommended.** It encodes every acceptance criterion as an
explicit, testable rule: length limits (rule 1), status consistency (rule 2),
no fabrication (rule 3), and format per status (rules 4–5). This makes output
validation mechanical and reduces reliance on model judgment. Prompts A and C
are useful as supplements but B alone is sufficient for the mock adapter.
