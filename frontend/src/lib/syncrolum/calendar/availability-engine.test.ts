import { describe, it, expect } from 'vitest';
import {
  computeAvailability,
  computeAvailabilityWithDiagnostics,
  type ComputeAvailabilityInput,
} from './availability-engine';

describe('Calendar Availability Engine V2.5', () => {
  const baseInput: ComputeAvailabilityInput = {
    timezone: 'Africa/Abidjan',
    now: new Date('2026-11-23T08:00:00.000Z'), // Lundi matin 8h00 UTC
    startDate: '2026-11-23',
    endDate: '2026-11-23',
    rules: {
      meetingIntervalMinutes: 30,
      durationsMinutes: [30],
      minNoticeHours: 2,
      dateRangeDays: 14,
      countAvailableDaysOnly: true,
      preBufferMinutes: 0,
      postBufferMinutes: 0,
      maxBookingsPerSlot: 1,
      lookBusyPercentage: 0,
    },
    scheduleDays: [
      {
        dayOfWeek: 1, // Lundi
        isEnabled: true,
        intervals: [{ start: '09:00', end: '12:00' }], // 9h à 12h = 6 créneaux de 30min
      },
    ],
  };

  it('génère les créneaux normaux en respectant le préavis minimum', () => {
    const res = computeAvailability(baseInput);
    expect(res).toHaveLength(1);
    expect(res[0]!.date).toBe('2026-11-23');
    expect(res[0]!.isAvailable).toBe(true);

    // now = 08:00 UTC, minNoticeHours = 2 => premier créneau >= 10:00 UTC
    // 09:00 et 09:30 doivent être écartés par le préavis
    const times = res[0]!.slots.map((s) => s.slotStart.substring(11, 16));
    expect(times).toEqual(['10:00', '10:30', '11:00', '11:30']);
  });

  it('bloque une date spécifique via un override (jour férié ou indisponible)', () => {
    const input: ComputeAvailabilityInput = {
      ...baseInput,
      scheduleOverrides: [
        {
          date: '2026-11-23',
          isAvailable: false,
        },
      ],
    };

    const res = computeAvailability(input);
    expect(res[0]!.isAvailable).toBe(false);
    expect(res[0]!.slots).toHaveLength(0);
  });

  it('applique des horaires sur mesure lors d un override spécifique', () => {
    const input: ComputeAvailabilityInput = {
      ...baseInput,
      scheduleOverrides: [
        {
          date: '2026-11-23',
          isAvailable: true,
          intervals: [{ start: '14:00', end: '15:00' }],
        },
      ],
    };

    const res = computeAvailability(input);
    const times = res[0]!.slots.map((s) => s.slotStart.substring(11, 16));
    expect(times).toEqual(['14:00', '14:30']);
  });

  it('exclut les créneaux en collision avec des rendez-vous existants et leurs buffers', () => {
    const input: ComputeAvailabilityInput = {
      ...baseInput,
      rules: {
        ...baseInput.rules,
        minNoticeHours: 0,
        preBufferMinutes: 15,
        postBufferMinutes: 15,
      },
      existingAppointments: [
        {
          id: 'apt-1',
          startAt: '2026-11-23T10:00:00.000Z',
          endAt: '2026-11-23T10:30:00.000Z',
          status: 'CONFIRMED',
        },
      ],
    };

    const res = computeAvailability(input);
    const times = res[0]!.slots.map((s) => s.slotStart.substring(11, 16));

    // Avec apt-1 à 10:00-10:30 et buffers de 15min :
    // Le créneau de 09:30-10:00 a un postBuffer jusqu'à 10:15 -> chevauchement avec 10:00 !
    // Le créneau de 10:00-10:30 est occupé directement !
    // Le créneau de 10:30-11:00 a un preBuffer à partir de 10:15 -> chevauchement avec 10:30 !
    expect(times).not.toContain('09:30');
    expect(times).not.toContain('10:00');
    expect(times).not.toContain('10:30');
    expect(times).toContain('09:00');
    expect(times).toContain('11:00');
  });

  it('respecte le plafond journalier maxBookingsPerDay', () => {
    const input: ComputeAvailabilityInput = {
      ...baseInput,
      rules: {
        ...baseInput.rules,
        maxBookingsPerDay: 2,
      },
      existingAppointments: [
        {
          id: 'apt-1',
          startAt: '2026-11-23T09:00:00.000Z',
          endAt: '2026-11-23T09:30:00.000Z',
          status: 'CONFIRMED',
        },
        {
          id: 'apt-2',
          startAt: '2026-11-23T10:00:00.000Z',
          endAt: '2026-11-23T10:30:00.000Z',
          status: 'SCHEDULED',
        },
      ],
    };

    const res = computeAvailability(input);
    expect(res[0]!.isAvailable).toBe(false);
    expect(res[0]!.slots).toHaveLength(0);
  });

  it('applique le masque Look Busy de façon déterministe pour créer un effet d exclusivité', () => {
    const input: ComputeAvailabilityInput = {
      ...baseInput,
      rules: {
        ...baseInput.rules,
        minNoticeHours: 0,
        lookBusyPercentage: 40, // Masque environ 40% des créneaux
      },
    };

    const res1 = computeAvailability({ ...input, visitorSeed: 'visitor-alpha' });
    const res2 = computeAvailability({ ...input, visitorSeed: 'visitor-alpha' });

    // Le résultat doit être 100% stable pour un même visiteur
    expect(res1[0]!.slots).toEqual(res2[0]!.slots);

    // Moins de créneaux que le total (6 créneaux sans look busy)
    expect(res1[0]!.slots.length).toBeLessThan(6);
    expect(res1[0]!.slots.length).toBeGreaterThanOrEqual(1);
  });

  it('attribue correctement les créneaux en mode Round Robin selon les disponibilités staff', () => {
    const input: ComputeAvailabilityInput = {
      ...baseInput,
      rules: {
        ...baseInput.rules,
        minNoticeHours: 0,
        type: 'ROUND_ROBIN',
      },
      staff: [
        {
          userId: 'closer-1',
          priority: 2, // Priorité plus forte
          locationType: 'GOOGLE_MEET',
          isActive: true,
        },
        {
          userId: 'closer-2',
          priority: 1,
          locationType: 'ZOOM',
          isActive: true,
        },
      ],
      existingAppointments: [
        // closer-1 est occupé à 10:00
        {
          id: 'apt-c1',
          startAt: '2026-11-23T10:00:00.000Z',
          endAt: '2026-11-23T10:30:00.000Z',
          status: 'CONFIRMED',
          assignedToUserId: 'closer-1',
        },
      ],
    };

    const res = computeAvailability(input);
    const slot10h00 = res[0]!.slots.find((s) => s.slotStart.includes('10:00:00'));
    const slot09h00 = res[0]!.slots.find((s) => s.slotStart.includes('09:00:00'));

    expect(slot10h00).toBeDefined();
    // A 10h00, closer-1 est pris donc closer-2 reçoit le créneau
    expect(slot10h00?.staffMemberId).toBe('closer-2');

    // A 09h00, les deux sont libres mais closer-1 a une priorité 2 > 1
    expect(slot09h00?.staffMemberId).toBe('closer-1');
  });

  it('fournit un diagnostic précis pour chaque créneau dans la Troubleshooting View', () => {
    const diag = computeAvailabilityWithDiagnostics({
      ...baseInput,
      targetDate: '2026-11-23',
      rules: {
        ...baseInput.rules,
        minNoticeHours: 2,
        preBufferMinutes: 15,
        postBufferMinutes: 15,
      },
      existingAppointments: [
        {
          id: 'apt-diag',
          startAt: '2026-11-23T11:00:00.000Z',
          endAt: '2026-11-23T11:30:00.000Z',
          status: 'CONFIRMED',
        },
      ],
    });

    expect(diag.isWorkDay).toBe(true);
    expect(diag.slots.length).toBe(6); // 9h00, 9h30, 10h00, 10h30, 11h00, 11h30

    // 09:00 et 09:30 doivent être diagnostiqués BLOCKED_MIN_NOTICE (< 2h de 08:00 UTC)
    const slot09 = diag.slots.find((s) => s.timeLabel.startsWith('09:00'));
    expect(slot09?.status).toBe('BLOCKED_MIN_NOTICE');

    // 10:30 a un post-buffer de 15m qui chevauche le rdv de 11h00 -> BLOCKED_BUFFER_COLLISION
    const slot1030 = diag.slots.find((s) => s.timeLabel.startsWith('10:30'));
    expect(slot1030?.status).toBe('BLOCKED_BUFFER_COLLISION');

    // 11:00 est en collision directe -> BLOCKED_APPOINTMENT_COLLISION
    const slot11 = diag.slots.find((s) => s.timeLabel.startsWith('11:00'));
    expect(slot11?.status).toBe('BLOCKED_APPOINTMENT_COLLISION');

    // 10:00 est libre -> AVAILABLE
    const slot10 = diag.slots.find((s) => s.timeLabel.startsWith('10:00'));
    expect(slot10?.status).toBe('AVAILABLE');

    expect(diag.summary.totalScanned).toBe(6);
    expect(diag.summary.availableCount).toBeGreaterThanOrEqual(1);
    expect(diag.summary.blockedCount).toBeGreaterThanOrEqual(3);
  });
});
