// GET  /api/syncrolum/contacts?search=&limit=&deleted=   — list contacts (active or trashed)
// POST /api/syncrolum/contacts                          — create contact with extended fields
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
  companyId: z.string().optional().nullable(),
  jobTitle: z.string().trim().max(200).optional().nullable(),
  stage: z.enum(['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED']).optional(),
  contactType: z.enum(['LEAD', 'CUSTOMER', 'PARTNER_MLM']).optional(),
  timezone: z.string().max(80).optional(),
  dateOfBirth: z.string().datetime().optional().nullable(),
  mlmRole: z.enum(['PROSPECT', 'FILLEUL', 'ACTIF', 'LEADER']).optional(),
  sponsorId: z.string().nullable().optional(),
  ownerId: z.string().nullable().optional(),
  followerIds: z.array(z.string()).optional(),
  additionalEmails: z.array(z.string().email()).optional(),
  additionalPhones: z
    .array(
      z.object({
        label: z.enum(['MOBILE', 'WORK', 'HOME', 'OTHER']),
        number: z.string(),
      }),
    )
    .optional(),
  dndSettingsJson: z
    .object({
      all: z.boolean().optional(),
      email: z.boolean().optional(),
      sms: z.boolean().optional(),
      whatsapp: z.boolean().optional(),
      calls: z.boolean().optional(),
      inbound: z.boolean().optional(),
    })
    .optional(),
  tags: z.array(z.string()).optional(),
  notes: z.string().max(5000).optional().nullable(),
  source: z.string().max(100).optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const search = url.searchParams.get('search')?.trim() ?? '';
    const limit = Math.min(Number(url.searchParams.get('limit') ?? 50), 200);
    const deletedOnly = url.searchParams.get('deleted') === 'true';
    const tagFilter = url.searchParams.get('tag')?.trim();
    const stageFilter = url.searchParams.get('stage')?.trim();
    const typeFilter = url.searchParams.get('contactType')?.trim();
    const companyIdFilter = url.searchParams.get('companyId')?.trim();
    const ownerIdFilter = url.searchParams.get('ownerId')?.trim();
    const smartListId =
      url.searchParams.get('smartListId')?.trim() || url.searchParams.get('listId')?.trim() || '';

    let baseWhere: Prisma.ContactWhereInput = {
      organizationId: auth.organizationId,
      deletedAt: deletedOnly ? { not: null } : null,
    };
    let activeSmartList: { id: string; name: string } | null = null;

    if (smartListId) {
      // Check both SmartList and ContactSmartList
      const [sl, csl] = await Promise.all([
        prisma.smartList.findFirst({
          where: { id: smartListId, organizationId: auth.organizationId },
          select: { id: true, name: true, rulesJson: true },
        }),
        prisma.contactSmartList.findFirst({
          where: { id: smartListId, organizationId: auth.organizationId },
          select: { id: true, name: true, filtersJson: true },
        }),
      ]);

      if (sl) {
        activeSmartList = { id: sl.id, name: sl.name };
        const parsedWhere = buildContactWhereClause(sl.rulesJson, auth.organizationId);
        baseWhere = {
          ...parsedWhere,
          organizationId: auth.organizationId,
          deletedAt: deletedOnly ? { not: null } : null,
        };
      } else if (csl) {
        activeSmartList = { id: csl.id, name: csl.name };
      }
    }

    if (tagFilter) {
      baseWhere.tags = { has: tagFilter };
    }
    if (stageFilter) {
      baseWhere.stage = stageFilter;
    }
    if (typeFilter) {
      baseWhere.contactType = typeFilter;
    }
    if (companyIdFilter) {
      baseWhere.companyId = companyIdFilter;
    }
    if (ownerIdFilter) {
      baseWhere.ownerId = ownerIdFilter;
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
                  { phone: { contains: search, mode: 'insensitive' as const } },
                ],
              },
            ],
          }
        : {}),
    };

    const [items, totalCount] = await Promise.all([
      prisma.contact.findMany({
        where,
        include: {
          companyRel: {
            select: { id: true, name: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
      }),
      prisma.contact.count({ where }),
    ]);

    return NextResponse.json({
      items,
      count: items.length,
      totalCount,
      smartList: activeSmartList,
    });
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
      return jsonError(
        'EMPTY_CONTACT',
        400,
        'Au moins un champ (nom, prénom, email ou téléphone) est requis.',
      );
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
          companyId: d.companyId ?? null,
          jobTitle: d.jobTitle ?? null,
          stage: d.stage ?? 'LEAD',
          contactType: d.contactType ?? 'LEAD',
          timezone: d.timezone ?? 'Africa/Abidjan',
          dateOfBirth: d.dateOfBirth ? new Date(d.dateOfBirth) : null,
          mlmRole: d.mlmRole ?? 'PROSPECT',
          sponsorId: d.sponsorId ?? null,
          ownerId: d.ownerId ?? auth.userId,
          assignedToUserId: d.ownerId ?? auth.userId,
          followerIds: d.followerIds ?? [],
          additionalEmails: d.additionalEmails ?? [],
          additionalPhones: d.additionalPhones ?? [],
          dndSettingsJson: d.dndSettingsJson ?? {
            all: false,
            email: false,
            sms: false,
            whatsapp: false,
            calls: false,
            inbound: false,
          },
          tags: d.tags ?? [],
          notes: d.notes ?? null,
          source: d.source ?? 'manual',
          lastActivityAt: new Date(),
          lastActivityChannel: 'SYSTEM',
        },
      });

      fireAutomations(auth.organizationId, 'CONTACT_CREATED', { contactId: contact.id });
      return NextResponse.json({ ok: true, contact }, { status: 201 });
    } catch (e: unknown) {
      if (
        typeof e === 'object' &&
        e !== null &&
        'code' in e &&
        (e as { code: string }).code === 'P2002'
      ) {
        return jsonError(
          'CONTACT_EMAIL_EXISTS',
          409,
          'Un contact avec cet email existe déjà dans cette organisation.',
        );
      }
      return jsonError('INTERNAL_ERROR', 500);
    }
  });
}
