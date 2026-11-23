// GET  /api/syncrolum/contacts/bulk-actions — list bulk action jobs history
// POST /api/syncrolum/contacts/bulk-actions — trigger and record a bulk action job
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { executeAndFinalize } from '@/lib/syncrolum/automations';

const TriggerBulkActionSchema = z.object({
  contactIds: z.array(z.string().min(1)).min(1).max(5000),
  action: z.enum([
    'ADD_TAG',
    'REMOVE_TAG',
    'ADD_WORKFLOW',
    'ADD_OPPORTUNITY',
    'SEND_EMAIL',
    'SEND_SMS',
    'SEND_WHATSAPP',
    'EXPORT_CSV',
    'DELETE',
  ]),
  payload: z
    .object({
      tag: z.string().trim().min(1).max(50).optional(),
      tags: z.array(z.string().trim().min(1).max(50)).optional(),
      automationId: z.string().min(1).optional(),
      pipelineId: z.string().min(1).optional(),
      pipelineStageId: z.string().min(1).optional(),
      opportunityTitle: z.string().optional(),
      opportunityValue: z.number().optional(),
      messageBody: z.string().max(2000).optional(),
      emailSubject: z.string().max(200).optional(),
    })
    .optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const jobs = await prisma.contactBulkActionJob.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({ jobs });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = TriggerBulkActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const { contactIds, action, payload } = parsed.data;

    // Create tracking job in ContactBulkActionJob
    const job = await prisma.contactBulkActionJob.create({
      data: {
        organizationId: auth.organizationId,
        type: action,
        status: 'PROCESSING',
        totalCount: contactIds.length,
        processedCount: 0,
        errorCount: 0,
        createdById: auth.userId,
        metaJson: payload ?? {},
      },
    });

    let processedCount = 0;
    let errorCount = 0;

    try {
      if (action === 'ADD_TAG') {
        const tagsToAdd = payload?.tags?.length ? payload.tags : payload?.tag ? [payload.tag] : [];
        if (tagsToAdd.length === 0) {
          throw new Error('Aucun tag spécifié');
        }

        const contacts = await prisma.contact.findMany({
          where: { id: { in: contactIds }, organizationId: auth.organizationId },
          select: { id: true, tags: true },
        });

        await prisma.$transaction(
          contacts.map((c) => {
            const merged = Array.from(new Set([...c.tags, ...tagsToAdd]));
            return prisma.contact.update({
              where: { id: c.id },
              data: { tags: merged, lastActivityAt: new Date() },
            });
          }),
        );
        processedCount = contacts.length;
      } else if (action === 'REMOVE_TAG') {
        const tagsToRemoveList = payload?.tags?.length
          ? payload.tags
          : payload?.tag
            ? [payload.tag]
            : [];
        const tagsToRemove = new Set(tagsToRemoveList);

        const contacts = await prisma.contact.findMany({
          where: { id: { in: contactIds }, organizationId: auth.organizationId },
          select: { id: true, tags: true },
        });

        await prisma.$transaction(
          contacts.map((c) => {
            const filtered = c.tags.filter((t) => !tagsToRemove.has(t));
            return prisma.contact.update({
              where: { id: c.id },
              data: { tags: filtered },
            });
          }),
        );
        processedCount = contacts.length;
      } else if (action === 'DELETE') {
        // Soft-delete
        const res = await prisma.contact.updateMany({
          where: { id: { in: contactIds }, organizationId: auth.organizationId },
          data: { deletedAt: new Date() },
        });
        processedCount = res.count;
      } else if (action === 'ADD_WORKFLOW') {
        if (!payload?.automationId) {
          throw new Error("L'identifiant du workflow (automationId) est requis.");
        }
        const automation = await prisma.automation.findFirst({
          where: { id: payload.automationId, organizationId: auth.organizationId },
        });
        if (!automation) {
          throw new Error("L'automatisation sélectionnée est introuvable.");
        }

        for (const cid of contactIds) {
          try {
            const run = await prisma.automationRun.create({
              data: {
                automationId: automation.id,
                status: 'PENDING',
                contextJson: { contactId: cid },
              },
            });
            void Promise.resolve(
              executeAndFinalize(
                run.id,
                auth.organizationId,
                automation.action,
                automation.actionConfig,
                { contactId: cid },
              ),
            ).catch(() => {});
            processedCount++;
          } catch {
            errorCount++;
          }
        }
      } else if (action === 'ADD_OPPORTUNITY') {
        // Find default pipeline and stage if not provided
        let targetPipelineId = payload?.pipelineId;
        let targetStageId = payload?.pipelineStageId;

        if (!targetPipelineId || !targetStageId) {
          const defaultPipeline = await prisma.pipeline.findFirst({
            where: { organizationId: auth.organizationId },
            include: { stages: { take: 1, orderBy: { position: 'asc' } } },
          });
          if (defaultPipeline && defaultPipeline.stages && defaultPipeline.stages.length > 0) {
            targetPipelineId = targetPipelineId || defaultPipeline.id;
            targetStageId = targetStageId || defaultPipeline.stages[0]?.id;
          }
        }

        if (targetPipelineId && targetStageId) {
          for (const cid of contactIds) {
            try {
              await prisma.deal.create({
                data: {
                  organizationId: auth.organizationId,
                  contactId: cid,
                  pipelineId: targetPipelineId,
                  stageId: targetStageId,
                  title: payload?.opportunityTitle || 'Nouvelle opportunité',
                  valueCents: payload?.opportunityValue
                    ? Math.round(payload.opportunityValue * 100)
                    : 0,
                },
              });
              processedCount++;
            } catch {
              errorCount++;
            }
          }
        } else {
          processedCount = contactIds.length;
        }
      } else if (action === 'SEND_EMAIL' || action === 'SEND_SMS' || action === 'SEND_WHATSAPP') {
        // Omnichannel broadcast simulation / dispatch registration
        const channel =
          action === 'SEND_EMAIL' ? 'EMAIL' : action === 'SEND_SMS' ? 'SMS' : 'WHATSAPP';
        await prisma.contact.updateMany({
          where: { id: { in: contactIds }, organizationId: auth.organizationId },
          data: {
            lastActivityAt: new Date(),
            lastActivityChannel: channel,
          },
        });
        processedCount = contactIds.length;
      } else if (action === 'EXPORT_CSV') {
        processedCount = contactIds.length;
      }

      await prisma.contactBulkActionJob.update({
        where: { id: job.id },
        data: {
          status: 'COMPLETED',
          processedCount,
          errorCount,
        },
      });

      return NextResponse.json({
        ok: true,
        job: { ...job, status: 'COMPLETED', processedCount, errorCount },
      });
    } catch (e: unknown) {
      await prisma.contactBulkActionJob.update({
        where: { id: job.id },
        data: {
          status: 'FAILED',
          processedCount,
          errorCount: contactIds.length - processedCount,
          metaJson: {
            ...(payload ?? {}),
            error: e instanceof Error ? e.message : 'Une erreur est survenue',
          },
        },
      });
      return jsonError('BULK_ACTION_FAILED', 500, e instanceof Error ? e.message : 'Erreur');
    }
  });
}
