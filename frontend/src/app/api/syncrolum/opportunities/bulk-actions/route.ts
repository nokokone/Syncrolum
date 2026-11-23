// GET  /api/syncrolum/opportunities/bulk-actions — list bulk action / import jobs
// POST /api/syncrolum/opportunities/bulk-actions — perform bulk actions (stage change, status change, delete, tags)
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const BulkActionBody = z.object({
  action: z.enum(['UPDATE_STAGE', 'UPDATE_STATUS', 'DELETE', 'ADD_TAGS']),
  ids: z.array(z.string()).min(1),
  stageId: z.string().optional(),
  status: z.enum(['OPEN', 'WON', 'LOST', 'ABANDONED']).optional(),
  lostReason: z.string().optional().nullable(),
  tags: z.array(z.string()).optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const jobs = await prisma.opportunityBulkImportJob.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        _count: {
          select: { rows: true },
        },
      },
    });

    return NextResponse.json({ jobs });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = BulkActionBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400, parsed.error.message);

    const { action, ids, stageId, status, lostReason, tags } = parsed.data;

    let actionLabel = '';
    let successCount = 0;

    if (action === 'UPDATE_STAGE') {
      if (!stageId) return jsonError('MISSING_STAGE_ID', 400, 'stageId requis');
      actionLabel = `Déplacement vers nouvelle étape (${ids.length} opportunités)`;
      const res = await prisma.opportunity.updateMany({
        where: {
          id: { in: ids },
          organizationId: auth.organizationId,
        },
        data: { stageId },
      });
      successCount = res.count;
    } else if (action === 'UPDATE_STATUS') {
      if (!status) return jsonError('MISSING_STATUS', 400, 'status requis');
      actionLabel = `Changement de statut en ${status} (${ids.length} opportunités)`;
      const res = await prisma.opportunity.updateMany({
        where: {
          id: { in: ids },
          organizationId: auth.organizationId,
        },
        data: {
          status,
          lostReason: status === 'LOST' ? (lostReason ?? null) : null,
          closedAt: status === 'WON' ? new Date() : null,
        },
      });
      successCount = res.count;
    } else if (action === 'DELETE') {
      actionLabel = `Suppression en masse (${ids.length} opportunités)`;
      const res = await prisma.opportunity.deleteMany({
        where: {
          id: { in: ids },
          organizationId: auth.organizationId,
        },
      });
      successCount = res.count;
    } else if (action === 'ADD_TAGS') {
      if (!tags || tags.length === 0) return jsonError('MISSING_TAGS', 400, 'tags requis');
      actionLabel = `Ajout de tags (${ids.length} opportunités)`;
      const opps = await prisma.opportunity.findMany({
        where: { id: { in: ids }, organizationId: auth.organizationId },
        select: { id: true, tags: true },
      });
      for (const opp of opps) {
        const curTags = Array.isArray(opp.tags) ? (opp.tags as string[]) : [];
        const merged = Array.from(new Set([...curTags, ...tags]));
        await prisma.opportunity.update({
          where: { id: opp.id },
          data: { tags: merged },
        });
        successCount += 1;
      }
    }

    // Record job
    const job = await prisma.opportunityBulkImportJob.create({
      data: {
        organizationId: auth.organizationId,
        actionLabel,
        operation: 'BULK_UPDATE',
        status: 'COMPLETE',
        totalRows: ids.length,
        successRows: successCount,
        createdById: auth.userId,
        completedAt: new Date(),
      },
    });

    return NextResponse.json({ ok: true, count: successCount, jobId: job.id });
  });
}
