import type { Booking, Room } from './types';

export const sampleRooms: Room[] = [
  { id: 'r1', name: 'A-101', building: 'Engineering Block', capacity: 40, blocked: false, equipment: ['Projector', 'Whiteboard', 'Lecture Capture'] },
  { id: 'r2', name: 'B-204', building: 'Science Block', capacity: 25, blocked: false, equipment: ['Lab Benches', 'Fume Hood', 'Whiteboard'] },
  { id: 'r3', name: 'C-310', building: 'Library Wing', capacity: 60, blocked: true, equipment: ['Projector', 'Microphone', 'Video Conferencing'] },
  { id: 'r4', name: 'D-105', building: 'Arts Center', capacity: 15, blocked: false, equipment: ['Piano', 'Sound System', 'Mirrored Wall'] },
  { id: 'r5', name: 'E-220', building: 'Business School', capacity: 30, blocked: false, equipment: ['Projector', 'Video Conferencing', 'Whiteboard'] },
];

export const sampleBookings: Booking[] = [
  { id: 'b1', roomId: 'r1', start: 540, end: 600, title: 'CS 101 Lecture' },
  { id: 'b2', roomId: 'r1', start: 720, end: 780, title: 'Faculty Meeting' },
  { id: 'b3', roomId: 'r2', start: 600, end: 660, title: 'Physics Lab' },
  { id: 'b4', roomId: 'r4', start: 840, end: 900, title: 'Painting Workshop' },
  { id: 'b5', roomId: 'r5', start: 480, end: 540, title: 'Morning Seminar' },
];
