// GET  /api/syncrolum/smart-lists — list saved smart lists for the tenant organization
// POST /api/syncrolum/smart-lists — create a new smart list
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';
import { SmartListRulesSchema } from '@/lib/syncrolum/filters/query-builder';

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  rulesJson: SmartListRulesSchema,
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const items = await prisma.smartList.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({ items, count: items.length });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400);
    }

    const parsed = CreateBody.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const { name, rulesJson } = parsed.data;

    const smartList = await prisma.smartList.create({
      data: {
        organizationId: auth.organizationId,
        name,
        rulesJson: rulesJson as unknown as import('@prisma/client').Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({ smartList }, { status: 201 });
  });
}

