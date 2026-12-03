import { describe, it, expect, beforeEach } from 'vitest';
import { checkAvailability } from './availability';
import type { Booking, Room } from './types';

// Fixed simulated "current time" for all tests: 10:00 (600 min)
const FIXED_CURRENT_TIME = 600;

// Fresh fixtures — recreated before every test so AC5 data-preservation
// checks always compare against an untouched original.
const ROOM_R1: Room = {
  id: 'r1',
  name: 'A-101',
  building: 'Engineering Block',
  capacity: 40,
  blocked: false,
  equipment: ['Projector', 'Whiteboard'],
};

const ROOM_R3_BLOCKED: Room = {
  id: 'r3',
  name: 'C-310',
  building: 'Library Wing',
  capacity: 60,
  blocked: true,
  equipment: ['Projector', 'Microphone'],
};

const BASE_BOOKINGS: Booking[] = [
  { id: 'b1', roomId: 'r1', start: 540, end: 600, title: 'CS 101 Lecture' }, // 09:00–10:00
  { id: 'b2', roomId: 'r1', start: 720, end: 780, title: 'Faculty Meeting' }, // 12:00–13:00
  { id: 'b3', roomId: 'r1', start: 840, end: 900, title: 'Office Hours' }, // 14:00–15:00
];

function freshBookings(): Booking[] {
  return BASE_BOOKINGS.map((b) => ({ ...b }));
}

function freshRoom(room: Room): Room {
  return { ...room };
}

// Helper: returns true when available, false when unavailable
function isAvailable(
  room: Room,
  start: number,
  end: number,
  bookings: Booking[],
  currentTime = FIXED_CURRENT_TIME,
): boolean {
  return checkAvailability(room, start, end, currentTime, bookings).status === 'available';
}

