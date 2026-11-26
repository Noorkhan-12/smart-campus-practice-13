import type { AvailabilityResult, ReasonKey } from './types';

export interface ExplainInput {
  roomLabel: string;
  startLabel: string;
  endLabel: string;
  status: 'available' | 'unavailable';
  reasonKeys: ReasonKey[];
  reasons: string[];
}

export interface ExplanationResult {
  explanation: string;
  source: 'mock' | 'fallback';
}

export type ValidationResult =
  | { valid: true; data: ExplainInput }
  | { valid: false; error: string };

const MAX_ROOM_LABEL_LENGTH = 100;
const MAX_EXPLANATION_LENGTH = 300;
const MAX_SENTENCES = 2;
const MOCK_TIMEOUT_MS = 5000;

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateExplainInput(
  roomLabel: string,
  startLabel: string,
  endLabel: string,
  result: AvailabilityResult,
): ValidationResult {
  if (!roomLabel || roomLabel.trim().length === 0) {
    return { valid: false, error: 'Room label is required.' };
  }
  if (roomLabel.length > MAX_ROOM_LABEL_LENGTH) {
    return { valid: false, error: 'Room label is too long.' };
  }
  if (!startLabel || !TIME_RE.test(startLabel)) {
    return { valid: false, error: 'Start time must be in HH:MM format.' };
  }
  if (!endLabel || !TIME_RE.test(endLabel)) {
    return { valid: false, error: 'End time must be in HH:MM format.' };
  }
  if (endLabel <= startLabel) {
    return { valid: false, error: 'End time must be after start time.' };
  }

  if (result.status === 'available') {
    return {
      valid: true,
      data: {
        roomLabel: roomLabel.trim(),
        startLabel,
        endLabel,
        status: 'available',
        reasonKeys: [],
        reasons: [],
      },
    };
  }

  return {
    valid: true,
    data: {
      roomLabel: roomLabel.trim(),
      startLabel,
      endLabel,
      status: 'unavailable',
      reasonKeys: result.reasonKeys,
      reasons: result.reasons,
    },
  };
}

export function validateExplanation(
  explanation: string,
  expectedStatus: 'available' | 'unavailable',
): boolean {
  if (!explanation || explanation.trim().length === 0) return false;
  if (explanation.length > MAX_EXPLANATION_LENGTH) return false;

  const sentences = explanation.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  if (sentences.length > MAX_SENTENCES) return false;

  if (expectedStatus === 'available') {
    if (/\bunavailable\b/i.test(explanation)) return false;
    if (/\bnot available\b/i.test(explanation)) return false;
    if (/\bcannot be booked\b/i.test(explanation)) return false;
  } else {
    const hasAvailable = /\bavailable\b/i.test(explanation);
    const hasUnavailable = /\bunavailable\b/i.test(explanation);
    const hasNotAvailable = /\bnot available\b/i.test(explanation);
    if (hasAvailable && !hasUnavailable && !hasNotAvailable) return false;
    if (/\bcan be booked\b/i.test(explanation) && !/\bcannot be booked\b/i.test(explanation)) {
      return false;
    }
  }

  return true;
}

function firstSentence(text: string): string {
  const match = text.match(/^([^.!?]+[.!?]?)/);
  return match ? match[1].trim() : text.trim();
}

function buildFallback(input: ExplainInput): string {
  if (input.status === 'available') {
    return `Room ${input.roomLabel} is available from ${input.startLabel} to ${input.endLabel}. No conflicts were found with existing bookings.`;
  }
  const firstReason = input.reasons[0] ?? 'the selected time slot is not valid.';
  return `Room ${input.roomLabel} is not available from ${input.startLabel} to ${input.endLabel}. ${firstSentence(firstReason)}`;
}

export interface MockLLMAdapter {
  generateExplanation(input: ExplainInput): Promise<ExplanationResult>;
}

export function createMockLLMAdapter(options?: {
  shouldFail?: boolean;
  shouldTimeout?: boolean;
  delayMs?: number;
  timeoutMs?: number;
}): MockLLMAdapter {
  const shouldFail = options?.shouldFail ?? false;
  const shouldTimeout = options?.shouldTimeout ?? false;
  const delayMs = options?.delayMs ?? 10;
  const timeoutMs = options?.timeoutMs ?? MOCK_TIMEOUT_MS + 100;

  return {
    async generateExplanation(input: ExplainInput): Promise<ExplanationResult> {
      if (shouldTimeout) {
        await new Promise((resolve) => setTimeout(resolve, timeoutMs));
        return { explanation: '', source: 'fallback' };
      }

      await new Promise((resolve) => setTimeout(resolve, delayMs));

      if (shouldFail) {
        throw new Error('Simulated API failure.');
      }

      let explanation: string;
      if (input.status === 'available') {
        explanation = `Room ${input.roomLabel} is available from ${input.startLabel} to ${input.endLabel}. No conflicts were found with existing bookings.`;
      } else {
        const firstReason = input.reasons[0] ?? 'the selected time slot is not valid.';
        explanation = `Room ${input.roomLabel} is not available from ${input.startLabel} to ${input.endLabel}. ${firstSentence(firstReason)}`;
      }

      if (!validateExplanation(explanation, input.status)) {
        return { explanation: buildFallback(input), source: 'fallback' };
      }

      return { explanation, source: 'mock' };
    },
  };
}

export async function generateExplanationSafe(
  input: ExplainInput,
  adapter: MockLLMAdapter,
): Promise<ExplanationResult> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      adapter.generateExplanation(input),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('Request timed out.')), MOCK_TIMEOUT_MS);
      }),
    ]);

    if (timeoutId) clearTimeout(timeoutId);

    if (!validateExplanation(result.explanation, input.status)) {
      return { explanation: buildFallback(input), source: 'fallback' };
    }

    return result;
  } catch {
    if (timeoutId) clearTimeout(timeoutId);
    return { explanation: buildFallback(input), source: 'fallback' };
  }
}
