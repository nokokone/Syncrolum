// Server-side helpers for the public booking flow. Pure functions - no DB
// access here; callers inject the settings + the already-booked appointments
// for the day being asked about.
//
// Slots are computed in the organization's declared timezone, which is read
// from the BookingSettings row. We produce slots as absolute UTC Date objects
// so the API never has to care about the viewer's own clock skew.

import 'server-only';

export type WeeklyDay = { open: string; close: string; enabled: boolean };
export type Weekly = {
  monday: WeeklyDay;
  tuesday: WeeklyDay;
  wednesday: WeeklyDay;
  thursday: WeeklyDay;
  friday: WeeklyDay;
  saturday: WeeklyDay;
  sunday: WeeklyDay;
};

export const DEFAULT_WEEKLY: Weekly = {
  monday: { open: '09:00', close: '17:00', enabled: true },
  tuesday: { open: '09:00', close: '17:00', enabled: true },
  wednesday: { open: '09:00', close: '17:00', enabled: true },
  thursday: { open: '09:00', close: '17:00', enabled: true },
  friday: { open: '09:00', close: '17:00', enabled: true },
  saturday: { open: '09:00', close: '13:00', enabled: false },
  sunday: { open: '09:00', close: '13:00', enabled: false },
};

export type BookingConfig = {
  enabled: boolean;
  pageTitle: string | null;
  pageDescription: string | null;
  slotMinutes: number;
  bufferMinutes: number;
  maxDaysAhead: number;
  minHoursNotice: number;
  timezone: string;
  weekly: Weekly;
};

export const DEFAULT_CONFIG: BookingConfig = {
  enabled: true,
  pageTitle: null,
  pageDescription: null,
  slotMinutes: 30,
  bufferMinutes: 0,
  maxDaysAhead: 14,
  minHoursNotice: 2,
  timezone: 'Africa/Dakar',
  weekly: DEFAULT_WEEKLY,
};

type DayKey = keyof Weekly;
const WEEK_ORDER: DayKey[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

// Given a "YYYY-MM-DD" date (interpreted in `tz`) and a "HH:MM" time (also
// in `tz`), produce the absolute UTC Date. We derive the offset by sampling
// the target date at noon and comparing the Intl output - avoids a dep on
// luxon/date-fns-tz.
function zonedTimeToUtc(dateStr: string, timeStr: string, tz: string): Date {
  const [yStr, mStr, dStr] = dateStr.split('-');
  const [hStr, minStr] = timeStr.split(':');
  const y = Number(yStr);
  const mo = Number(mStr);
  const d = Number(dStr);
  const h = Number(hStr);
  const min = Number(minStr);
  if (![y, mo, d, h, min].every(Number.isFinite)) {
    throw new Error(`Invalid date/time ${dateStr} ${timeStr}`);
  }
  // Start with the naive UTC guess, then correct by the tz offset at that
  // moment. For a historical/future ambiguous DST point we accept one of
  // the two values; appointment booking rounds to multiples of 5-60 min so
  // the fallback bias is harmless.
  const naive = Date.UTC(y, mo - 1, d, h, min, 0);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(naive));
  const map: Record<string, string> = {};
  for (const p of parts) if (p.type !== 'literal') map[p.type] = p.value;
  const asIfInTz = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    Number(map.hour === '24' ? '00' : map.hour),
    Number(map.minute),
    0,
  );
  const offset = asIfInTz - naive;
  return new Date(naive - offset);
}

// Returns the YYYY-MM-DD "today" in the given timezone (local calendar date).
export function todayInTimezone(tz: string, now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const map: Record<string, string> = {};
  for (const p of parts) if (p.type !== 'literal') map[p.type] = p.value;
  return `${map.year}-${map.month}-${map.day}`;
}

