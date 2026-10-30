// PATCH  /api/syncrolum/custom-fields/[id] — rename, reorder, change required
// DELETE /api/syncrolum/custom-fields/[id] — remove the definition
// Note: slug/type changes are intentionally rejected after creation to avoid
// orphaning values stored on Contact.customFields keyed by the old slug.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../_helpers';

const PatchBody = z.object({
  label: z.string().trim().min(1).max(120).optional(),
  requiredField: z.boolean().optional(),
  position: z.number().int().min(0).max(10000).optional(),
  options: z.array(z.string().min(1).max(60)).max(50).optional(),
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
    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const row = await prisma.customField.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true, type: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    // options only accepted for select-type fields.
    if (parsed.data.options && row.type !== 'select') {
      return jsonError('OPTIONS_ONLY_FOR_SELECT', 400);
    }

    const updated = await prisma.customField.update({
      where: { id },
      data: pickDefined(parsed.data),
    });
    return NextResponse.json({ ok: true, field: updated });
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
    const row = await prisma.customField.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    await prisma.customField.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
