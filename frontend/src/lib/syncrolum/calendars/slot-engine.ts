/**
 * Syncrolum Slot Engine (Moteur de Calcul de Créneaux V2.5)
 * Conforme aux spécifications GoHighLevel 2026 adaptées à Syncrolum.
 */

import { createHash } from 'crypto';

export type CalendarType =
  | 'PERSONAL'
  | 'PERSONAL_BOOKING'
  | 'ROUND_ROBIN'
  | 'CLASS'
  | 'CLASS_BOOKING'
  | 'COLLECTIVE'
  | 'COLLECTIVE_BOOKING'
  | 'EVENT'
  | 'EVENT_CALENDAR'
  | 'SERVICE'
  | 'SERVICE_BOOKING';

export type SlotReason =
  | 'AVAILABLE'
  | 'BUFFER'
  | 'MIN_NOTICE'
  | 'MAX_PER_DAY'
  | 'LOOK_BUSY'
  | 'BOOKED'
  | 'OUT_OF_HOURS'
  | 'NO_STAFF';

export interface TimeInterval {
  start: string; // "HH:MM" e.g. "08:30"
  end: string; // "HH:MM" e.g. "17:00"
}

export interface DayWeeklyHours {
  start: string;
  end: string;
}

export interface DateOverrideItem {
  date: string; // "YYYY-MM-DD"
  isUnavailable?: boolean;
  unavailable?: boolean;
  isAvailable?: boolean;
  slots?: TimeInterval[];
  intervals?: TimeInterval[];
  startTime?: string | null;
  endTime?: string | null;
}

export interface StaffConfigItem {
  userId: string;
  priority?: number;
  locationType?: string;
  locationUrl?: string | null;
  phoneOrAddress?: string | null;
  isActive?: boolean;
}

export interface CalendarBookingRules {
  meetingIntervalMinutes?: number;
  durationsMinutes?: number[];
  minNoticeHours?: number;
  dateRangeDays?: number;
  countAvailableOnly?: boolean;
  preBufferMinutes?: number;
  postBufferMinutes?: number;
  maxBookingsPerDay?: number | null;
  maxBookingsPerSlot?: number;
  lookBusyPct?: number;
}

export interface CalendarInput {
  id: string;
  name?: string;
  type?: CalendarType | string;
  meetingIntervalMinutes?: number;
  durationsMinutesJson?: unknown;
  minNoticeHours?: number;
  dateRangeDays?: number;
  countAvailableDaysOnly?: boolean;
  preBufferMinutes?: number;
  postBufferMinutes?: number;
  maxBookingsPerDay?: number | null;
  maxBookingsPerSlot?: number;
  lookBusyPercentage?: number;
  bookingRulesJson?: CalendarBookingRules | null;
  availabilitySchedule?: {
    id: string;
    timezone?: string;
    weeklyHours: unknown;
    dateOverrides?: unknown;
  } | null;
  schedule?: {
    id: string;
    timezone?: string;
    days?: Array<{ dayOfWeek: number; isEnabled: boolean; intervals: unknown }>;
    overrides?: Array<{ date: Date | string; isAvailable: boolean; intervals?: unknown }>;
  } | null;
  staff?: StaffConfigItem[];
  staffConfigJson?: unknown;
  appointments?: Array<{
    id: string;
    startAt: Date | string;
    endAt: Date | string;
    status: string;
    assignedUserId?: string | null;
    assignedToUserId?: string | null;
  }>;
}

export interface SlotResult {
  startAt: string; // ISO 8601
  endAt: string; // ISO 8601
  durationMin: number;
  assignedUserId?: string | null;
  availableStaffIds?: string[];
  reason?: SlotReason;
}

export interface ComputeSlotsOptions {
  calendar: CalendarInput;
  dateRangeStart: Date | string;
  dateRangeEnd: Date | string;
  durationMin?: number;
  timezone?: string;
  troubleshooting?: boolean;
  now?: Date;
}

/**
 * Calcul déterministe Look Busy par calendarId + date + slot
 */
export function isLookBusyHidden(
  calendarId: string,
  dateStr: string,
  startAtIso: string,
  lookBusyPct: number,
): boolean {
  if (lookBusyPct <= 0) return false;
  const hash = createHash('sha256').update(`${calendarId}:${dateStr}:${startAtIso}`).digest('hex');
  const num = parseInt(hash.substring(0, 4), 16) % 100;
  return num < lookBusyPct;
}