export function addDaysISO(dateStr: string, days: number): string {
  const [yStr, mStr, dStr] = dateStr.split('-');
  const d = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, Number(dStr) + days));
  const y2 = d.getUTCFullYear();
  const m2 = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${y2}-${m2}-${dd}`;
}

function dayKeyForDate(dateStr: string, tz: string): DayKey {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    weekday: 'short',
  }).formatToParts(zonedTimeToUtc(dateStr, '12:00', tz));
  const map: Record<string, string> = {};
  for (const p of parts) if (p.type !== 'literal') map[p.type] = p.value;
  const idx = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(map.weekday ?? '');
  return WEEK_ORDER[idx] ?? 'monday';
}

function parseHM(hm: string): { h: number; m: number } | null {
  const parts = hm.split(':').map(Number);
  const h = parts[0];
  const m = parts[1];
  if (h === undefined || m === undefined || !Number.isFinite(h) || !Number.isFinite(m)) return null;
  return { h, m };
}

export type Slot = { startUtcIso: string; endUtcIso: string; label: string };

/**
 * Compute bookable slots for one YYYY-MM-DD day in `cfg.timezone`.
 * `blocked` is the list of {startUtc, endUtc} already-booked appointments
 * (any range that intersects the day); any computed slot whose
 * [start,end+bufferMinutes) overlaps one of these is omitted.
 * `nowUtc` and `minHoursNotice` enforce the "cannot book right now" rule.
 */
export function computeSlotsForDay(
  dateStr: string,
  cfg: BookingConfig,
  blocked: Array<{ startUtcIso: string; endUtcIso: string }>,
  nowUtc: Date = new Date(),
): Slot[] {
  const key = dayKeyForDate(dateStr, cfg.timezone);
  const day = cfg.weekly[key];
  if (!day?.enabled) return [];
  const open = parseHM(day.open);
  const close = parseHM(day.close);
  if (!open || !close) return [];
  const noticeMs = cfg.minHoursNotice * 60 * 60 * 1000;
  const bufferMs = cfg.bufferMinutes * 60 * 1000;
  const slotMs = cfg.slotMinutes * 60 * 1000;

  const slots: Slot[] = [];
  let hour = open.h;
  let minute = open.m;
  while (true) {
    const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    const start = zonedTimeToUtc(dateStr, timeStr, cfg.timezone);
    const end = new Date(start.getTime() + slotMs);
    // Stop when the slot would extend past closing time.
    const closeStr = `${String(close.h).padStart(2, '0')}:${String(close.m).padStart(2, '0')}`;
    const closeUtc = zonedTimeToUtc(dateStr, closeStr, cfg.timezone);
    if (end.getTime() > closeUtc.getTime()) break;

    // Enforce lead time.
    if (start.getTime() - nowUtc.getTime() < noticeMs) {
      // Skip but keep walking.
    } else {
      const slotEndWithBuffer = end.getTime() + bufferMs;
      const overlaps = blocked.some((b) => {
        const bs = new Date(b.startUtcIso).getTime();
        const be = new Date(b.endUtcIso).getTime();
        return bs < slotEndWithBuffer && be > start.getTime();
      });
      if (!overlaps) {
        const label = new Intl.DateTimeFormat('fr-FR', {
          timeZone: cfg.timezone,
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(start);
        slots.push({
          startUtcIso: start.toISOString(),
          endUtcIso: end.toISOString(),
          label,
        });
      }
    }

    minute += cfg.slotMinutes;
    while (minute >= 60) {
      hour += 1;
      minute -= 60;
    }
    if (hour >= 24) break;
  }
  return slots;
}

export function mergeConfig(
  row: {
    enabled: boolean;
    pageTitle: string | null;
    pageDescription: string | null;
    slotMinutes: number;
    bufferMinutes: number;
    maxDaysAhead: number;
    minHoursNotice: number;
    timezone: string;
    weekly: unknown;
  } | null,
): BookingConfig {
  if (!row) return DEFAULT_CONFIG;
  const weekly = (row.weekly as Weekly) ?? DEFAULT_WEEKLY;
  return {
    enabled: row.enabled,
    pageTitle: row.pageTitle,
    pageDescription: row.pageDescription,
    slotMinutes: row.slotMinutes,
    bufferMinutes: row.bufferMinutes,
    maxDaysAhead: row.maxDaysAhead,
    minHoursNotice: row.minHoursNotice,
    timezone: row.timezone,
    weekly,
  };
}
