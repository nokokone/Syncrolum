/**
 * Moteur de Calcul des Disponibilités de Rendez-vous (Availability Engine V2.5)
 * Conforme aux spécifications GoHighLevel 2026 adaptées à Syncrolum V2.5.
 *
 * Fonctionnalités couvertes :
 * - Plannings hebdomadaires (Work Hours) et exceptions de date (Date-specific overrides).
 * - Intervalles configurables, durées multiples, préavis minimum et plage de dates.
 * - Temps tampons (Pre & Post buffers).
 * - Plafonds journaliers (maxBookingsPerDay) et par créneau (maxBookingsPerSlot).
 * - Algorithme Look Busy (masquage déterministe d'un % configurable pour effet d'exclusivité).
 * - Attribution intelligente Round Robin (priorité pondérée et rotation équitable).
 */

export interface TimeInterval {
  start: string; // "HH:MM" e.g. "08:30"
  end: string; // "HH:MM" e.g. "17:00"
}

export interface ScheduleDayRule {
  dayOfWeek: number; // 0 = Sunday, 1 = Monday ... 6 = Saturday
  isEnabled: boolean;
  intervals: TimeInterval[];
}

export interface ScheduleDateOverride {
  date: string; // "YYYY-MM-DD"
  isAvailable: boolean;
  intervals?: TimeInterval[] | null;
}

export interface CalendarRules {
  meetingIntervalMinutes: number;
  durationsMinutes: number[];
  minNoticeHours: number;
  dateRangeDays: number;
  countAvailableDaysOnly: boolean;
  preBufferMinutes: number;
  postBufferMinutes: number;
  maxBookingsPerDay?: number | null;
  maxBookingsPerSlot: number;
  lookBusyPercentage: number; // 0 à 50
  type?: string; // PERSONAL_BOOKING, ROUND_ROBIN, CLASS_BOOKING, etc.
}

export interface StaffAssignment {
  userId: string;
  priority: number;
  locationType: string;
  locationUrl?: string | null;
  phoneOrAddress?: string | null;
  customLabel?: string | null;
  isActive: boolean;
}

export interface ExistingAppointment {
  id: string;
  startAt: Date | string;
  endAt: Date | string;
  status: string; // SCHEDULED, CONFIRMED, COMPLETED, CANCELLED, etc.
  assignedToUserId?: string | null;
  staffMemberId?: string | null;
}

export interface ThirdPartyBusyInterval {
  start: Date | string;
  end: Date | string;
  userId?: string;
}

export interface AvailableSlot {
  slotStart: string; // ISO 8601
  slotEnd: string; // ISO 8601
  durationMinutes: number;
  staffMemberId?: string | null;
  availableStaffMemberIds?: string[];
}

export interface DayAvailabilityResult {
  date: string; // "YYYY-MM-DD"
  isAvailable: boolean;
  slots: AvailableSlot[];
}

export type SlotDiagnosticStatus =
  | 'AVAILABLE'
  | 'BLOCKED_MIN_NOTICE'
  | 'BLOCKED_APPOINTMENT_COLLISION'
  | 'BLOCKED_BUFFER_COLLISION'
  | 'BLOCKED_THIRD_PARTY_BUSY'
  | 'BLOCKED_SLOT_CAPACITY'
  | 'BLOCKED_DAILY_LIMIT'
  | 'BLOCKED_NO_STAFF_AVAILABLE'
  | 'HIDDEN_LOOK_BUSY';

export interface DiagnosticSlot {
  slotStart: string; // ISO 8601
  slotEnd: string;
  timeLabel: string; // e.g. "14:00 - 14:30"
  status: SlotDiagnosticStatus;
  reason: string;
  staffMemberId?: string | null;
  attendeesCount?: number;
  maxCapacity?: number;
}

export interface DayDiagnosticsResult {
  date: string;
  isWorkDay: boolean;
  workIntervals: TimeInterval[];
  slots: DiagnosticSlot[];
  summary: {
    totalScanned: number;
    availableCount: number;
    blockedCount: number;
    hiddenLookBusyCount: number;
  };
}