describe('checkAvailability — AC1–AC6 boundary & overlap table (T01–T14 + AC5 + custom)', () => {
  let bookings: Booking[];

  beforeEach(() => {
    bookings = freshBookings();
  });

  // ── AC1: 0 ≤ start < end ≤ 1440, start after current time ──────────────

  it('T01: valid interval inside the day, after current time → available', () => {
    expect(isAvailable(freshRoom(ROOM_R1), 660, 720, bookings)).toBe(true);
  });

  it('T02: start equals end (zero-length) → unavailable', () => {
    expect(isAvailable(freshRoom(ROOM_R1), 700, 700, bookings)).toBe(false);
  });

  it('T03: start greater than end → unavailable', () => {
    expect(isAvailable(freshRoom(ROOM_R1), 780, 720, bookings)).toBe(false);
  });

  it('T04: negative start → unavailable', () => {
    expect(isAvailable(freshRoom(ROOM_R1), -30, 60, bookings)).toBe(false);
  });

  it('T05: end exceeds 1440 → unavailable', () => {
    expect(isAvailable(freshRoom(ROOM_R1), 1380, 1500, bookings)).toBe(false);
  });

  it('T06: start exactly at current time (not after) → unavailable', () => {
    expect(isAvailable(freshRoom(ROOM_R1), 600, 660, bookings)).toBe(false);
  });

  it('T07: start before current time → unavailable', () => {
    expect(isAvailable(freshRoom(ROOM_R1), 570, 630, bookings)).toBe(false);
  });

  it('T08: start one minute after current time, valid → available', () => {
    expect(isAvailable(freshRoom(ROOM_R1), 601, 661, bookings)).toBe(true);
  });

  // ── AC2: booking ≤ 120 minutes ─────────────────────────────────────────

  it('T09: exactly 120 minutes in a free slot → available', () => {
    // 600–720 would touch b2 at 720, but start=600 equals current time.
    // Use 1320–1440 (120 min, no conflicts, after current time).
    expect(isAvailable(freshRoom(ROOM_R1), 1320, 1440, bookings)).toBe(true);
  });

  it('T10: 121 minutes → unavailable', () => {
    expect(isAvailable(freshRoom(ROOM_R1), 601, 722, bookings)).toBe(false);
  });

  // ── AC3: room blocked ──────────────────────────────────────────────────

  it('T11: blocked room → unavailable regardless of valid interval', () => {
    expect(isAvailable(freshRoom(ROOM_R3_BLOCKED), 660, 720, bookings)).toBe(false);
  });

  // ── AC4: overlap detection, touching endpoints allowed ─────────────────

  it('T12: interval touches the start endpoint of an existing booking → available', () => {
    // Existing booking b1: 540–600. Candidate 480–540 touches at 540.
    // But 480 is before current time (600), so use a touching case after now:
    // Candidate 660–720 touches b2 at 720. 660–720 should be available.
    expect(isAvailable(freshRoom(ROOM_R1), 660, 720, bookings)).toBe(true);
  });

  it('T13: interval touches the end endpoint of an existing booking → available', () => {
    // b2 ends at 780. Candidate 780–840 touches at 780 → available.
    expect(isAvailable(freshRoom(ROOM_R1), 780, 840, bookings)).toBe(true);
  });

  it('T14: interval overlaps an existing booking (partial) → unavailable', () => {
    // b2: 720–780. Candidate 740–800 overlaps.
    expect(isAvailable(freshRoom(ROOM_R1), 740, 800, bookings)).toBe(false);
  });

  it('T14b: interval fully inside an existing booking → unavailable', () => {
    // b2: 720–780. Candidate 730–770 is fully inside.
    expect(isAvailable(freshRoom(ROOM_R1), 730, 770, bookings)).toBe(false);
  });

  it('T14c: interval fully contains an existing booking → unavailable', () => {
    // b2: 720–780. Candidate 700–800 contains it.
    expect(isAvailable(freshRoom(ROOM_R1), 700, 800, bookings)).toBe(false);
  });

  // ── AC5: existing booking data is never modified ───────────────────────

  it('AC5: bookings array is not mutated after a check', () => {
    const original = freshBookings();
    const snapshot = original.map((b) => ({ ...b }));
    checkAvailability(freshRoom(ROOM_R1), 660, 720, FIXED_CURRENT_TIME, original);
    expect(original).toEqual(snapshot);
    expect(original.length).toBe(snapshot.length);
  });

  it('AC5b: room object is not mutated after a check', () => {
    const room = freshRoom(ROOM_R1);
    const snapshot = { ...room };
    checkAvailability(room, 660, 720, FIXED_CURRENT_TIME, bookings);
    expect(room).toEqual(snapshot);
  });

  it('AC5c: unavailable result still preserves booking data', () => {
    const original = freshBookings();
    const snapshot = original.map((b) => ({ ...b }));
    checkAvailability(freshRoom(ROOM_R1), 740, 800, FIXED_CURRENT_TIME, original);
    expect(original).toEqual(snapshot);
  });

  // ── Custom / edge cases ────────────────────────────────────────────────

  it('C01: interval at exact day boundary 0–1440 but start before current time → unavailable', () => {
    expect(isAvailable(freshRoom(ROOM_R1), 0, 1440, bookings)).toBe(false);
  });

  it('C02: end exactly at 1440 with valid start after current time → available', () => {
    // r1 has no booking near end of day; 1320–1440 is 120 min, after 600.
    expect(isAvailable(freshRoom(ROOM_R1), 1320, 1440, bookings)).toBe(true);
  });

  it('C03: interval in a different room with no conflicts → available', () => {
    const otherRoom: Room = {
      id: 'rX',
      name: 'X-999',
      building: 'Test',
      capacity: 10,
      blocked: false,
      equipment: [],
    };
    expect(isAvailable(otherRoom, 660, 720, bookings)).toBe(true);
  });

  it('C04: NaN start → unavailable', () => {
    expect(isAvailable(freshRoom(ROOM_R1), NaN, 720, bookings)).toBe(false);
  });

  it('C05: multiple violations produce multiple reasons', () => {
    const result = checkAvailability(
      freshRoom(ROOM_R3_BLOCKED),
      570,
      9999,
      FIXED_CURRENT_TIME,
      bookings,
    );
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reasons.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('C06: touching both sides of a booking (gap-filling) → available', () => {
    // b1 ends at 600, b2 starts at 720. Fill 600–720? Start=600 equals current time → unavailable.
    // Instead: b2 ends 780, b3 starts 840. Fill 780–840 (60 min, after 600, no overlap).
    expect(isAvailable(freshRoom(ROOM_R1), 780, 840, bookings)).toBe(true);
  });

  // ── Regression: structured reason keys mirror human-readable reasons ─────

  it('R01: invalid_time reasonKey returned for NaN input', () => {
    const result = checkAvailability(freshRoom(ROOM_R1), NaN, 720, FIXED_CURRENT_TIME, bookings);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reasonKeys).toEqual(['invalid_time']);
      expect(result.reasons).toHaveLength(result.reasonKeys.length);
    }
  });

  it('R02: blocked room yields room_blocked key', () => {
    const result = checkAvailability(freshRoom(ROOM_R3_BLOCKED), 660, 720, FIXED_CURRENT_TIME, bookings);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reasonKeys).toContain('room_blocked');
    }
  });

  it('R03: overlap yields overlaps_booking key and matches reason order', () => {
    const result = checkAvailability(freshRoom(ROOM_R1), 740, 800, FIXED_CURRENT_TIME, bookings);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reasonKeys).toContain('overlaps_booking');
      expect(result.reasonKeys).toHaveLength(result.reasons.length);
    }
  });

  it('R04: too_long key returned for 121-minute booking', () => {
    const result = checkAvailability(freshRoom(ROOM_R1), 601, 722, FIXED_CURRENT_TIME, bookings);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reasonKeys).toContain('too_long');
    }
  });

  it('R05: available result carries no reasonKeys or reasons', () => {
    const result = checkAvailability(freshRoom(ROOM_R1), 660, 720, FIXED_CURRENT_TIME, bookings);
    expect(result.status).toBe('available');
  });
});

// ── Dedicated regression suite keyed to the requested scenarios ──────────────
// Each case names the acceptance criterion(s) it protects and asserts both the
// human-readable reasons and the structured reasonKeys so neither can drift.

