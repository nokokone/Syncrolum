/* eslint-disable @typescript-eslint/no-explicit-any */
// Mock/WIP route — `any` typings are intentional until the Prisma model lands.
import { NextRequest, NextResponse } from 'next/server';
import { prisma as basePrisma } from '@/lib/prisma';
import { invalidateCacheKeys, readCache, writeCache } from '@/lib/upstashCache';
import { INTELLIGENCE_CACHE_KEYS, INTELLIGENCE_CACHE_TTL_SECONDS } from '@/lib/upstashCache';
import { INITIAL_ALERT_RULES, INITIAL_TRACKED_TOPICS } from '@/data/socialPlannerMockData';

export const runtime = 'nodejs';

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
  try {
    const workspaceId = req.nextUrl.searchParams.get('workspaceId') || undefined;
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
        console.warn('TrackedTopic/AlertRule DB findMany fallback:', dbErr);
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
    console.error('GET /api/social/intelligence-and-alerts error:', error);
    return NextResponse.json(
      { error: 'Erreur lors du chargement de la veille et des alertes.' },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const workspaceId = String(body.workspaceId ?? '').trim();
    const keyword = String(body.keyword ?? '').trim();

    if (!workspaceId || !keyword) {
      return NextResponse.json({ error: 'workspaceId et mot-clé requis.' }, { status: 400 });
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
        console.warn('TrackedTopic DB create fallback:', dbErr);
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
    console.error('POST /api/social/intelligence-and-alerts error:', error);
    return NextResponse.json({ error: 'Erreur lors de l’ajout du sujet.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const id = String(body.id ?? '').trim();

    if (!id) {
      return NextResponse.json({ error: 'ID d’alerte requis.' }, { status: 400 });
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
        console.warn('AlertRule DB update fallback:', dbErr);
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
    console.error('PATCH /api/social/intelligence-and-alerts error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour de l’alerte.' },
      { status: 500 },
    );
  }
}
