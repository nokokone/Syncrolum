export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireMlmUserAndOrg, jsonError } from '../../_helpers';
import { NETWORK_STAGES, type NetworkStage, toLeadResponse } from '../route';

const PatchSchema = z.object({
  stage: z.enum(NETWORK_STAGES as unknown as [NetworkStage, ...NetworkStage[]]).optional(),
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  phone: z.string().trim().min(6).max(30).optional(),
  city: z.string().trim().max(80).optional(),
  tags: z.array(z.string().trim().max(40)).max(10).optional(),
  notes: z.string().trim().max(2000).optional(),
});

function mlmRoleForStage(stage: NetworkStage): string {
  if (stage === 'AMBASSADOR_CLOSED') return 'ACTIF';
  if (stage === 'WEBINAR_BOOKED') return 'FILLEUL';
  return 'PROSPECT';
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    if (!id) return jsonError('VALIDATION_FAILED', 400);

    const body = await req.json().catch(() => null);
    const parsed = PatchSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const data = parsed.data;

    const existing = await prisma.contact.findFirst({
      where: {
        id,
        organizationId: auth.organizationId,
        deletedAt: null,
        mlmRole: { in: ['PROSPECT', 'FILLEUL', 'ACTIF', 'LEADER'] },
      },
      select: { id: true, customFields: true, mlmRole: true },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    const currentCf =
      existing.customFields && typeof existing.customFields === 'object'
        ? (existing.customFields as Record<string, unknown>)
        : {};

    const customFields: Prisma.InputJsonValue = {
      ...currentCf,
      ...(data.stage ? { networkStage: data.stage } : {}),
      ...(data.city ? { city: data.city } : {}),
    };

    const updateData: Prisma.ContactUpdateInput = { customFields };
    if (data.firstName) updateData.firstName = data.firstName;
    if (data.lastName) updateData.lastName = data.lastName;
    if (data.phone) updateData.phone = data.phone;
    if (data.tags) updateData.tags = data.tags;
    if (data.notes !== undefined) updateData.notes = data.notes;
    if (data.stage) {
      const newRole = mlmRoleForStage(data.stage);
      if (newRole !== existing.mlmRole) updateData.mlmRole = newRole;
    }

    const updated = await prisma.contact.update({
      where: { id },
      data: updateData,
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

    return NextResponse.json({ ok: true, lead: toLeadResponse(updated) });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    if (!id) return jsonError('VALIDATION_FAILED', 400);

    const existing = await prisma.contact.findFirst({
      where: { id, organizationId: auth.organizationId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    await prisma.contact.update({ where: { id }, data: { deletedAt: new Date() } });

    return NextResponse.json({ ok: true });
  });
}
