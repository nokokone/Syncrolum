// GET  /api/syncrolum/snapshots - list saved snapshots for current org
// POST /api/syncrolum/snapshots - create a snapshot of current org right now
//
// Export runs synchronously (orgs rarely have >10 MB of config). If the
// serialized content grows past that, flip this to a cron-driven async
// pipeline.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { requireUserAndOrg, jsonError } from '../_helpers';
import { exportOrganizationSnapshot } from '@/lib/syncrolum/snapshots';

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    // Don't send contentJson in the list - can be large.
    const items = await prisma.snapshot.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        description: true,
        sizeBytes: true,
        itemCount: true,
        createdAt: true,
      },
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

    const { content, itemCount, sizeBytes } = await exportOrganizationSnapshot(auth.organizationId);
    const snapshot = await prisma.snapshot.create({
      data: {
        organizationId: auth.organizationId,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        sizeBytes,
        itemCount,
        contentJson: content as unknown as Prisma.InputJsonValue,
      },
      select: {
        id: true,
        name: true,
        description: true,
        sizeBytes: true,
        itemCount: true,
        createdAt: true,
      },
    });
    log.info('snapshot created', {
      snapshotId: snapshot.id,
      sizeBytes,
      itemCount,
    });
    return NextResponse.json({ ok: true, snapshot }, { status: 201 });
  });
}
