export interface Booking {
  id: string;
  roomId: string;
  start: number;
  end: number;
  title: string;
}

export interface Room {
  id: string;
  name: string;
  building: string;
  capacity: number;
  blocked: boolean;
  equipment: string[];
}

export type ReasonKey =
  | 'invalid_time'
  | 'invalid_range'
  | 'start_not_after_current'
  | 'too_long'
  | 'room_blocked'
  | 'overlaps_booking';

export type AvailabilityResult =
  | { status: 'available' }
  | { status: 'unavailable'; reasonKeys: ReasonKey[]; reasons: string[] };
