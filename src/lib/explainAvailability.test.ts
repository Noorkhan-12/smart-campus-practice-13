import { describe, it, expect } from 'vitest';
import {
  validateExplainInput,
  validateExplanation,
  createMockLLMAdapter,
  generateExplanationSafe,
  type ExplainInput,
} from './explainAvailability';
import type { AvailabilityResult } from './types';

const AVAILABLE_RESULT: AvailabilityResult = { status: 'available' };
const UNAVAILABLE_RESULT: AvailabilityResult = {
  status: 'unavailable',
  reasonKeys: ['overlaps_booking'],
  reasons: ['Overlaps existing booking "Faculty Meeting" (12:00–13:00). Touching endpoints are allowed.'],
};

function makeInput(overrides: Partial<ExplainInput> = {}): ExplainInput {
  return {
    roomLabel: 'A-101',
    startLabel: '11:00',
    endLabel: '12:00',
    status: 'available',
    reasonKeys: [],
    reasons: [],
    ...overrides,
  };
}

// ── AC3: Input validation ──────────────────────────────────────────────────

describe('validateExplainInput — AC3 input validation', () => {
  it('E01: empty room label → invalid', () => {
    const r = validateExplainInput('', '11:00', '12:00', AVAILABLE_RESULT);
    expect(r.valid).toBe(false);
  });

  it('E02: whitespace-only room label → invalid', () => {
    const r = validateExplainInput('   ', '11:00', '12:00', AVAILABLE_RESULT);
    expect(r.valid).toBe(false);
  });

  it('E03: malformed start time (not HH:MM) → invalid', () => {
    const r = validateExplainInput('A-101', '1100', '12:00', AVAILABLE_RESULT);
    expect(r.valid).toBe(false);
  });

  it('E04: end time before start time → invalid', () => {
    const r = validateExplainInput('A-101', '12:00', '11:00', AVAILABLE_RESULT);
    expect(r.valid).toBe(false);
  });

  it('E05: room label exceeds 100 chars → invalid', () => {
    const longLabel = 'X'.repeat(101);
    const r = validateExplainInput(longLabel, '11:00', '12:00', AVAILABLE_RESULT);
    expect(r.valid).toBe(false);
  });

  it('E06: room label exactly 100 chars → valid', () => {
    const label = 'X'.repeat(100);
    const r = validateExplainInput(label, '11:00', '12:00', AVAILABLE_RESULT);
    expect(r.valid).toBe(true);
  });

  it('E07: valid available input → valid with status available', () => {
    const r = validateExplainInput('A-101', '11:00', '12:00', AVAILABLE_RESULT);
    expect(r.valid).toBe(true);
    if (r.valid) expect(r.data.status).toBe('available');
  });

  it('E08: valid unavailable input → valid with reasonKeys propagated', () => {
    const r = validateExplainInput('A-101', '11:00', '12:00', UNAVAILABLE_RESULT);
    expect(r.valid).toBe(true);
    if (r.valid) {
      expect(r.data.status).toBe('unavailable');
      expect(r.data.reasonKeys).toEqual(['overlaps_booking']);
    }
  });
});

// ── AC2: Output validation ─────────────────────────────────────────────────

describe('validateExplanation — AC2 output validation', () => {
  it('V01: available explanation mentioning "unavailable" → invalid', () => {
    expect(validateExplanation('Room A-101 is unavailable.', 'available')).toBe(false);
  });

  it('V02: unavailable explanation mentioning only "available" (not "unavailable") → invalid', () => {
    expect(validateExplanation('Room A-101 is available.', 'unavailable')).toBe(false);
  });

  it('V03: explanation over 300 chars → invalid', () => {
    const long = 'Room A-101 is available. ' + 'x'.repeat(290);
    expect(validateExplanation(long, 'available')).toBe(false);
  });

  it('V04: explanation with 3 sentences → invalid', () => {
    expect(validateExplanation('A. B. C.', 'available')).toBe(false);
  });

  it('V05: valid 2-sentence available explanation → valid', () => {
    expect(
      validateExplanation(
        'Room A-101 is available from 11:00 to 12:00. No conflicts found.',
        'available',
      ),
    ).toBe(true);
  });

  it('V06: empty explanation → invalid', () => {
    expect(validateExplanation('', 'available')).toBe(false);
  });
});

// ── AC4: Fallback behavior ─────────────────────────────────────────────────

