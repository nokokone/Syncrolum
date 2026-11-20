// GET    /api/syncrolum/contacts/[id]  — full detail incl. submissions, deals, tasks
// PATCH  /api/syncrolum/contacts/[id]  — update core fields OR custom field values
// DELETE /api/syncrolum/contacts/[id]  — delete
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../_helpers';

const PatchBody = z.object({
  firstName: z.string().trim().max(120).nullable().optional(),
  lastName: z.string().trim().max(120).nullable().optional(),
  email: z.string().trim().toLowerCase().email().max(200).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  company: z.string().trim().max(200).nullable().optional(),
  jobTitle: z.string().trim().max(200).nullable().optional(),
  stage: z.enum(['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED']).optional(),
  mlmRole: z.enum(['PROSPECT', 'FILLEUL', 'ACTIF', 'LEADER']).optional(),
  sponsorId: z.string().nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
  aiPausedAt: z.string().datetime().nullable().optional(),
  // Replaces the full customFields JSON blob. Values are keyed by
  // CustomField.slug. Validation happens UI-side (right types for the right
  // slug); the backend only enforces size cap on individual string values.
  customFields: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const contact = await prisma.contact.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        _count: { select: { deals: true, submissions: true, tasks: true } },
        submissions: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: { form: { select: { name: true, slug: true } } },
        },
        deals: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            title: true,
            valueCents: true,
            currency: true,
            stage: { select: { name: true, color: true } },
          },
        },
        tasks: {
          orderBy: { dueAt: 'asc' },
          take: 10,
          select: {
            id: true,
            title: true,
            status: true,
            dueAt: true,
            priority: true,
          },
        },
      },
    });
    if (!contact) return jsonError('NOT_FOUND', 404);
    return NextResponse.json({ contact });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const row = await prisma.contact.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    const { customFields, aiPausedAt, ...rest } = parsed.data;
    const data: Prisma.ContactUpdateInput = pickDefined(rest);
    if (aiPausedAt !== undefined) {
      data.aiPausedAt = aiPausedAt ? new Date(aiPausedAt) : null;
    }
    if (customFields !== undefined) {
      data.customFields = customFields as Prisma.InputJsonValue;
    }
    const updated = await prisma.contact.update({ where: { id }, data });
    return NextResponse.json({ ok: true, contact: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const row = await prisma.contact.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    await prisma.contact.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
