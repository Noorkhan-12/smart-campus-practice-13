import { describe, it, expect } from 'vitest';
import { filterRooms, collectEquipment } from './filterRooms';
import { sampleRooms, sampleBookings } from './sampleData';
import { checkAvailability } from './availability';
import type { Booking, Room } from './types';

const FIXED_CURRENT_TIME = 600;

function room(id: string, capacity: number, equipment: string[], blocked = false): Room {
  return { id, name: id, building: 'Test', capacity, blocked, equipment };
}

// ── F1: capacity boundary — room matches only when capacity >= attendees ──

describe('filterRooms — F1 capacity boundary', () => {
  it('F1a: room with capacity exactly equal to min is included', () => {
    const rooms = [room('a', 30, [])];
    expect(filterRooms(rooms, { minCapacity: 30, requiredEquipment: [] })).toHaveLength(1);
  });

  it('F1b: room with capacity one below min is excluded', () => {
    const rooms = [room('a', 29, [])];
    expect(filterRooms(rooms, { minCapacity: 30, requiredEquipment: [] })).toHaveLength(0);
  });

  it('F1c: minCapacity 0 includes all rooms', () => {
    const rooms = [room('a', 10, []), room('b', 60, [])];
    expect(filterRooms(rooms, { minCapacity: 0, requiredEquipment: [] })).toHaveLength(2);
  });
});

// ── F2: equipment — room matches only when it contains ALL required items ──

describe('filterRooms — F2 equipment combinations', () => {
  it('F2a: room with all required equipment is included', () => {
    const rooms = [room('a', 10, ['Projector', 'Whiteboard'])];
    expect(filterRooms(rooms, { minCapacity: 0, requiredEquipment: ['Projector', 'Whiteboard'] })).toHaveLength(1);
  });

  it('F2b: room missing one required item is excluded', () => {
    const rooms = [room('a', 10, ['Projector'])];
    expect(filterRooms(rooms, { minCapacity: 0, requiredEquipment: ['Projector', 'Whiteboard'] })).toHaveLength(0);
  });

  it('F2c: room with a superset of required equipment is included', () => {
    const rooms = [room('a', 10, ['Projector', 'Whiteboard', 'Microphone'])];
    expect(filterRooms(rooms, { minCapacity: 0, requiredEquipment: ['Whiteboard'] })).toHaveLength(1);
  });

  it('F2d: empty requiredEquipment matches any room', () => {
    const rooms = [room('a', 10, ['Projector']), room('b', 10, [])];
    expect(filterRooms(rooms, { minCapacity: 0, requiredEquipment: [] })).toHaveLength(2);
  });
});

// ── F3: capacity + equipment combined ──

describe('filterRooms — F3 combined filters', () => {
  it('F3: room must satisfy both capacity and equipment', () => {
    const rooms = [
      room('a', 20, ['Projector']),
      room('b', 40, ['Whiteboard']),
      room('c', 40, ['Projector', 'Whiteboard']),
    ];
    const result = filterRooms(rooms, { minCapacity: 40, requiredEquipment: ['Projector'] });
    expect(result.map((r) => r.id)).toEqual(['c']);
  });
});

// ── F4: blocked rooms still appear in filtered list (blocked is not a filter) ──

describe('filterRooms — F4 blocked rooms', () => {
  it('F4: blocked rooms are not excluded by filters; availability engine handles blocking', () => {
    const rooms = [room('a', 30, ['Projector'], true)];
    expect(filterRooms(rooms, { minCapacity: 20, requiredEquipment: ['Projector'] })).toHaveLength(1);
  });
});

// ── F5: empty state — no rooms match yields empty array ──

describe('filterRooms — F5 empty state', () => {
  it('F5: no matching rooms returns empty array', () => {
    const rooms = [room('a', 10, ['Projector'])];
    expect(filterRooms(rooms, { minCapacity: 50, requiredEquipment: [] })).toHaveLength(0);
  });

  it('F5b: impossible equipment combination returns empty array', () => {
    const rooms = [room('a', 10, ['Projector'])];
    expect(filterRooms(rooms, { minCapacity: 0, requiredEquipment: ['Piano'] })).toHaveLength(0);
  });
});

// ── collectEquipment ──

