import { describe, it, expect } from 'vitest';
import { checkAvailability } from './availability';
import { sampleRooms, sampleBookings } from './sampleData';
import type { Booking, Room } from './types';

const CURRENT_TIME = 480;

function roomById(id: string): Room {
  const room = sampleRooms.find((r) => r.id === id);
  if (!room) throw new Error(`Unknown room ${id}`);
  return { ...room };
}

function freshBookings(): Booking[] {
  return sampleBookings.map((b) => ({ ...b }));
}

interface ContractResult {
  available: boolean;
  reasonCode: string | null;
  message: string;
}

function runContract(roomId: string, start: number, end: number): ContractResult {
  const result = checkAvailability(roomById(roomId), start, end, CURRENT_TIME, freshBookings());
  if (result.status === 'available') {
    return { available: true, reasonCode: null, message: 'Available' };
  }
  return {
    available: false,
    reasonCode: result.reasonKeys[0] ?? null,
    message: result.reasons[0] ?? '',
  };
}

describe('Practice 12 contract — T1–T8 (reference clock 480, baseline fixtures)', () => {
  it('T1: free slot r1 660–720 → available', () => {
    const r = runContract('r1', 660, 720);
    expect(r.available).toBe(true);
    expect(r.reasonCode).toBeNull();
  });

  it('T2: overlap r1 570–630 → unavailable, overlaps_booking', () => {
    const r = runContract('r1', 570, 630);
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('overlaps_booking');
    expect(r.message).toContain('Overlaps existing booking');
  });

  it('T3: blocked room r3 660–720 → unavailable, room_blocked', () => {
    const r = runContract('r3', 660, 720);
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('room_blocked');
    expect(r.message).toContain('blocked');
  });

  it('T4: duration zero r1 660–660 → unavailable, invalid_range', () => {
    const r = runContract('r1', 660, 660);
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('invalid_range');
    expect(r.message).toContain('0 ≤ start < end');
  });

  it('T5: duration 121 min r2 660–781 → unavailable, too_long', () => {
    const r = runContract('r2', 660, 781);
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('too_long');
    expect(r.message).toContain('120 minutes');
  });

  it('T6: past start r5 420–480 → unavailable, start_not_after_current', () => {
    const r = runContract('r5', 420, 480);
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('start_not_after_current');
    expect(r.message).toContain('after the current time');
  });

  it('T7: adjacent interval r1 600–660 → available (touching endpoints)', () => {
    const r = runContract('r1', 600, 660);
    expect(r.available).toBe(true);
    expect(r.reasonCode).toBeNull();
  });

  it('T8: bookings array unchanged after check', () => {
    const bookings = freshBookings();
    const snapshot = bookings.map((b) => ({ ...b }));
    checkAvailability(roomById('r1'), 660, 720, CURRENT_TIME, bookings);
    expect(bookings).toEqual(snapshot);
  });
});
