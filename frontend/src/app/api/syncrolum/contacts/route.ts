// GET  /api/syncrolum/contacts?search=&limit=&cursor=   — list contacts
// POST /api/syncrolum/contacts                          — create contact
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';
import { fireAutomations } from '@/lib/syncrolum/automations';
import { buildContactWhereClause } from '@/lib/syncrolum/filters/query-builder';

const CreateBody = z.object({
  firstName: z.string().trim().max(120).optional().nullable(),
  lastName: z.string().trim().max(120).optional().nullable(),
  email: z.string().trim().toLowerCase().email().max(200).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  company: z.string().trim().max(200).optional().nullable(),
  jobTitle: z.string().trim().max(200).optional().nullable(),
  stage: z.enum(['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED']).optional(),
  mlmRole: z.enum(['PROSPECT', 'FILLEUL', 'ACTIF', 'LEADER']).optional(),
  sponsorId: z.string().nullable().optional(),
  notes: z.string().max(5000).optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const search = url.searchParams.get('search')?.trim() ?? '';
    const limit = Math.min(Number(url.searchParams.get('limit') ?? 50), 200);
    const smartListId =
      url.searchParams.get('smartListId')?.trim() || url.searchParams.get('listId')?.trim() || '';

    let baseWhere: Prisma.ContactWhereInput = { organizationId: auth.organizationId };
    let activeSmartList: { id: string; name: string } | null = null;

    if (smartListId) {
      const sl = await prisma.smartList.findFirst({
        where: { id: smartListId, organizationId: auth.organizationId },
        select: { id: true, name: true, rulesJson: true },
      });
      if (sl) {
        activeSmartList = { id: sl.id, name: sl.name };
        baseWhere = buildContactWhereClause(sl.rulesJson, auth.organizationId);
      }
    }

    const where: Prisma.ContactWhereInput = {
      ...baseWhere,
      ...(search
        ? {
            AND: [
              ...(baseWhere.AND
                ? Array.isArray(baseWhere.AND)
                  ? baseWhere.AND
                  : [baseWhere.AND]
                : []),
              {
                OR: [
                  { firstName: { contains: search, mode: 'insensitive' as const } },
                  { lastName: { contains: search, mode: 'insensitive' as const } },
                  { email: { contains: search, mode: 'insensitive' as const } },
                  { company: { contains: search, mode: 'insensitive' as const } },
                ],
              },
            ],
          }
        : {}),
    };

    const items = await prisma.contact.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return NextResponse.json({ items, count: items.length, smartList: activeSmartList });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const d = parsed.data;

    if (!d.firstName && !d.lastName && !d.email && !d.phone && !d.company) {
      return jsonError('EMPTY_CONTACT', 400, 'Au moins un champ est requis.');
    }

    try {
      const contact = await prisma.contact.create({
        data: {
          organizationId: auth.organizationId,
          firstName: d.firstName ?? null,
          lastName: d.lastName ?? null,
          email: d.email ?? null,
          phone: d.phone ?? null,
          company: d.company ?? null,
          jobTitle: d.jobTitle ?? null,
          stage: d.stage ?? 'LEAD',
          mlmRole: d.mlmRole ?? 'PROSPECT',
          sponsorId: d.sponsorId ?? null,
          notes: d.notes ?? null,
          source: 'manual',
          assignedToUserId: auth.userId,
        },
      });
      fireAutomations(auth.organizationId, 'CONTACT_CREATED', { contactId: contact.id });
      return NextResponse.json({ ok: true, contact }, { status: 201 });
    } catch (e: unknown) {
      // Unique index on (organizationId, email) when email is present.
      if (
        typeof e === 'object' &&
        e !== null &&
        'code' in e &&
        (e as { code: string }).code === 'P2002'
      ) {
        return jsonError('CONTACT_EMAIL_EXISTS', 409, 'Un contact avec cet email existe déjà.');
      }
      return jsonError('INTERNAL_ERROR', 500);
    }
  });
}
