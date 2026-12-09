/* eslint-disable @typescript-eslint/no-explicit-any */
// Mock/WIP route — `any` typings are intentional until the Prisma model lands.
import { NextRequest, NextResponse } from 'next/server';
import { prisma as basePrisma } from '@/lib/prisma';
import { invalidateCacheKeys, readCache, writeCache } from '@/lib/upstashCache';
import { INTELLIGENCE_CACHE_KEYS, INTELLIGENCE_CACHE_TTL_SECONDS } from '@/lib/upstashCache';
import { INITIAL_ALERT_RULES, INITIAL_TRACKED_TOPICS } from '@/data/socialPlannerMockData';
import { requireUserAndOrg, userHasOrgAccess } from '@/app/api/syncrolum/_helpers';
import { createLogger } from '@/lib/server/logger';
const log = createLogger();

export const runtime = 'nodejs';

/**
 * Fix E-02 (voir .planning/AUDIT_SECURITE.md) : avant correction, l'ancien
 * `workspaceId` lu depuis la query string ouvrait un IDOR complet (tout
 * visiteur pouvait énumérer / modifier le social-listening d'une autre
 * organisation). Désormais :
 *   - GET passe par requireUserAndOrg (needCsrf:false)
 *   - POST/PATCH ajoutent la vérification CSRF
 *   - si un workspaceId explicite est fourni, userHasOrgAccess le valide
 *   - sinon on retombe sur l'organisation active de l'utilisateur
 */
async function resolveWorkspaceId(
  req: NextRequest,
  { needCsrf }: { needCsrf: boolean },
): Promise<{ userId: string; workspaceId: string } | NextResponse> {
  const auth = await requireUserAndOrg(req, { needCsrf });
  if (auth instanceof NextResponse) return auth;
  const explicit = req.nextUrl.searchParams.get('workspaceId')?.trim() || undefined;
  if (explicit && explicit !== auth.organizationId) {
    if (!(await userHasOrgAccess(auth.userId, explicit))) {
      return NextResponse.json(
        { error: 'FORBIDDEN', message: 'Accès non autorisé à cette organisation.' },
        { status: 403 },
      );
    }
    return { userId: auth.userId, workspaceId: explicit };
  }
  return { userId: auth.userId, workspaceId: auth.organizationId };
}

const prisma = basePrisma as any;

interface IntelligencePayload {
  topics: unknown[];
  alerts: unknown[];
}

const inMemoryTopics: any[] = INITIAL_TRACKED_TOPICS.map((t, idx) => ({
  id: t.id,
  workspaceId: 'SUB-8821',
  keyword: t.keyword,
  networks: t.networks,
  createdBy: t.createdBy,
  createdDate: t.createdDate,
  trendScore: t.trendScore,
  createdAt: new Date(Date.now() - idx * 7200000),
}));

let inMemoryAlerts: any[] = INITIAL_ALERT_RULES.map((a, idx) => ({
  id: a.id,
  workspaceId: 'SUB-8821',
  name: a.name,
  watchedMetricsLabel: a.watchedMetricsLabel,
  sensitivity: a.sensitivity,
  frequency: a.frequency,
  recipients: a.recipients,
  previewHeadline: a.previewHeadline,
  previewMetricValue: a.previewMetricValue,
  previewDelta: a.previewDelta,
  previewDriver: a.previewDriver,
  previewQuote: a.previewQuote,
  active: a.active,
  updatedAt: new Date(Date.now() - idx * 3600000),
}));

