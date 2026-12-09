export const runtime = 'nodejs';

// GET /api/syncrolum/webinars/upcoming — lists upcoming MLM webinars for
// the caller's active organization. Derives the list from the generic
// `Campaign` table using the convention `channel = 'WEBINAR'` (DRAFT or
// SCHEDULED, `scheduledAt` in the future). No dedicated Webinar table
// yet — the client falls back to a curated 3-webinar demo until the
// org creates its first WEBINAR campaign.
//
// Multi-tenant safety: requireUserAndOrg (needCsrf:false on GET).

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';

export interface UpcomingWebinarDTO {
  id: string;
  title: string;
  subtitle: string;
  scheduledAt: string; // ISO8601
  weekday: string; // "Mercredi 11 déc."
  time: string; // "19:30 GMT"
  confirmed: number;
  capacity: number;
  status: 'DRAFT' | 'SCHEDULED';
  channel: string;
}

export interface WebinarsUpcomingResponse {
  ok: true;
  upcoming: UpcomingWebinarDTO[];
  kpis: {
    weekCount: number;
    totalConfirmed: number;
    averageConfirmed: number;
    liveCount: number;
  };
}

const WEEKDAYS_FR = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

const MONTHS_FR_SHORT = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

function formatWeekday(d: Date): string {
  const day = WEEKDAYS_FR[d.getDay()] ?? '';
  const num = d.getDate();
  const month = MONTHS_FR_SHORT[d.getMonth()] ?? '';
  return `${day} ${num} ${month}`;
}

function formatTimeGmt(d: Date): string {
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm} GMT`;
}

/** Extract a numeric registered count from the Campaign.segment JSON. */
function readConfirmed(segment: unknown): number {
  if (segment && typeof segment === 'object') {
    const seg = segment as Record<string, unknown>;
    const raw = seg.registered ?? seg.confirmed ?? seg.count;
    if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
      return Math.floor(raw);
    }
  }
  return 0;
}

/** Extract capacity from Campaign.segment or fall back to a safe default. */
function readCapacity(segment: unknown, confirmed: number): number {
  if (segment && typeof segment === 'object') {
    const seg = segment as Record<string, unknown>;
    const raw = seg.capacity;
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
      return Math.floor(raw);
    }
  }
  // Default to at least 150, or 1.5x confirmed, whichever is higher.
  return Math.max(150, Math.ceil(confirmed * 1.5));
}

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const now = new Date();

    const campaigns = await prisma.campaign.findMany({
      where: {
        organizationId: auth.organizationId,
        channel: 'WEBINAR',
        status: { in: ['DRAFT', 'SCHEDULED'] },
        scheduledAt: { gte: now },
      },
      select: {
        id: true,
        name: true,
        subject: true,
        content: true,
        scheduledAt: true,
        status: true,
        segment: true,
        channel: true,
      },
      orderBy: { scheduledAt: 'asc' },
      take: 10,
    });

    const upcoming: UpcomingWebinarDTO[] = campaigns.map((c) => {
      const confirmed = readConfirmed(c.segment);
      const capacity = readCapacity(c.segment, confirmed);
      // scheduledAt is guaranteed by the where clause (gte: now).
      const scheduledAt = c.scheduledAt as Date;
      return {
        id: c.id,
        title: c.name,
        subtitle: c.subject ?? c.content?.slice(0, 80) ?? '',
        scheduledAt: scheduledAt.toISOString(),
        weekday: formatWeekday(scheduledAt),
        time: formatTimeGmt(scheduledAt),
        confirmed,
        capacity,
        status: c.status as UpcomingWebinarDTO['status'],
        channel: c.channel,
      };
    });

    // Live count: within a 2-hour future window from now.
    const twoHoursMs = 2 * 60 * 60 * 1000;
    const liveCount = upcoming.filter((w) => {
      const dt = new Date(w.scheduledAt).getTime();
      return dt - now.getTime() <= twoHoursMs;
    }).length;

    const totalConfirmed = upcoming.reduce((sum, w) => sum + w.confirmed, 0);
    const averageConfirmed = upcoming.length > 0 ? Math.round(totalConfirmed / upcoming.length) : 0;

    const body: WebinarsUpcomingResponse = {
      ok: true,
      upcoming,
      kpis: {
        weekCount: upcoming.length,
        totalConfirmed,
        averageConfirmed,
        liveCount,
      },
    };
    return NextResponse.json(body);
  });
}
