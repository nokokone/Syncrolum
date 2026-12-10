export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireMlmUserAndOrg, jsonError } from '../_helpers';

export type NetworkStage = 'NEW_CONTACT' | 'IN_DISCUSSION' | 'WEBINAR_BOOKED' | 'AMBASSADOR_CLOSED';

export const NETWORK_STAGES: readonly NetworkStage[] = [
  'NEW_CONTACT',
  'IN_DISCUSSION',
  'WEBINAR_BOOKED',
  'AMBASSADOR_CLOSED',
] as const;

export interface LeadResponse {
  id: string;
  name: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string;
  city: string;
  stage: NetworkStage;
  tags: string[];
  scoreIa: number;
  potentialFcfa: number;
  preferredChannel: 'whatsapp' | 'phone';
  lastInteraction: string;
  mlmRole: string;
  updatedAt: string;
}

function extractStage(customFields: unknown): NetworkStage {
  if (customFields && typeof customFields === 'object' && 'networkStage' in customFields) {
    const raw = (customFields as Record<string, unknown>).networkStage;
    if (typeof raw === 'string' && (NETWORK_STAGES as readonly string[]).includes(raw)) {
      return raw as NetworkStage;
    }
  }
  return 'NEW_CONTACT';
}

function extractCity(customFields: unknown): string {
  if (customFields && typeof customFields === 'object' && 'city' in customFields) {
    const raw = (customFields as Record<string, unknown>).city;
    if (typeof raw === 'string') return raw;
  }
  return '—';
}

function extractScore(customFields: unknown): number {
  if (customFields && typeof customFields === 'object' && 'scoreIa' in customFields) {
    const raw = (customFields as Record<string, unknown>).scoreIa;
    if (typeof raw === 'number' && raw >= 0 && raw <= 100) return raw;
  }
  return 50;
}

function extractPotential(customFields: unknown): number {
  if (customFields && typeof customFields === 'object' && 'potentialFcfa' in customFields) {
    const raw = (customFields as Record<string, unknown>).potentialFcfa;
    if (typeof raw === 'number' && raw >= 0) return raw;
  }
  return 0;
}

export function toLeadResponse(c: {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  mlmRole: string;
  tags: string[];
  customFields: unknown;
  updatedAt: Date;
  notes: string | null;
}): LeadResponse {
  const name =
    [c.firstName, c.lastName].filter(Boolean).join(' ') || c.email || 'Prospect sans nom';
  return {
    id: c.id,
    name,
    firstName: c.firstName,
    lastName: c.lastName,
    email: c.email,
    phone: c.phone ?? '',
    city: extractCity(c.customFields),
    stage: extractStage(c.customFields),
    tags: c.tags,
    scoreIa: extractScore(c.customFields),
    potentialFcfa: extractPotential(c.customFields),
    preferredChannel: 'whatsapp',
    lastInteraction: c.notes?.slice(0, 160) ?? 'Pas encore d’interaction',
    mlmRole: c.mlmRole,
    updatedAt: c.updatedAt.toISOString(),
  };
}

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const search = url.searchParams.get('search')?.trim() || null;
    const stageParam = url.searchParams.get('stage')?.trim() || null;
    const stage =
      stageParam && (NETWORK_STAGES as readonly string[]).includes(stageParam)
        ? (stageParam as NetworkStage)
        : null;

    const contacts = await prisma.contact.findMany({
      where: {
        organizationId: auth.organizationId,
        deletedAt: null,
        mlmRole: { in: ['PROSPECT', 'FILLEUL', 'ACTIF', 'LEADER'] },
        ...(search
          ? {
              OR: [
                { firstName: { contains: search, mode: 'insensitive' } },
                { lastName: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        mlmRole: true,
        tags: true,
        customFields: true,
        notes: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: 'desc' },
      take: 200,
    });

    const all = contacts.map(toLeadResponse);
    const filtered = stage ? all.filter((l) => l.stage === stage) : all;

    return NextResponse.json({
      ok: true,
      leads: filtered,
      totalCount: filtered.length,
    });
  });
}

const CreateLeadSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().min(6).max(30).optional(),
  city: z.string().trim().max(80).optional(),
  stage: z.enum(['NEW_CONTACT', 'IN_DISCUSSION', 'WEBINAR_BOOKED', 'AMBASSADOR_CLOSED']).optional(),
  tags: z.array(z.string().trim().max(40)).max(10).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateLeadSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const data = parsed.data;

    const stage: NetworkStage = data.stage ?? 'NEW_CONTACT';
    const mlmRole = stage === 'AMBASSADOR_CLOSED' ? 'ACTIF' : 'PROSPECT';

    const customFields: Prisma.InputJsonValue = {
      networkStage: stage,
      ...(data.city ? { city: data.city } : {}),
    };

    const contact = await prisma.contact.create({
      data: {
        organizationId: auth.organizationId,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email ?? null,
        phone: data.phone ?? null,
        mlmRole,
        tags: data.tags ?? [],
        notes: data.notes ?? null,
        customFields,
        source: 'mlm-kanban',
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        mlmRole: true,
        tags: true,
        customFields: true,
        notes: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ ok: true, lead: toLeadResponse(contact) });
  });
}
