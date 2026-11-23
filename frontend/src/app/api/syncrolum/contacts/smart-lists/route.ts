// GET  /api/syncrolum/contacts/smart-lists — list smart lists for current org
// POST /api/syncrolum/contacts/smart-lists — create smart list
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  filtersJson: z.array(z.record(z.string(), z.unknown())).optional(),
  sortJson: z.record(z.string(), z.unknown()).optional(),
  columnsJson: z.array(z.string()).optional(),
  isDefault: z.boolean().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const items = await prisma.contactSmartList.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });

    return NextResponse.json({ items });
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

    // If marking as default, unset previous default
    if (d.isDefault) {
      await prisma.contactSmartList.updateMany({
        where: { organizationId: auth.organizationId, isDefault: true },
        data: { isDefault: false },
      });
    }

    const smartList = await prisma.contactSmartList.create({
      data: {
        organizationId: auth.organizationId,
        name: d.name,
        filtersJson: (d.filtersJson ?? []) as unknown as Prisma.InputJsonValue,
        sortJson: (d.sortJson ?? {
          field: 'createdAt',
          direction: 'desc',
        }) as unknown as Prisma.InputJsonValue,
        columnsJson: (d.columnsJson ?? []) as unknown as Prisma.InputJsonValue,
        isDefault: d.isDefault ?? false,
      },
    });

    return NextResponse.json({ ok: true, smartList }, { status: 201 });
  });
}