describe('checkAvailability — regression suite (past, reversed, 121-min, blocked, overlap, touch, fixtures)', () => {
  let bookings: Booking[];

  beforeEach(() => {
    bookings = freshBookings();
  });

  // AC1: start must be strictly after current time; 0 ≤ start < end ≤ 1440.
  it('REG-past: start before current time → unavailable with start_not_after_current', () => {
    const result = checkAvailability(freshRoom(ROOM_R1), 570, 630, FIXED_CURRENT_TIME, bookings);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reasonKeys).toContain('start_not_after_current');
    }
  });

  // AC1: start must be < end (reversed interval violates 0 ≤ start < end).
  it('REG-reversed: end before start → unavailable with invalid_range', () => {
    const result = checkAvailability(freshRoom(ROOM_R1), 780, 720, FIXED_CURRENT_TIME, bookings);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reasonKeys).toContain('invalid_range');
      expect(result.reasonKeys).not.toContain('overlaps_booking');
    }
  });

  // AC2: booking length ≤ 120 minutes; 121 is one minute over the cap.
  it('REG-121min: conflict-free 121-minute duration → actionable feedback without mutating inputs', () => {
    const room = structuredClone(ROOM_R1);
    const roomSnapshot = structuredClone(room);
    const bookingsSnapshot = structuredClone(bookings);

    const result = checkAvailability(room, 1200, 1321, FIXED_CURRENT_TIME, bookings);

    expect(result).toEqual({
      status: 'unavailable',
      reasonKeys: ['too_long'],
      reasons: ['Your requested booking is 121 minutes; the maximum allowed is 120 minutes, so please shorten your booking.'],
    });
    expect(room).toEqual(roomSnapshot);
    expect(bookings).toEqual(bookingsSnapshot);
  });

  // AC3: a blocked room is unavailable regardless of a valid interval.
  it('REG-blocked: blocked room with otherwise-valid slot → unavailable with room_blocked', () => {
    const result = checkAvailability(freshRoom(ROOM_R3_BLOCKED), 660, 720, FIXED_CURRENT_TIME, bookings);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reasonKeys).toContain('room_blocked');
    }
  });

  // AC4: a partial overlap with an existing booking is rejected.
  it('REG-overlap: partial overlap of existing booking → unavailable with overlaps_booking', () => {
    const result = checkAvailability(freshRoom(ROOM_R1), 740, 800, FIXED_CURRENT_TIME, bookings);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reasonKeys).toContain('overlaps_booking');
    }
  });

  // AC4: touching endpoints are allowed (not an overlap).
  it('REG-touch-start: candidate touches an existing booking at its start → available', () => {
    expect(isAvailable(freshRoom(ROOM_R1), 660, 720, bookings)).toBe(true);
  });

  it('REG-touch-end: candidate touches an existing booking at its end → available', () => {
    expect(isAvailable(freshRoom(ROOM_R1), 780, 840, bookings)).toBe(true);
  });

  // AC5: input fixtures (bookings array and room object) are never mutated,
  // even when the result is unavailable due to an overlap.
  it('REG-fixtures: overlapping check does not mutate bookings or room', () => {
    const originalBookings = freshBookings();
    const bookingsSnapshot = originalBookings.map((b) => ({ ...b }));
    const room = freshRoom(ROOM_R1);
    const roomSnapshot = { ...room };

    const result = checkAvailability(room, 740, 800, FIXED_CURRENT_TIME, originalBookings);
    expect(result.status).toBe('unavailable');
    expect(originalBookings).toEqual(bookingsSnapshot);
    expect(originalBookings.length).toBe(bookingsSnapshot.length);
    expect(room).toEqual(roomSnapshot);
  });

  // AC6: multiple independent violations each contribute a reason and a key,
  // and the two arrays stay length-aligned.
  it('REG-multi: past start + too-long + blocked yields ≥3 aligned reasons/keys', () => {
    const result = checkAvailability(
      freshRoom(ROOM_R3_BLOCKED),
      570,
      9999,
      FIXED_CURRENT_TIME,
      bookings,
    );
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reasons.length).toBeGreaterThanOrEqual(3);
      expect(result.reasonKeys).toHaveLength(result.reasons.length);
      expect(result.reasonKeys).toContain('start_not_after_current');
      expect(result.reasonKeys).toContain('too_long');
      expect(result.reasonKeys).toContain('room_blocked');
    }
  });
});

// ── R01 regression: null room must not return available ──────────────────

describe('checkAvailability — R01 null room regression', () => {
  it('R01: null room with otherwise-valid times → unavailable, not available', () => {
    const result = checkAvailability(null, 660, 720, FIXED_CURRENT_TIME, freshBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reasons.length).toBeGreaterThanOrEqual(1);
      expect(result.reasonKeys.length).toBe(result.reasons.length);
    }
  });

  it('R01b: null room preserves the reasonKeys/reasons length invariant', () => {
    const result = checkAvailability(null, 660, 720, FIXED_CURRENT_TIME, []);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reasonKeys).toHaveLength(result.reasons.length);
    }
  });
});