export async function GET(req: NextRequest) {
  const resolved = await resolveWorkspaceId(req, { needCsrf: false });
  if (resolved instanceof NextResponse) return resolved;
  const { workspaceId } = resolved;
  try {
    const cacheKey = INTELLIGENCE_CACHE_KEYS.intelligenceAndAlerts(workspaceId);

    const cached = await readCache<IntelligencePayload>(cacheKey);
    if (cached) {
      return NextResponse.json({
        topics: cached.topics,
        alerts: cached.alerts,
        cached: true,
      });
    }

    let topics: any[] = [];
    let alerts: any[] = [];

    if (prisma.trackedTopic?.findMany && prisma.alertRule?.findMany) {
      try {
        const [dbTopics, dbAlerts] = await Promise.all([
          prisma.trackedTopic.findMany({
            where: workspaceId ? { workspaceId } : undefined,
            orderBy: { createdAt: 'desc' },
          }),
          prisma.alertRule.findMany({
            where: workspaceId ? { workspaceId } : undefined,
            orderBy: { updatedAt: 'desc' },
          }),
        ]);
        topics = dbTopics || [];
        alerts = dbAlerts || [];
      } catch (dbErr) {
        log.warn('TrackedTopic/AlertRule DB findMany fallback:', { dbErr: dbErr });
      }
    }

    if (topics.length === 0 && alerts.length === 0) {
      topics = workspaceId
        ? inMemoryTopics.filter((t) => t.workspaceId === workspaceId)
        : inMemoryTopics;
      alerts = workspaceId
        ? inMemoryAlerts.filter((a) => a.workspaceId === workspaceId)
        : inMemoryAlerts;
    }

    await writeCache<IntelligencePayload>(
      cacheKey,
      { topics, alerts },
      INTELLIGENCE_CACHE_TTL_SECONDS.intelligenceAndAlerts,
    );

    return NextResponse.json({ topics, alerts, cached: false });
  } catch (error) {
    log.error('GET /api/social/intelligence-and-alerts error:', { err: error });
    return NextResponse.json(
      { error: 'Erreur lors du chargement de la veille et des alertes.' },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const bodyWorkspaceId =
      typeof (body as { workspaceId?: unknown }).workspaceId === 'string'
        ? (body as { workspaceId: string }).workspaceId.trim() || undefined
        : undefined;
    const keyword = String((body as { keyword?: unknown }).keyword ?? '').trim();

    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    let workspaceId = auth.organizationId;
    if (bodyWorkspaceId && bodyWorkspaceId !== auth.organizationId) {
      if (!(await userHasOrgAccess(auth.userId, bodyWorkspaceId))) {
        return NextResponse.json(
          { error: 'FORBIDDEN', message: 'Accès non autorisé à cette organisation.' },
          { status: 403 },
        );
      }
      workspaceId = bodyWorkspaceId;
    }

    if (!keyword) {
      return NextResponse.json({ error: 'Mot-clé requis.' }, { status: 400 });
    }

    let topic: any = null;
    if (prisma.trackedTopic?.create) {
      try {
        topic = await prisma.trackedTopic.create({
          data: {
            workspaceId,
            keyword,
            networks: Array.isArray(body.networks) ? body.networks : ['FB', 'IG', 'LI', 'X'],
            createdBy: String(body.createdBy ?? 'Koné Noko'),
            createdDate: String(body.createdDate ?? '27 Nov. 2026'),
            trendScore: String(body.trendScore ?? 'Nouveau suivi'),
          },
        });
      } catch (dbErr) {
        log.warn('TrackedTopic DB create fallback:', { dbErr: dbErr });
      }
    }

    if (!topic) {
      topic = {
        id: `topic-${Date.now()}`,
        workspaceId,
        keyword,
        networks: Array.isArray(body.networks) ? body.networks : ['FB', 'IG', 'LI', 'X'],
        createdBy: String(body.createdBy ?? 'Koné Noko'),
        createdDate: String(body.createdDate ?? '27 Nov. 2026'),
        trendScore: String(body.trendScore ?? 'Nouveau suivi'),
        createdAt: new Date(),
      };
      inMemoryTopics.unshift(topic);
    }

    await invalidateCacheKeys([
      INTELLIGENCE_CACHE_KEYS.intelligenceAndAlerts(workspaceId),
      INTELLIGENCE_CACHE_KEYS.intelligenceAndAlerts(undefined),
    ]);

    return NextResponse.json({ topic }, { status: 201 });
  } catch (error) {
    log.error('POST /api/social/intelligence-and-alerts error:', { err: error });
    return NextResponse.json({ error: 'Erreur lors de l’ajout du sujet.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => ({}));
    const id = String((body as { id?: unknown }).id ?? '').trim();

    if (!id) {
      return NextResponse.json({ error: 'ID d’alerte requis.' }, { status: 400 });
    }

    let existing: any = null;
    if (prisma.alertRule?.findUnique) {
      try {
        existing = await prisma.alertRule.findUnique({ where: { id } });
      } catch (dbErr) {
        log.warn('AlertRule DB findUnique fallback:', { dbErr: dbErr });
      }
    }
    if (!existing) {
      existing = inMemoryAlerts.find((a) => a.id === id) ?? null;
    }
    if (!existing) {
      return NextResponse.json({ error: 'Alerte introuvable.' }, { status: 404 });
    }
    const alertWorkspaceId = String(existing.workspaceId ?? '');
    if (alertWorkspaceId && alertWorkspaceId !== auth.organizationId) {
      if (!(await userHasOrgAccess(auth.userId, alertWorkspaceId))) {
        return NextResponse.json({ error: 'Alerte introuvable.' }, { status: 404 });
      }
    }

    let alert: any = null;
    if (prisma.alertRule?.update) {
      try {
        alert = await prisma.alertRule.update({
          where: { id },
          data: {
            ...(typeof body.name === 'string' ? { name: body.name.trim() } : {}),
            ...(typeof body.recipients === 'string' ? { recipients: body.recipients.trim() } : {}),
            ...(body.sensitivity ? { sensitivity: body.sensitivity } : {}),
            ...(body.frequency ? { frequency: body.frequency } : {}),
            ...(typeof body.active === 'boolean' ? { active: body.active } : {}),
          },
        });
      } catch (dbErr) {
        log.warn('AlertRule DB update fallback:', { dbErr: dbErr });
      }
    }

    if (!alert) {
      let found = false;
      inMemoryAlerts = inMemoryAlerts.map((a) => {
        if (a.id !== id) return a;
        found = true;
        return {
          ...a,
          ...(typeof body.name === 'string' ? { name: body.name.trim() } : {}),
          ...(typeof body.recipients === 'string' ? { recipients: body.recipients.trim() } : {}),
          ...(body.sensitivity ? { sensitivity: body.sensitivity } : {}),
          ...(body.frequency ? { frequency: body.frequency } : {}),
          ...(typeof body.active === 'boolean' ? { active: body.active } : {}),
          updatedAt: new Date(),
        };
      });

      alert = inMemoryAlerts.find((a) => a.id === id);
      if (!found || !alert) {
        return NextResponse.json({ error: 'Alerte introuvable.' }, { status: 404 });
      }
    }

    const workspaceId = alert?.workspaceId ?? 'SUB-8821';
    await invalidateCacheKeys([
      INTELLIGENCE_CACHE_KEYS.intelligenceAndAlerts(workspaceId),
      INTELLIGENCE_CACHE_KEYS.intelligenceAndAlerts(undefined),
    ]);

    return NextResponse.json({ alert });
  } catch (error) {
    log.error('PATCH /api/social/intelligence-and-alerts error:', { err: error });
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour de l’alerte.' },
      { status: 500 },
    );
  }
}
