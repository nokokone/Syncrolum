// POST /api/syncrolum/opportunities/import — batch import opportunities from CSV rows
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const ImportRowSchema = z.object({
  name: z.string().trim().min(1),
  stageName: z.string().optional(),
  stageId: z.string().optional(),
  value: z.coerce.number().min(0).default(0),
  currency: z.string().default('XOF'),
  status: z.string().default('OPEN'),
  lostReason: z.string().optional().nullable(),
  contactFirstName: z.string().optional().nullable(),
  contactLastName: z.string().optional().nullable(),
  contactEmail: z.string().optional().nullable(),
  contactPhone: z.string().optional().nullable(),
  businessName: z.string().optional().nullable(),
  source: z.string().optional().nullable(),
  tags: z.union([z.array(z.string()), z.string()]).optional(),
  expectedCloseAt: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

const ImportPayloadSchema = z.object({
  pipelineId: z.string(),
  defaultStageId: z.string().optional(),
  mode: z.enum(['CREATE', 'CREATE_AND_UPDATE', 'UPDATE']).default('CREATE_AND_UPDATE'),
  addTags: z.array(z.string()).optional(),
  rows: z.array(ImportRowSchema),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = ImportPayloadSchema.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400, parsed.error.message);

    const { pipelineId, defaultStageId, mode, addTags, rows } = parsed.data;

    // Verify pipeline
    const pipeline = await prisma.pipeline.findFirst({
      where: { id: pipelineId, organizationId: auth.organizationId },
      include: { stages: { orderBy: { position: 'asc' } } },
    });

    if (!pipeline || pipeline.stages.length === 0) {
      return jsonError('INVALID_PIPELINE', 400, 'Pipeline introuvable ou sans étapes');
    }

    // Default stage fallback
    const fallbackStage =
      pipeline.stages.find((s) => s.id === defaultStageId) || pipeline.stages[0];
    if (!fallbackStage) {
      return jsonError('INVALID_PIPELINE', 400, 'Pipeline sans étapes');
    }

    // Create bulk import job
    const job = await prisma.opportunityBulkImportJob.create({
      data: {
        organizationId: auth.organizationId,
        actionLabel: `Import CSV Opportunités (${rows.length} lignes)`,
        operation: 'IMPORT',
        status: 'PROCESSING',
        totalRows: rows.length,
        createdById: auth.userId,
      },
    });

    let successRows = 0;
    let errorRows = 0;
    let warningRows = 0;

    for (let index = 0; index < rows.length; index++) {
      const row = rows[index];
      if (!row) continue;
      const lineNumber = index + 1;
      const identifier = row.name || `Ligne ${lineNumber}`;

      try {
        // Resolve stage
        let targetStageId = fallbackStage.id;
        if (row.stageId && pipeline.stages.some((s) => s.id === row.stageId)) {
          targetStageId = row.stageId;
        } else if (row.stageName) {
          const matched = pipeline.stages.find(
            (s) => s.name.trim().toLowerCase() === row.stageName?.trim().toLowerCase(),
          );
          if (matched) targetStageId = matched.id;
        }

        // Resolve or create contact if info provided
        let contactId: string | null = null;
        const email = row.contactEmail?.trim().toLowerCase();
        const phone = row.contactPhone?.trim();

        if (email || phone || row.contactFirstName || row.contactLastName) {
          let contact = await prisma.contact.findFirst({
            where: {
              organizationId: auth.organizationId,
              OR: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])],
            },
          });

          if (!contact && (email || phone || row.contactFirstName || row.contactLastName)) {
            contact = await prisma.contact.create({
              data: {
                organizationId: auth.organizationId,
                firstName: row.contactFirstName || null,
                lastName: row.contactLastName || null,
                email: email || null,
                phone: phone || null,
                company: row.businessName || null,
                source: row.source || 'Import Opportunités',
              },
            });
          }
          if (contact) {
            contactId = contact.id;
          }
        }

        // Tags parsing
        let tagsList: string[] = [];
        if (Array.isArray(row.tags)) {
          tagsList = row.tags;
        } else if (typeof row.tags === 'string' && row.tags.trim()) {
          tagsList = row.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
        }
        if (addTags && addTags.length > 0) {
          tagsList = Array.from(new Set([...tagsList, ...addTags]));
        }

        // Expected date
        let expectedCloseAt: Date | null = null;
        if (row.expectedCloseAt) {
          const d = new Date(row.expectedCloseAt);
          if (!isNaN(d.getTime())) expectedCloseAt = d;
        }

        // Check if opportunity exists
        let existingOpp = null;
        if (mode !== 'CREATE') {
          existingOpp = await prisma.opportunity.findFirst({
            where: {
              organizationId: auth.organizationId,
              pipelineId,
              name: row.name,
              ...(contactId ? { contactId } : {}),
            },
          });
        }

        if (mode === 'UPDATE' && !existingOpp) {
          warningRows += 1;
          await prisma.opportunityBulkImportRow.create({
            data: {
              jobId: job.id,
              lineNumber,
              identifier,
              objectType: 'Opportunity',
              resultType: 'WARNING',
              message: 'Non trouvée pour mise à jour',
            },
          });
          continue;
        }

        const validStatus = ['OPEN', 'WON', 'LOST', 'ABANDONED'].includes(row.status?.toUpperCase())
          ? row.status.toUpperCase()
          : 'OPEN';

        if (existingOpp) {
          // Update
          await prisma.opportunity.update({
            where: { id: existingOpp.id },
            data: {
              value: row.value ?? existingOpp.value,
              currency: row.currency || existingOpp.currency,
              status: validStatus,
              lostReason: row.lostReason || existingOpp.lostReason,
              businessName: row.businessName || existingOpp.businessName,
              source: row.source || existingOpp.source,
              tags: (tagsList.length > 0
                ? tagsList
                : (existingOpp.tags as Prisma.InputJsonValue)) as Prisma.InputJsonValue,
              expectedCloseAt: expectedCloseAt || existingOpp.expectedCloseAt,
              notes: row.notes || existingOpp.notes,
              contactId: contactId || existingOpp.contactId,
              stageId: targetStageId,
            },
          });

          successRows += 1;
          await prisma.opportunityBulkImportRow.create({
            data: {
              jobId: job.id,
              lineNumber,
              identifier,
              objectType: 'Opportunity',
              resultType: 'UPDATED',
              message: 'Opportunité mise à jour avec succès',
            },
          });
        } else {
          // Create
          await prisma.opportunity.create({
            data: {
              organizationId: auth.organizationId,
              pipelineId,
              stageId: targetStageId,
              contactId,
              name: row.name,
              value: row.value,
              currency: row.currency || 'XOF',
              status: validStatus,
              lostReason: row.lostReason || null,
              businessName: row.businessName || null,
              source: row.source || null,
              tags: tagsList as Prisma.InputJsonValue,
              expectedCloseAt,
              notes: row.notes || null,
            },
          });

          successRows += 1;
          await prisma.opportunityBulkImportRow.create({
            data: {
              jobId: job.id,
              lineNumber,
              identifier,
              objectType: 'Opportunity',
              resultType: 'CREATED',
              message: 'Opportunité créée avec succès',
            },
          });
        }
      } catch (err) {
        errorRows += 1;
        await prisma.opportunityBulkImportRow.create({
          data: {
            jobId: job.id,
            lineNumber,
            identifier,
            objectType: 'Opportunity',
            resultType: 'ERROR',
            message: err instanceof Error ? err.message : 'Erreur inconnue',
          },
        });
      }
    }

    // Finalize job
    const completedJob = await prisma.opportunityBulkImportJob.update({
      where: { id: job.id },
      data: {
        status: errorRows > 0 && successRows === 0 ? 'FAILED' : 'COMPLETE',
        successRows,
        errorRows,
        warningRows,
        completedAt: new Date(),
      },
    });

    return NextResponse.json({
      ok: true,
      jobId: completedJob.id,
      stats: {
        totalRows: rows.length,
        successRows,
        errorRows,
        warningRows,
      },
    });
  });
}
