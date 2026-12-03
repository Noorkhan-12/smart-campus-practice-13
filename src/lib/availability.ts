import type { AvailabilityResult, Booking, ReasonKey, Room } from './types';

export const MAX_BOOKING_MINUTES = 120;
export const DAY_END = 1440;

export function minutesToLabel(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export function labelToMinutes(label: string): number {
  const [h, m] = label.split(':').map(Number);
  return h * 60 + m;
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function checkAvailability(
  room: Room | null,
  start: number,
  end: number,
  currentTime: number,
  bookings: Booking[],
): AvailabilityResult {
  const reasons: string[] = [];
  const reasonKeys: ReasonKey[] = [];

  if (!room) {
    return {
      status: 'unavailable',
      reasonKeys: ['invalid_time'],
      reasons: ['Please select a room first.'],
    };
  }

  if (Number.isNaN(start) || Number.isNaN(end)) {
    return {
      status: 'unavailable',
      reasonKeys: ['invalid_time'],
      reasons: ['Please enter valid start and end times.'],
    };
  }

  if (start < 0 || start >= end || end > DAY_END) {
    reasonKeys.push('invalid_range');
    reasons.push('Time must satisfy 0 ≤ start < end ≤ 24:00 (1440 minutes).');
  }

  if (start <= currentTime) {
    reasonKeys.push('start_not_after_current');
    reasons.push('Start time must be after the current time.');
  }

  if (end - start > MAX_BOOKING_MINUTES) {
    reasonKeys.push('too_long');
    reasons.push(`Your requested booking is ${end - start} minutes; the maximum allowed is ${MAX_BOOKING_MINUTES} minutes, so please shorten your booking.`);
  }

  if (room && room.blocked) {
    reasonKeys.push('room_blocked');
    reasons.push(`Room "${room.name}" is currently blocked and unavailable.`);
  }

  if (room) {
    const conflicting = bookings.filter(
      (b) => b.roomId === room.id && overlaps(start, end, b.start, b.end),
    );
    if (conflicting.length > 0) {
      const first = conflicting[0];
      reasonKeys.push('overlaps_booking');
      reasons.push(
        `Overlaps existing booking "${first.title}" (${minutesToLabel(first.start)}–${minutesToLabel(first.end)}). Touching endpoints are allowed.`,
      );
    }
  }

  return reasons.length > 0
    ? { status: 'unavailable', reasonKeys, reasons }
    : { status: 'available' };
}