describe('generateExplanationSafe — AC4 fallback behavior', () => {
  it('F01: available room → mock explanation, source mock', async () => {
    const adapter = createMockLLMAdapter({ delayMs: 1 });
    const result = await generateExplanationSafe(makeInput(), adapter);
    expect(result.source).toBe('mock');
    expect(result.explanation).toContain('A-101');
    expect(result.explanation).toContain('available');
  });

  it('F02: overlapping booking → mock explanation mentions unavailability', async () => {
    const adapter = createMockLLMAdapter({ delayMs: 1 });
    const input = makeInput({
      status: 'unavailable',
      reasonKeys: ['overlaps_booking'],
      reasons: ['Overlaps existing booking "Faculty Meeting" (12:00–13:00).'],
    });
    const result = await generateExplanationSafe(input, adapter);
    expect(result.explanation).toContain('not available');
    expect(result.explanation).toContain('Faculty Meeting');
  });

  it('F03: blocked room → mock explanation mentions the block reason', async () => {
    const adapter = createMockLLMAdapter({ delayMs: 1 });
    const input = makeInput({
      status: 'unavailable',
      reasonKeys: ['room_blocked'],
      reasons: ['Room "C-310" is currently blocked and unavailable.'],
    });
    const result = await generateExplanationSafe(input, adapter);
    expect(result.explanation).toContain('not available');
    expect(result.explanation).toContain('blocked');
  });

  it('F04: invalid time → mock explanation mentions the reason', async () => {
    const adapter = createMockLLMAdapter({ delayMs: 1 });
    const input = makeInput({
      status: 'unavailable',
      reasonKeys: ['invalid_range'],
      reasons: ['Time must satisfy 0 ≤ start < end ≤ 24:00 (1440 minutes).'],
    });
    const result = await generateExplanationSafe(input, adapter);
    expect(result.explanation).toContain('not available');
  });

  it('F05: past time → mock explanation mentions the reason', async () => {
    const adapter = createMockLLMAdapter({ delayMs: 1 });
    const input = makeInput({
      startLabel: '09:00',
      endLabel: '10:00',
      status: 'unavailable',
      reasonKeys: ['start_not_after_current'],
      reasons: ['Start time must be after the current time.'],
    });
    const result = await generateExplanationSafe(input, adapter);
    expect(result.explanation).toContain('not available');
  });

  it('F06: simulated API failure → fallback, source fallback', async () => {
    const adapter = createMockLLMAdapter({ shouldFail: true, delayMs: 1 });
    const result = await generateExplanationSafe(makeInput(), adapter);
    expect(result.source).toBe('fallback');
    expect(result.explanation).toContain('available');
    expect(result.explanation.length).toBeGreaterThan(0);
  });

  it('F07: outer timeout → fallback, source fallback', async () => {
    const adapter = createMockLLMAdapter({ shouldTimeout: true, delayMs: 6000 });
    const result = await generateExplanationSafe(makeInput(), adapter);
    expect(result.source).toBe('fallback');
    expect(result.explanation).toContain('available');
  });

  it('F11: adapter shouldTimeout branch returns empty explanation (M1 regression)', async () => {
    const adapter = createMockLLMAdapter({ shouldTimeout: true, timeoutMs: 10, delayMs: 1 });
    const result = await adapter.generateExplanation(makeInput());
    expect(result.source).toBe('fallback');
    expect(result.explanation).toBe('');
  });

  it('F08: fallback never overrides deterministic status (available)', async () => {
    const adapter = createMockLLMAdapter({ shouldFail: true, delayMs: 1 });
    const result = await generateExplanationSafe(makeInput({ status: 'available' }), adapter);
    expect(result.source).toBe('fallback');
    expect(validateExplanation(result.explanation, 'available')).toBe(true);
  });

  it('F09: fallback never overrides deterministic status (unavailable)', async () => {
    const adapter = createMockLLMAdapter({ shouldFail: true, delayMs: 1 });
    const input = makeInput({
      status: 'unavailable',
      reasonKeys: ['room_blocked'],
      reasons: ['Room "C-310" is currently blocked and unavailable.'],
    });
    const result = await generateExplanationSafe(input, adapter);
    expect(result.source).toBe('fallback');
    expect(validateExplanation(result.explanation, 'unavailable')).toBe(true);
  });

  it('F10: multi-sentence reason is truncated to first sentence (Finding 1 regression)', async () => {
    const adapter = createMockLLMAdapter({ delayMs: 1 });
    const input = makeInput({
      status: 'unavailable',
      reasonKeys: ['overlaps_booking'],
      reasons: ['Overlaps existing booking "Faculty Meeting" (12:00–13:00). Touching endpoints are allowed.'],
    });
    const result = await generateExplanationSafe(input, adapter);
    expect(validateExplanation(result.explanation, 'unavailable')).toBe(true);
    expect(result.explanation).toContain('Faculty Meeting');
    expect(result.explanation).not.toContain('Touching endpoints');
  });
});
