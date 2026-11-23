// PATCH  /api/syncrolum/contacts/smart-lists/[id] — update smart list
// DELETE /api/syncrolum/contacts/smart-lists/[id] — delete smart list
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const PatchBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  filtersJson: z.array(z.record(z.string(), z.unknown())).optional(),
  sortJson: z.record(z.string(), z.unknown()).optional(),
  columnsJson: z.array(z.string()).optional(),
  isDefault: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const row = await prisma.contactSmartList.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const d = parsed.data;

    if (d.isDefault) {
      await prisma.contactSmartList.updateMany({
        where: { organizationId: auth.organizationId, isDefault: true },
        data: { isDefault: false },
      });
    }

    const updated = await prisma.contactSmartList.update({
      where: { id },
      data: {
        ...(d.name ? { name: d.name } : {}),
        ...(d.filtersJson
          ? { filtersJson: d.filtersJson as unknown as Prisma.InputJsonValue }
          : {}),
        ...(d.sortJson ? { sortJson: d.sortJson as unknown as Prisma.InputJsonValue } : {}),
        ...(d.columnsJson
          ? { columnsJson: d.columnsJson as unknown as Prisma.InputJsonValue }
          : {}),
        ...(d.isDefault !== undefined ? { isDefault: d.isDefault } : {}),
      },
    });

    return NextResponse.json({ ok: true, smartList: updated });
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

    const row = await prisma.contactSmartList.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    await prisma.contactSmartList.delete({ where: { id } });
    return NextResponse.json({ ok: true, message: 'Liste intelligente supprimée.' });
  });
}