/**
 * Résout les plages horaires pour une date donnée à partir de AvailabilitySchedule
 */
function getIntervalsForDate(
  dateStr: string,
  dayOfWeek: number, // 0 = Dimanche, 1 = Lundi ... 6 = Samedi
  calendar: CalendarInput,
): TimeInterval[] {
  // 1. Vérifier AvailabilitySchedule (format JSON)
  const schedule = calendar.availabilitySchedule;
  if (schedule) {
    const rawOverrides = Array.isArray(schedule.dateOverrides)
      ? (schedule.dateOverrides as DateOverrideItem[])
      : typeof schedule.dateOverrides === 'string'
        ? (JSON.parse(schedule.dateOverrides) as DateOverrideItem[])
        : [];

    const override = rawOverrides.find((o) => o.date === dateStr);
    if (override) {
      if (override.isUnavailable || override.unavailable || override.isAvailable === false) {
        return [];
      }
      if (override.slots && override.slots.length > 0) return override.slots;
      if (override.intervals && override.intervals.length > 0) return override.intervals;
      if (override.startTime && override.endTime) {
        return [{ start: override.startTime, end: override.endTime }];
      }
    }

    // Weekly hours format { mon: [...], tue: [...] }
    const dayKeys = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
    const key = dayKeys[dayOfWeek] ?? 'mon';
    const weeklyHours =
      typeof schedule.weeklyHours === 'string'
        ? (JSON.parse(schedule.weeklyHours) as Record<string, DayWeeklyHours[]>)
        : (schedule.weeklyHours as Record<string, DayWeeklyHours[]> | null);

    if (weeklyHours && weeklyHours[key] && Array.isArray(weeklyHours[key])) {
      return (weeklyHours[key] ?? []).map((h) => ({ start: h.start, end: h.end }));
    }
  }

  // 2. Vérifier relation CalendarSchedule (format relationnel)
  const relSchedule = calendar.schedule;
  if (relSchedule) {
    if (relSchedule.overrides) {
      const match = relSchedule.overrides.find((ov) => {
        const d =
          typeof ov.date === 'string' ? ov.date.slice(0, 10) : ov.date.toISOString().slice(0, 10);
        return d === dateStr;
      });
      if (match) {
        if (!match.isAvailable) return [];
        if (match.intervals) {
          const parsed =
            typeof match.intervals === 'string' ? JSON.parse(match.intervals) : match.intervals;
          if (Array.isArray(parsed)) return parsed as TimeInterval[];
        }
      }
    }

    if (relSchedule.days) {
      const dayRule = relSchedule.days.find((d) => d.dayOfWeek === dayOfWeek);
      if (dayRule && dayRule.isEnabled && dayRule.intervals) {
        const parsed =
          typeof dayRule.intervals === 'string' ? JSON.parse(dayRule.intervals) : dayRule.intervals;
        if (Array.isArray(parsed)) return parsed as TimeInterval[];
      }
    }
  }

  // Défaut : Lun-Ven 08:00 - 17:00
  if (dayOfWeek >= 1 && dayOfWeek <= 5) {
    return [{ start: '08:00', end: '17:00' }];
  }
  return [];
}

/**
 * Moteur principal de calcul des créneaux de rendez-vous
 */
