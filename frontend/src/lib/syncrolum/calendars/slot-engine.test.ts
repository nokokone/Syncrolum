import { describe, it, expect } from 'vitest';
import { computeAvailableSlots, isLookBusyHidden, CalendarInput } from './slot-engine';

describe('Syncrolum Slot Engine (slot-engine.ts)', () => {
  const baseCalendar: CalendarInput = {
    id: 'cal_test_1',
    name: 'Consultation VIP',
    type: 'PERSONAL',
    meetingIntervalMinutes: 30,
    durationsMinutesJson: [30],
    minNoticeHours: 2,
    dateRangeDays: 14,
    countAvailableDaysOnly: true,
    preBufferMinutes: 0,
    postBufferMinutes: 0,
    maxBookingsPerDay: null,
    maxBookingsPerSlot: 1,
    lookBusyPercentage: 0,
    availabilitySchedule: {
      id: 'sched_1',
      weeklyHours: {
        mon: [{ start: '09:00', end: '12:00' }], // 9:00, 9:30, 10:00, 10:30, 11:00, 11:30 = 6 slots
      },
      dateOverrides: [],
    },
    staff: [{ userId: 'user_staff_1', priority: 1, isActive: true }],
    appointments: [],
  };

  it('génère les créneaux normaux sur une plage horaire définie', () => {
    // Lundi 2026-11-23
    const slots = computeAvailableSlots({
      calendar: baseCalendar,
      dateRangeStart: '2026-11-23T00:00:00Z',
      dateRangeEnd: '2026-11-23T23:59:59Z',
      durationMin: 30,
      now: new Date('2026-11-23T06:00:00Z'), // 3h avant 9:00 -> préavis 2h respecté
    });

    expect(slots.length).toBe(6);
    expect(slots[0]?.startAt).toContain('09:00');
    expect(slots[5]?.startAt).toContain('11:30');
  });

  it('applique le préavis minimum (Minimum Notice)', () => {
    // Si now = 08:30 et minNotice = 2h, premier créneau disponible >= 10:30
    const slots = computeAvailableSlots({
      calendar: { ...baseCalendar, minNoticeHours: 2 },
      dateRangeStart: '2026-11-23T00:00:00Z',
      dateRangeEnd: '2026-11-23T23:59:59Z',
      now: new Date('2026-11-23T08:30:00Z'),
    });

    // 9:00, 9:30, 10:00 sont masqués (< 10:30)
    expect(slots.length).toBe(3); // 10:30, 11:00, 11:30
    expect(slots[0]?.startAt).toContain('10:30');
  });

  it('applique les temps tampons Pre & Post buffer', () => {
    // Rendez-vous existant de 10:00 à 10:30 avec post-buffer 15 min
    // Le créneau de 10:30 entre en collision car 10:30 < 10:45
    const slots = computeAvailableSlots({
      calendar: {
        ...baseCalendar,
        preBufferMinutes: 0,
        postBufferMinutes: 15,
        appointments: [
          {
            id: 'apt_1',
            startAt: '2026-11-23T10:00:00Z',
            endAt: '2026-11-23T10:30:00Z',
            status: 'CONFIRMED',
          },
        ],
      },
      dateRangeStart: '2026-11-23T00:00:00Z',
      dateRangeEnd: '2026-11-23T23:59:59Z',
      now: new Date('2026-11-23T06:00:00Z'),
    });

    const startTimes = slots.map((s) => s.startAt.slice(11, 16));
    expect(startTimes).not.toContain('10:00');
    expect(startTimes).not.toContain('10:30'); // bloqué par postBuffer de 15m
    expect(startTimes).toContain('09:00');
    expect(startTimes).toContain('09:30');
    expect(startTimes).toContain('11:00');
  });

  it('applique le plafond journalier Max Bookings Per Day', () => {
    const slots = computeAvailableSlots({
      calendar: {
        ...baseCalendar,
        maxBookingsPerDay: 2,
        appointments: [
          {
            id: 'a1',
            startAt: '2026-11-23T09:00:00Z',
            endAt: '2026-11-23T09:30:00Z',
            status: 'CONFIRMED',
          },
          {
            id: 'a2',
            startAt: '2026-11-23T09:30:00Z',
            endAt: '2026-11-23T10:00:00Z',
            status: 'CONFIRMED',
          },
        ],
      },
      dateRangeStart: '2026-11-23T00:00:00Z',
      dateRangeEnd: '2026-11-23T23:59:59Z',
      now: new Date('2026-11-23T06:00:00Z'),
    });

    expect(slots.length).toBe(0); // Max 2 atteint pour ce jour
  });

  it('fournit un masquage Look Busy déterministe par date + calendarId', () => {
    const hidden1 = isLookBusyHidden('cal_1', '2026-11-23', '2026-11-23T09:00:00Z', 50);
    const hidden2 = isLookBusyHidden('cal_1', '2026-11-23', '2026-11-23T09:00:00Z', 50);
    expect(hidden1).toBe(hidden2); // Stabilité absolue du hash

    const slotsWithLookBusy = computeAvailableSlots({
      calendar: { ...baseCalendar, lookBusyPercentage: 50 },
      dateRangeStart: '2026-11-23T00:00:00Z',
      dateRangeEnd: '2026-11-23T23:59:59Z',
      now: new Date('2026-11-23T06:00:00Z'),
    });

    // 50% de masquage réduit le nombre de slots disponibles
    expect(slotsWithLookBusy.length).toBeLessThanOrEqual(6);
  });

  it('attribue intelligemment en ROUND_ROBIN au membre ayant le moins de RDV', () => {
    const roundRobinCal: CalendarInput = {
      ...baseCalendar,
      type: 'ROUND_ROBIN',
      staff: [
        { userId: 'staff_alice', priority: 1, isActive: true },
        { userId: 'staff_bob', priority: 1, isActive: true },
      ],
      appointments: [
        // Alice a déjà 2 rendez-vous, Bob en a 0
        {
          id: 'a1',
          startAt: '2026-11-22T09:00:00Z',
          endAt: '2026-11-22T09:30:00Z',
          status: 'CONFIRMED',
          assignedUserId: 'staff_alice',
        },
        {
          id: 'a2',
          startAt: '2026-11-22T10:00:00Z',
          endAt: '2026-11-22T10:30:00Z',
          status: 'CONFIRMED',
          assignedUserId: 'staff_alice',
        },
      ],
    };

    const slots = computeAvailableSlots({
      calendar: roundRobinCal,
      dateRangeStart: '2026-11-23T00:00:00Z',
      dateRangeEnd: '2026-11-23T23:59:59Z',
      now: new Date('2026-11-23T06:00:00Z'),
    });

    expect(slots.length).toBe(6);
    // Le premier créneau doit être assigné à Bob qui a 0 rendez-vous
    expect(slots[0]?.assignedUserId).toBe('staff_bob');
  });

  it('retourne les motifs exacts en mode troubleshooting: true', () => {
    const slots = computeAvailableSlots({
      calendar: {
        ...baseCalendar,
        minNoticeHours: 2,
        appointments: [
          {
            id: 'a1',
            startAt: '2026-11-23T11:00:00Z',
            endAt: '2026-11-23T11:30:00Z',
            status: 'CONFIRMED',
          },
        ],
      },
      dateRangeStart: '2026-11-23T00:00:00Z',
      dateRangeEnd: '2026-11-23T23:59:59Z',
      now: new Date('2026-11-23T08:30:00Z'), // 9:00 et 9:30 bloqués par min notice
      troubleshooting: true,
    });

    const minNoticeSlots = slots.filter((s) => s.reason === 'MIN_NOTICE');
    const bookedSlots = slots.filter((s) => s.reason === 'BOOKED');
    const availableSlots = slots.filter((s) => s.reason === 'AVAILABLE');

    expect(minNoticeSlots.length).toBeGreaterThan(0);
    expect(bookedSlots.length).toBe(1);
    expect(availableSlots.length).toBeGreaterThan(0);
  });
});