export interface ComputeAvailabilityInput {
  timezone: string; // e.g. "Africa/Abidjan", "Africa/Dakar", "Europe/Paris"
  scheduleDays: ScheduleDayRule[];
  scheduleOverrides?: ScheduleDateOverride[];
  rules: CalendarRules;
  staff?: StaffAssignment[];
  existingAppointments?: ExistingAppointment[];
  thirdPartyBusy?: ThirdPartyBusyInterval[];
  startDate: Date | string;
  endDate: Date | string;
  requestedDurationMinutes?: number;
  visitorSeed?: string; // Utilisé pour le Look Busy déterministe
  now?: Date; // Injection de date pour les tests unitaires
}

/**
 * Fonction de hachage déterministe pour l'effet Look Busy
 * Garantit qu'un même prospect rechargera toujours les mêmes créneaux visibles.
 */
function hashLookBusy(seed: string, dateStr: string, timeStr: string): number {
  const str = `${seed}-${dateStr}-${timeStr}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash) % 100;
}

/**
 * Parse une heure "HH:MM" en minutes depuis minuit
 */
function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Formate un nombre de minutes depuis minuit en "HH:MM"
 */
export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Moteur principal de calcul des disponibilités
 */
export function computeAvailability(input: ComputeAvailabilityInput): DayAvailabilityResult[] {
  const now = input.now ? new Date(input.now) : new Date();
  const start = new Date(input.startDate);
  const end = new Date(input.endDate);
  const visitorSeed = input.visitorSeed || 'syncrolum-default-seed';

  const duration =
    input.requestedDurationMinutes &&
    input.rules.durationsMinutes.includes(input.requestedDurationMinutes)
      ? input.requestedDurationMinutes
      : input.rules.durationsMinutes[0] || input.rules.meetingIntervalMinutes || 30;

  const interval = input.rules.meetingIntervalMinutes || duration;
  const preBuffer = input.rules.preBufferMinutes || 0;
  const postBuffer = input.rules.postBufferMinutes || 0;
  const minNoticeMs = (input.rules.minNoticeHours || 0) * 60 * 60 * 1000;
  const maxRangeLimitMs = (input.rules.dateRangeDays || 14) * 24 * 60 * 60 * 1000;

  // Filtrer les rendez-vous actifs (non annulés)
  const activeAppointments = (input.existingAppointments || [])
    .filter((a) => !['CANCELLED', 'NO_SHOW', 'REJECTED'].includes(a.status))
    .map((a) => ({
      ...a,
      startMs: new Date(a.startAt).getTime(),
      endMs: new Date(a.endAt).getTime(),
    }));

  const thirdPartyBusyList = (input.thirdPartyBusy || []).map((b) => ({
    ...b,
    startMs: new Date(b.start).getTime(),
    endMs: new Date(b.end).getTime(),
  }));

  const activeStaff = (input.staff || []).filter((s) => s.isActive);
  const results: DayAvailabilityResult[] = [];

  // Parcourir chaque jour de la plage demandée
  const current = new Date(start);
  current.setUTCHours(0, 0, 0, 0);

  const finalDate = new Date(end);
  finalDate.setUTCHours(23, 59, 59, 999);

  while (current <= finalDate) {
    const year = current.getUTCFullYear();
    const month = String(current.getUTCMonth() + 1).padStart(2, '0');
    const day = String(current.getUTCDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    const dayOfWeek = current.getUTCDay();

    // Vérifier la limite de préavis global dateRangeDays
    const dayStartMs = current.getTime();
    if (dayStartMs - now.getTime() > maxRangeLimitMs) {
      break;
    }

    // 1. Résolution des plages d'ouverture du jour
    let intervals: TimeInterval[] = [];
    let isDayAvailable = true;

    const override = (input.scheduleOverrides || []).find((o) => o.date === dateStr);
    if (override) {
      if (!override.isAvailable) {
        isDayAvailable = false;
      } else if (override.intervals && override.intervals.length > 0) {
        intervals = override.intervals;
      }
    } else {
      const dayRule = input.scheduleDays.find((d) => d.dayOfWeek === dayOfWeek);
      if (!dayRule || !dayRule.isEnabled) {
        isDayAvailable = false;
      } else {
        intervals = dayRule.intervals || [];
      }
    }

    if (!isDayAvailable || intervals.length === 0) {
      results.push({ date: dateStr, isAvailable: false, slots: [] });
      current.setUTCDate(current.getUTCDate() + 1);
      continue;
    }

    // 2. Vérification du plafond maxBookingsPerDay
    const dayEndMs = dayStartMs + 24 * 60 * 60 * 1000 - 1;
    const dayAppointments = activeAppointments.filter(
      (a) => a.startMs >= dayStartMs && a.startMs <= dayEndMs,
    );

    if (input.rules.maxBookingsPerDay && dayAppointments.length >= input.rules.maxBookingsPerDay) {
      results.push({ date: dateStr, isAvailable: false, slots: [] });
      current.setUTCDate(current.getUTCDate() + 1);
      continue;
    }

    // 3. Découpage en créneaux selon l'intervalle et la durée
    const candidateSlots: AvailableSlot[] = [];

    for (const range of intervals) {
      const rangeStartMin = timeToMinutes(range.start);
      const rangeEndMin = timeToMinutes(range.end);

      let slotStartMin = rangeStartMin;

      while (slotStartMin + duration <= rangeEndMin) {
        const slotEndMin = slotStartMin + duration;

        // Construire les dates ISO UTC pour ce créneau
        const slotStartDate = new Date(current);
        slotStartDate.setUTCHours(Math.floor(slotStartMin / 60), slotStartMin % 60, 0, 0);
        const slotStartMs = slotStartDate.getTime();

        const slotEndDate = new Date(current);
        slotEndDate.setUTCHours(Math.floor(slotEndMin / 60), slotEndMin % 60, 0, 0);
        const slotEndMs = slotEndDate.getTime();

        // Contrôle du préavis minimum
        if (slotStartMs < now.getTime() + minNoticeMs) {
          slotStartMin += interval;
          continue;
        }

        // Contrôle des buffers avant/après
        const bufferedStartMs = slotStartMs - preBuffer * 60 * 1000;
        const bufferedEndMs = slotEndMs + postBuffer * 60 * 1000;

        // Vérification des collisions avec les rendez-vous existants
        const overlappingAppointments = activeAppointments.filter(
          (a) => a.startMs < bufferedEndMs && a.endMs > bufferedStartMs,
        );

        // Vérification des tiers (Google/Outlook busy)
        const overlappingThirdParty = thirdPartyBusyList.filter(
          (b) => b.startMs < bufferedEndMs && b.endMs > bufferedStartMs,
        );

        if (input.rules.type === 'ROUND_ROBIN' && activeStaff.length > 0) {
          // Attribution Round Robin : trouver le staff disponible
          const availableStaffForSlot = activeStaff.filter((staff) => {
            const hasConflict = overlappingAppointments.some(
              (a) => a.assignedToUserId === staff.userId || a.staffMemberId === staff.userId,
            );
            const hasThirdPartyConflict = overlappingThirdParty.some(
              (b) => b.userId === staff.userId,
            );
            return !hasConflict && !hasThirdPartyConflict;
          });

          if (availableStaffForSlot.length > 0) {
            // Trier par priorité décroissante
            availableStaffForSlot.sort((a, b) => b.priority - a.priority);
            candidateSlots.push({
              slotStart: slotStartDate.toISOString(),
              slotEnd: slotEndDate.toISOString(),
              durationMinutes: duration,
              staffMemberId: availableStaffForSlot[0]!.userId,
              availableStaffMemberIds: availableStaffForSlot.map((s) => s.userId),
            });
          }
        } else {
          // Calendrier classique ou Class Booking
          const isSlotFull =
            overlappingAppointments.length >= (input.rules.maxBookingsPerSlot || 1);
          const hasThirdPartyConflict = overlappingThirdParty.length > 0;

          if (!isSlotFull && !hasThirdPartyConflict) {
            candidateSlots.push({
              slotStart: slotStartDate.toISOString(),
              slotEnd: slotEndDate.toISOString(),
              durationMinutes: duration,
              staffMemberId: activeStaff[0]?.userId || null,
            });
          }
        }

        slotStartMin += interval;
      }
    }

    // 4. Application du filtre "Look Busy" (masque x% des créneaux de manière stable)
    let finalSlots = candidateSlots;
    if (input.rules.lookBusyPercentage > 0 && candidateSlots.length > 1) {
      const pct = Math.min(input.rules.lookBusyPercentage, 50); // Plafond sécurisé à 50%
      const filtered = candidateSlots.filter((slot) => {
        const timePart = slot.slotStart.substring(11, 16);
        const hash = hashLookBusy(visitorSeed, dateStr, timePart);
        return hash >= pct; // Conserve le créneau si hash >= pourcentage masqué
      });

      // Garantir qu'au moins 1 créneau reste visible si la journée avait des disponibilités
      finalSlots = filtered.length > 0 ? filtered : [candidateSlots[0]!];
    }

    results.push({
      date: dateStr,
      isAvailable: finalSlots.length > 0,
      slots: finalSlots,
    });

    current.setUTCDate(current.getUTCDate() + 1);
  }

  return results;
}

/**
 * Diagnostic Engine : Calcule et explique l'état de chaque créneau pour la Troubleshooting View.
 * Répond à la question essentielle de l'administrateur : "Pourquoi tel créneau est-il bloqué ou masqué ?"
 */
export function computeAvailabilityWithDiagnostics(
  input: ComputeAvailabilityInput & { targetDate: string },
): DayDiagnosticsResult {
  const now = input.now ? new Date(input.now) : new Date();
  const dateStr = input.targetDate;
  const visitorSeed = input.visitorSeed || 'syncrolum-default-seed';

  const duration =
    input.requestedDurationMinutes &&
    input.rules.durationsMinutes.includes(input.requestedDurationMinutes)
      ? input.requestedDurationMinutes
      : input.rules.durationsMinutes[0] || input.rules.meetingIntervalMinutes || 30;

  const interval = input.rules.meetingIntervalMinutes || duration;
  const preBuffer = input.rules.preBufferMinutes || 0;
  const postBuffer = input.rules.postBufferMinutes || 0;
  const minNoticeMs = (input.rules.minNoticeHours || 0) * 60 * 60 * 1000;

  const activeAppointments = (input.existingAppointments || [])
    .filter((a) => !['CANCELLED', 'NO_SHOW', 'REJECTED'].includes(a.status))
    .map((a) => ({
      ...a,
      startMs: new Date(a.startAt).getTime(),
      endMs: new Date(a.endAt).getTime(),
    }));

  const thirdPartyBusyList = (input.thirdPartyBusy || []).map((b) => ({
    ...b,
    startMs: new Date(b.start).getTime(),
    endMs: new Date(b.end).getTime(),
  }));

  const activeStaff = (input.staff || []).filter((s) => s.isActive);

  const targetDateObj = new Date(`${dateStr}T00:00:00.000Z`);
  const dayOfWeek = targetDateObj.getUTCDay();

  // Résolution des plages de travail pour le jour
  let intervals: TimeInterval[] = [];
  let isWorkDay = true;

  const override = (input.scheduleOverrides || []).find((o) => o.date === dateStr);
  if (override) {
    if (!override.isAvailable) {
      isWorkDay = false;
    } else if (override.intervals && override.intervals.length > 0) {
      intervals = override.intervals;
    }
  } else {
    const dayRule = input.scheduleDays.find((d) => d.dayOfWeek === dayOfWeek);
    if (!dayRule || !dayRule.isEnabled) {
      isWorkDay = false;
    } else {
      intervals = dayRule.intervals || [];
    }
  }

  if (!isWorkDay || intervals.length === 0) {
    return {
      date: dateStr,
      isWorkDay: false,
      workIntervals: [],
      slots: [],
      summary: { totalScanned: 0, availableCount: 0, blockedCount: 0, hiddenLookBusyCount: 0 },
    };
  }

  const dayStartMs = targetDateObj.getTime();
  const dayEndMs = dayStartMs + 24 * 60 * 60 * 1000 - 1;
  const dayAppointments = activeAppointments.filter(
    (a) => a.startMs >= dayStartMs && a.startMs <= dayEndMs,
  );

  const isDailyLimitReached =
    !!input.rules.maxBookingsPerDay && dayAppointments.length >= input.rules.maxBookingsPerDay;

  const diagnosticSlots: DiagnosticSlot[] = [];

  for (const range of intervals) {
    const rangeStartMin = timeToMinutes(range.start);
    const rangeEndMin = timeToMinutes(range.end);

    let slotStartMin = rangeStartMin;

    while (slotStartMin + duration <= rangeEndMin) {
      const slotEndMin = slotStartMin + duration;

      const slotStartDate = new Date(targetDateObj);
      slotStartDate.setUTCHours(Math.floor(slotStartMin / 60), slotStartMin % 60, 0, 0);
      const slotStartMs = slotStartDate.getTime();

      const slotEndDate = new Date(targetDateObj);
      slotEndDate.setUTCHours(Math.floor(slotEndMin / 60), slotEndMin % 60, 0, 0);
      const slotEndMs = slotEndDate.getTime();

      const timeLabel = `${minutesToTime(slotStartMin)} - ${minutesToTime(slotEndMin)}`;

      // 1. Plafond journalier
      if (isDailyLimitReached) {
        diagnosticSlots.push({
          slotStart: slotStartDate.toISOString(),
          slotEnd: slotEndDate.toISOString(),
          timeLabel,
          status: 'BLOCKED_DAILY_LIMIT',
          reason: `Plafond journalier de ${input.rules.maxBookingsPerDay} réservations atteint sur cette date.`,
        });
        slotStartMin += interval;
        continue;
      }

      // 2. Préavis minimum
      if (slotStartMs < now.getTime() + minNoticeMs) {
        diagnosticSlots.push({
          slotStart: slotStartDate.toISOString(),
          slotEnd: slotEndDate.toISOString(),
          timeLabel,
          status: 'BLOCKED_MIN_NOTICE',
          reason: `Préavis insuffisant (moins de ${input.rules.minNoticeHours}h entre maintenant et le créneau).`,
        });
        slotStartMin += interval;
        continue;
      }

      // 3. Collision avec RDV existants (direct ou buffer)
      const directCollisions = activeAppointments.filter(
        (a) => a.startMs < slotEndMs && a.endMs > slotStartMs,
      );

      const bufferedStartMs = slotStartMs - preBuffer * 60 * 1000;
      const bufferedEndMs = slotEndMs + postBuffer * 60 * 1000;

      const bufferCollisions = activeAppointments.filter(
        (a) =>
          a.startMs < bufferedEndMs &&
          a.endMs > bufferedStartMs &&
          !directCollisions.some((dc) => dc.id === a.id),
      );

      // 4. Calendriers tiers (Google/Outlook)
      const thirdPartyCollisions = thirdPartyBusyList.filter(
        (b) => b.startMs < bufferedEndMs && b.endMs > bufferedStartMs,
      );

      // 5. Test selon type de calendrier
      if (input.rules.type === 'ROUND_ROBIN' && activeStaff.length > 0) {
        const availableStaff = activeStaff.filter((staff) => {
          const directConflict = directCollisions.some(
            (a) => a.assignedToUserId === staff.userId || a.staffMemberId === staff.userId,
          );
          const bufferConflict = bufferCollisions.some(
            (a) => a.assignedToUserId === staff.userId || a.staffMemberId === staff.userId,
          );
          const tpConflict = thirdPartyCollisions.some((b) => b.userId === staff.userId);
          return !directConflict && !bufferConflict && !tpConflict;
        });

        if (availableStaff.length === 0) {
          diagnosticSlots.push({
            slotStart: slotStartDate.toISOString(),
            slotEnd: slotEndDate.toISOString(),
            timeLabel,
            status: 'BLOCKED_NO_STAFF_AVAILABLE',
            reason: `Tous les collaborateurs affectés (${activeStaff.length}) ont un conflit horaire ou buffer.`,
          });
          slotStartMin += interval;
          continue;
        }
      } else {
        // Calendrier classique ou Class Booking
        if (directCollisions.length >= (input.rules.maxBookingsPerSlot || 1)) {
          const isClass = (input.rules.maxBookingsPerSlot || 1) > 1;
          diagnosticSlots.push({
            slotStart: slotStartDate.toISOString(),
            slotEnd: slotEndDate.toISOString(),
            timeLabel,
            status: isClass ? 'BLOCKED_SLOT_CAPACITY' : 'BLOCKED_APPOINTMENT_COLLISION',
            reason: isClass
              ? `Capacité de groupe atteinte (${directCollisions.length}/${input.rules.maxBookingsPerSlot} inscrits).`
              : `Rendez-vous déjà planifié sur ce créneau.`,
            attendeesCount: directCollisions.length,
            maxCapacity: input.rules.maxBookingsPerSlot || 1,
          });
          slotStartMin += interval;
          continue;
        }

        if (bufferCollisions.length > 0) {
          diagnosticSlots.push({
            slotStart: slotStartDate.toISOString(),
            slotEnd: slotEndDate.toISOString(),
            timeLabel,
            status: 'BLOCKED_BUFFER_COLLISION',
            reason: `Conflit avec temps de battement tampon (Pré: ${preBuffer} min, Post: ${postBuffer} min).`,
          });
          slotStartMin += interval;
          continue;
        }

        if (thirdPartyCollisions.length > 0) {
          diagnosticSlots.push({
            slotStart: slotStartDate.toISOString(),
            slotEnd: slotEndDate.toISOString(),
            timeLabel,
            status: 'BLOCKED_THIRD_PARTY_BUSY',
            reason: `Événement occupé détecté sur le calendrier synchronisé (Google Calendar / Outlook).`,
          });
          slotStartMin += interval;
          continue;
        }
      }

      // 6. Test Look Busy
      const pct = Math.min(input.rules.lookBusyPercentage || 0, 50);
      const timePart = slotStartDate.toISOString().substring(11, 16);
      const isHiddenByLookBusy = pct > 0 && hashLookBusy(visitorSeed, dateStr, timePart) < pct;

      if (isHiddenByLookBusy) {
        diagnosticSlots.push({
          slotStart: slotStartDate.toISOString(),
          slotEnd: slotEndDate.toISOString(),
          timeLabel,
          status: 'HIDDEN_LOOK_BUSY',
          reason: `Créneau disponible techniquement mais masqué délibérément par le filtre Look Busy (${pct}%) pour simuler un agenda rempli.`,
          staffMemberId: activeStaff[0]?.userId || null,
        });
      } else {
        diagnosticSlots.push({
          slotStart: slotStartDate.toISOString(),
          slotEnd: slotEndDate.toISOString(),
          timeLabel,
          status: 'AVAILABLE',
          reason: `Créneau parfaitement disponible à la réservation.`,
          staffMemberId: activeStaff[0]?.userId || null,
        });
      }

      slotStartMin += interval;
    }
  }

  const availableCount = diagnosticSlots.filter((s) => s.status === 'AVAILABLE').length;
  const hiddenLookBusyCount = diagnosticSlots.filter((s) => s.status === 'HIDDEN_LOOK_BUSY').length;
  const blockedCount = diagnosticSlots.length - availableCount - hiddenLookBusyCount;

  return {
    date: dateStr,
    isWorkDay: true,
    workIntervals: intervals,
    slots: diagnosticSlots,
    summary: {
      totalScanned: diagnosticSlots.length,
      availableCount,
      blockedCount,
      hiddenLookBusyCount,
    },
  };
}