export function computeAvailableSlots(options: ComputeSlotsOptions): SlotResult[] {
  const { calendar, troubleshooting = false } = options;

  const now = options.now || new Date();
  const startDate = new Date(options.dateRangeStart);
  const endDate = new Date(options.dateRangeEnd);

  // Configuration consolidée
  const rules = calendar.bookingRulesJson || {};
  const intervalMin = rules.meetingIntervalMinutes ?? calendar.meetingIntervalMinutes ?? 30;
  const durationMin: number =
    options.durationMin ??
    (Array.isArray(rules.durationsMinutes) && typeof rules.durationsMinutes[0] === 'number'
      ? rules.durationsMinutes[0]
      : 30);
  const minNoticeHours = rules.minNoticeHours ?? calendar.minNoticeHours ?? 2;
  const preBuffer = rules.preBufferMinutes ?? calendar.preBufferMinutes ?? 0;
  const postBuffer = rules.postBufferMinutes ?? calendar.postBufferMinutes ?? 0;
  const maxPerDay = rules.maxBookingsPerDay ?? calendar.maxBookingsPerDay ?? null;
  const maxPerSlot = rules.maxBookingsPerSlot ?? calendar.maxBookingsPerSlot ?? 1;
  const lookBusyPct = rules.lookBusyPct ?? calendar.lookBusyPercentage ?? 0;

  const calType = (calendar.type || 'PERSONAL').toUpperCase();

  // Liste du staff actif
  const rawStaff = Array.isArray(calendar.staff)
    ? calendar.staff
    : Array.isArray(calendar.staffConfigJson)
      ? (calendar.staffConfigJson as StaffConfigItem[])
      : [];
  const activeStaff = rawStaff.filter((s) => s.isActive !== false);

  // Rendez-vous actifs existants
  const allAppointments = (calendar.appointments || []).filter(
    (a) => a.status !== 'CANCELLED' && a.status !== 'NOSHOW',
  );

  const results: SlotResult[] = [];

  // Parcourir chaque jour de la plage
  const curDay = new Date(startDate);
  curDay.setHours(0, 0, 0, 0);

  const endLimit = new Date(endDate);
  endLimit.setHours(23, 59, 59, 999);

  const minNoticeThreshold = new Date(now.getTime() + minNoticeHours * 3600 * 1000);

  while (curDay <= endLimit) {
    const dateStr = curDay.toISOString().slice(0, 10);
    const dayOfWeek = curDay.getDay();

    // Nombre de rendez-vous ce jour-là
    const dayAppointments = allAppointments.filter((a) => {
      const aDate = new Date(a.startAt).toISOString().slice(0, 10);
      return aDate === dateStr;
    });

    const isDailyLimitReached = maxPerDay !== null && dayAppointments.length >= maxPerDay;

    const intervals = getIntervalsForDate(dateStr, dayOfWeek, calendar);

    for (const interval of intervals) {
      const partsStart = interval.start.split(':');
      const partsEnd = interval.end.split(':');
      const startH = Number(partsStart[0]) || 0;
      const startM = Number(partsStart[1]) || 0;
      const endH = Number(partsEnd[0]) || 0;
      const endM = Number(partsEnd[1]) || 0;

      const intervalStartTime = new Date(curDay);
      intervalStartTime.setHours(startH, startM, 0, 0);

      const intervalEndTime = new Date(curDay);
      intervalEndTime.setHours(endH, endM, 0, 0);

      // Générer les créneaux selon intervalMin
      let slotStart = new Date(intervalStartTime);

      while (slotStart.getTime() + durationMin * 60 * 1000 <= intervalEndTime.getTime()) {
        const slotEnd = new Date(slotStart.getTime() + durationMin * 60 * 1000);
        const startIso = slotStart.toISOString();
        const endIso = slotEnd.toISOString();

        // 1. Vérifier préavis minimum
        if (slotStart < minNoticeThreshold) {
          if (troubleshooting) {
            results.push({
              startAt: startIso,
              endAt: endIso,
              durationMin,
              reason: 'MIN_NOTICE',
            });
          }
          slotStart = new Date(slotStart.getTime() + intervalMin * 60 * 1000);
          continue;
        }

        // 2. Vérifier max per day
        if (isDailyLimitReached) {
          if (troubleshooting) {
            results.push({
              startAt: startIso,
              endAt: endIso,
              durationMin,
              reason: 'MAX_PER_DAY',
            });
          }
          slotStart = new Date(slotStart.getTime() + intervalMin * 60 * 1000);
          continue;
        }

        // 3. Calcul de collision avec buffer
        const slotCollisions = dayAppointments.filter((a) => {
          const aStart = new Date(a.startAt).getTime();
          const aEnd = new Date(a.endAt).getTime();
          // Collision si le créneau empiète sur le rendez-vous ou ses tampons
          return (
            slotStart.getTime() < aEnd + postBuffer * 60 * 1000 &&
            slotEnd.getTime() + preBuffer * 60 * 1000 > aStart
          );
        });

        // Gestion selon le type de calendrier
        if (calType.includes('CLASS')) {
          // Class booking : jusqu'à maxPerSlot
          if (slotCollisions.length >= maxPerSlot) {
            if (troubleshooting) {
              results.push({
                startAt: startIso,
                endAt: endIso,
                durationMin,
                reason: 'BOOKED',
              });
            }
            slotStart = new Date(slotStart.getTime() + intervalMin * 60 * 1000);
            continue;
          }
        } else if (calType.includes('COLLECTIVE')) {
          // Collective : tous les membres doivent être disponibles
          const busyStaffIds = new Set(
            slotCollisions.map((a) => a.assignedUserId || a.assignedToUserId).filter(Boolean),
          );
          const allAvailable =
            activeStaff.length > 0 && activeStaff.every((s) => !busyStaffIds.has(s.userId));
          if (!allAvailable && activeStaff.length > 0) {
            if (troubleshooting) {
              results.push({
                startAt: startIso,
                endAt: endIso,
                durationMin,
                reason: 'BOOKED',
              });
            }
            slotStart = new Date(slotStart.getTime() + intervalMin * 60 * 1000);
            continue;
          }
        } else if (calType.includes('ROUND_ROBIN') && activeStaff.length > 0) {
          // Round Robin : identifier les membres libres
          const busyStaffIds = new Set(
            slotCollisions.map((a) => a.assignedUserId || a.assignedToUserId).filter(Boolean),
          );
          const availableStaff = activeStaff.filter((s) => !busyStaffIds.has(s.userId));

          if (availableStaff.length === 0) {
            if (troubleshooting) {
              results.push({
                startAt: startIso,
                endAt: endIso,
                durationMin,
                reason: 'BOOKED',
              });
            }
            slotStart = new Date(slotStart.getTime() + intervalMin * 60 * 1000);
            continue;
          }

          // Attribution au membre ayant le moins de rendez-vous
          availableStaff.sort((a, b) => {
            const countA = allAppointments.filter(
              (apt) => (apt.assignedUserId || apt.assignedToUserId) === a.userId,
            ).length;
            const countB = allAppointments.filter(
              (apt) => (apt.assignedUserId || apt.assignedToUserId) === b.userId,
            ).length;
            return countA - countB;
          });

          // 4. Look busy déterministe
          if (isLookBusyHidden(calendar.id, dateStr, startIso, lookBusyPct)) {
            if (troubleshooting) {
              results.push({
                startAt: startIso,
                endAt: endIso,
                durationMin,
                reason: 'LOOK_BUSY',
              });
            }
            slotStart = new Date(slotStart.getTime() + intervalMin * 60 * 1000);
            continue;
          }

          results.push({
            startAt: startIso,
            endAt: endIso,
            durationMin,
            assignedUserId: availableStaff[0]?.userId ?? '',
            availableStaffIds: availableStaff.map((s) => s.userId),
            reason: 'AVAILABLE',
          });

          slotStart = new Date(slotStart.getTime() + intervalMin * 60 * 1000);
          continue;
        } else {
          // PERSONAL ou par défaut
          if (slotCollisions.length >= maxPerSlot) {
            if (troubleshooting) {
              results.push({
                startAt: startIso,
                endAt: endIso,
                durationMin,
                reason: 'BOOKED',
              });
            }
            slotStart = new Date(slotStart.getTime() + intervalMin * 60 * 1000);
            continue;
          }
        }

        // 4. Look busy déterministe pour slots éligibles
        if (isLookBusyHidden(calendar.id, dateStr, startIso, lookBusyPct)) {
          if (troubleshooting) {
            results.push({
              startAt: startIso,
              endAt: endIso,
              durationMin,
              reason: 'LOOK_BUSY',
            });
          }
          slotStart = new Date(slotStart.getTime() + intervalMin * 60 * 1000);
          continue;
        }

        results.push({
          startAt: startIso,
          endAt: endIso,
          durationMin,
          assignedUserId: activeStaff[0]?.userId || null,
          reason: 'AVAILABLE',
        });

        slotStart = new Date(slotStart.getTime() + intervalMin * 60 * 1000);
      }
    }

    curDay.setDate(curDay.getDate() + 1);
  }

  return results;
}