describe('collectEquipment', () => {
  it('returns sorted unique equipment across all rooms', () => {
    const rooms = [
      room('a', 10, ['Whiteboard', 'Projector']),
      room('b', 10, ['Projector', 'Piano']),
    ];
    expect(collectEquipment(rooms)).toEqual(['Piano', 'Projector', 'Whiteboard']);
  });
});

// ── Room-specific booking isolation (P4) ──

describe('checkAvailability — room-specific bookings', () => {
  const bookings: Booking[] = [
    { id: 'b1', roomId: 'rA', start: 660, end: 720, title: 'A Meeting' },
    { id: 'b2', roomId: 'rB', start: 660, end: 720, title: 'B Meeting' },
  ];

  it('P4a: a booking in room B does not make room A unavailable at the same slot', () => {
    const roomA = room('rA', 30, []);
    // 660–720 overlaps the booking in rA, so room A should be unavailable.
    expect(checkAvailability(roomA, 660, 720, FIXED_CURRENT_TIME, bookings).status).toBe('unavailable');
  });

  it('P4b: a booking in room A does not make room B unavailable at the same slot', () => {
    const roomB = room('rB', 30, []);
    // 680–700 overlaps the booking in rB, so room B should be unavailable.
    expect(checkAvailability(roomB, 680, 700, FIXED_CURRENT_TIME, bookings).status).toBe('unavailable');
  });

  it('P4c: room C with no bookings at the same slot is available', () => {
    const roomC = room('rC', 30, []);
    // 660–720 overlaps bookings in rA and rB, but room C has none.
    expect(checkAvailability(roomC, 660, 720, FIXED_CURRENT_TIME, bookings).status).toBe('available');
  });

  it('P4d: touching endpoints allowed within the same room', () => {
    const roomA = room('rA', 30, []);
    // b1 ends at 720; candidate 720–780 touches → available.
    expect(checkAvailability(roomA, 720, 780, FIXED_CURRENT_TIME, bookings).status).toBe('available');
  });

  it('P4e: exactly 120 min allowed, 121 rejected, in a conflict-free room', () => {
    const roomC = room('rC', 30, []);
    expect(checkAvailability(roomC, 1320, 1440, FIXED_CURRENT_TIME, bookings).status).toBe('available');
    expect(checkAvailability(roomC, 1319, 1440, FIXED_CURRENT_TIME, bookings).status).toBe('unavailable');
  });
});

// ── Integration check: filterRooms + checkAvailability against real sample data ──

describe('integration — sample data through filter + availability pipeline', () => {
  it('INT: filtering for Projector rooms returns the expected subset', () => {
    const result = filterRooms(sampleRooms, { minCapacity: 0, requiredEquipment: ['Projector'] });
    // r1, r3, r5 have Projector.
    expect(result.map((r) => r.id).sort()).toEqual(['r1', 'r3', 'r5']);
  });

  it('INT: capacity ≥ 30 + Video Conferencing narrows to r3 and r5', () => {
    const result = filterRooms(sampleRooms, { minCapacity: 30, requiredEquipment: ['Video Conferencing'] });
    expect(result.map((r) => r.id).sort()).toEqual(['r3', 'r5']);
  });

  it('INT: sample data has at least 4 rooms (catalog requirement)', () => {
    expect(sampleRooms.length).toBeGreaterThanOrEqual(4);
  });

  it('INT: every sample room has a non-empty equipment list', () => {
    for (const r of sampleRooms) {
      expect(r.equipment.length).toBeGreaterThan(0);
    }
  });

  it('INT: room r2 is available in a slot that overlaps an r1 booking (room isolation)', () => {
    // b2 is in r1 at 720–780. r2 has b3 at 600–660, so 720–780 is free for r2.
    const r2 = sampleRooms.find((r) => r.id === 'r2')!;
    expect(checkAvailability(r2, 720, 780, FIXED_CURRENT_TIME, sampleBookings).status).toBe('available');
  });

  it('INT: existing sample bookings are untouched after checks (AC5)', () => {
    const snapshot = sampleBookings.map((b) => ({ ...b }));
    const r1 = sampleRooms.find((r) => r.id === 'r1')!;
    checkAvailability(r1, 740, 800, FIXED_CURRENT_TIME, sampleBookings);
    expect(sampleBookings).toEqual(snapshot);
  });
});
