import type { Room } from './types';

export interface RoomFilters {
  minCapacity: number;
  requiredEquipment: string[];
}

export function filterRooms(rooms: Room[], filters: RoomFilters): Room[] {
  const { minCapacity, requiredEquipment } = filters;
  return rooms.filter((room) => {
    if (room.capacity < minCapacity) return false;
    return requiredEquipment.every((item) => room.equipment.includes(item));
  });
}

export function collectEquipment(rooms: Room[]): string[] {
  const set = new Set<string>();
  for (const room of rooms) {
    for (const item of room.equipment) set.add(item);
  }
  return Array.from(set).sort();
}
