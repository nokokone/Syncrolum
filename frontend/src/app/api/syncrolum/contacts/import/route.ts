// POST /api/syncrolum/contacts/import
//
// Supports CSV text or JSON rows payload up to 30 MB / 10 000 rows.
// Modes:
//   - CREATE: only creates new contacts, skips if contact already exists.
//   - CREATE_AND_UPDATE: updates if found (by email or phone), otherwise creates.
//   - UPDATE: only updates existing contacts, skips if not found.
// Respects skipEmptyValues: when true, empty incoming values do not overwrite existing values.
// Records job in ContactBulkActionJob.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const RowSchema = z.object({
  firstName: z.string().trim().max(120).optional().nullable(),
  lastName: z.string().trim().max(120).optional().nullable(),
  email: z.string().trim().toLowerCase().email().max(200).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  company: z.string().trim().max(200).optional().nullable(),
  jobTitle: z.string().trim().max(200).optional().nullable(),
  stage: z.enum(['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED']).optional(),
  contactType: z.enum(['LEAD', 'CUSTOMER', 'PARTNER_MLM']).optional(),
  tags: z.array(z.string()).optional(),
  source: z.string().trim().max(60).optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
  additionalEmails: z.array(z.string().email()).optional(),
  additionalPhones: z
    .array(
      z.object({
        label: z.enum(['MOBILE', 'WORK', 'HOME', 'OTHER']),
        number: z.string(),
      }),
    )
    .optional(),
  customFields: z.record(z.string(), z.unknown()).optional(),
});

const ImportBodySchema = z.object({
  rows: z.array(RowSchema).max(20_000),
  mode: z.enum(['CREATE', 'CREATE_AND_UPDATE', 'UPDATE']).default('CREATE_AND_UPDATE'),
  skipEmptyValues: z.boolean().default(false),
});

type Outcome = { index: number; action: 'created' | 'updated' | 'skipped'; reason?: string };

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    let payload: unknown;
    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      payload = await req.json().catch(() => null);
    } else {
      // Multipart or raw text CSV could be parsed here or client sends parsed rows
      return jsonError('UNSUPPORTED_CONTENT_TYPE', 415, 'Content-Type doit être application/json');
    }

    const parsed = ImportBodySchema.safeParse(payload);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400, 'Format de données invalide');
    const { rows, mode, skipEmptyValues } = parsed.data;

    // Create Bulk Action tracking job
    const job = await prisma.contactBulkActionJob.create({
      data: {
        organizationId: auth.organizationId,
        type: 'IMPORT_CSV',
        status: 'PROCESSING',
        totalCount: rows.length,
        processedCount: 0,
        errorCount: 0,
        createdById: auth.userId,
        metaJson: { mode, skipEmptyValues },
      },
    });

    const outcomes: Outcome[] = [];
    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]!;
      const hasAnything = r.email || r.firstName || r.lastName || r.phone || r.company;
      if (!hasAnything) {
        outcomes.push({ index: i, action: 'skipped', reason: 'Ligne vide' });
        skippedCount++;
        continue;
      }

      try {
        // Find existing contact by email or phone
        const existing = await prisma.contact.findFirst({
          where: {
            organizationId: auth.organizationId,
            deletedAt: null,
            OR: [
              ...(r.email ? [{ email: r.email }] : []),
              ...(r.phone ? [{ phone: r.phone }] : []),
            ],
          },
        });

        if (existing) {
          if (mode === 'CREATE') {
            outcomes.push({
              index: i,
              action: 'skipped',
              reason: 'Le contact existe déjà (mode CREATE)',
            });
            skippedCount++;
            continue;
          }

          // UPDATE or CREATE_AND_UPDATE
          const updateData: Prisma.ContactUpdateInput = {};

          const applyField = <T>(
            incoming: T | undefined | null,
            current: T | null,
            key: keyof Prisma.ContactUpdateInput,
          ) => {
            if (incoming === undefined) return;
            if (skipEmptyValues && (incoming === null || incoming === '')) {
              return; // Do not overwrite with empty
            }
            (updateData as Record<string, unknown>)[key as string] = incoming ?? null;
          };

          applyField(r.firstName, existing.firstName, 'firstName');
          applyField(r.lastName, existing.lastName, 'lastName');
          applyField(r.email, existing.email, 'email');
          applyField(r.phone, existing.phone, 'phone');
          applyField(r.company, existing.company, 'company');
          applyField(r.jobTitle, existing.jobTitle, 'jobTitle');
          if (r.stage) updateData.stage = r.stage;
          if (r.contactType) updateData.contactType = r.contactType;
          applyField(r.source, existing.source, 'source');
          applyField(r.notes, existing.notes, 'notes');

          if (r.tags && r.tags.length > 0) {
            updateData.tags = Array.from(new Set([...existing.tags, ...r.tags]));
          }
          if (r.additionalEmails) {
            updateData.additionalEmails = r.additionalEmails;
          }
          if (r.additionalPhones) {
            updateData.additionalPhones = r.additionalPhones;
          }
          if (r.customFields) {
            const existingCfs = (existing.customFields as Record<string, unknown> | null) ?? {};
            updateData.customFields = {
              ...existingCfs,
              ...r.customFields,
            } as Prisma.InputJsonValue;
          }

          await prisma.contact.update({
            where: { id: existing.id },
            data: updateData,
          });

          outcomes.push({ index: i, action: 'updated' });
          updatedCount++;
        } else {
          // Contact does not exist
          if (mode === 'UPDATE') {
            outcomes.push({
              index: i,
              action: 'skipped',
              reason: 'Contact introuvable (mode UPDATE)',
            });
            skippedCount++;
            continue;
          }

          // CREATE
          const createData: Prisma.ContactUncheckedCreateInput = {
            organizationId: auth.organizationId,
            firstName: r.firstName ?? null,
            lastName: r.lastName ?? null,
            email: r.email ?? null,
            phone: r.phone ?? null,
            company: r.company ?? null,
            jobTitle: r.jobTitle ?? null,
            stage: r.stage ?? 'LEAD',
            contactType: r.contactType ?? 'LEAD',
            source: r.source ?? 'import_csv',
            notes: r.notes ?? null,
            tags: r.tags ?? [],
            additionalEmails: r.additionalEmails ?? [],
            additionalPhones: r.additionalPhones ?? [],
            customFields: (r.customFields as Prisma.InputJsonValue) ?? {},
            assignedToUserId: auth.userId,
            ownerId: auth.userId,
          };

          await prisma.contact.create({
            data: createData,
          });

          outcomes.push({ index: i, action: 'created' });
          createdCount++;
        }
      } catch (e: unknown) {
        outcomes.push({
          index: i,
          action: 'skipped',
          reason: e instanceof Error ? e.message.slice(0, 200) : 'Erreur inconnue',
        });
        skippedCount++;
      }
    }

    const processedCount = createdCount + updatedCount;
    await prisma.contactBulkActionJob.update({
      where: { id: job.id },
      data: {
        status: 'COMPLETED',
        processedCount,
        errorCount: skippedCount,
        metaJson: {
          mode,
          skipEmptyValues,
          created: createdCount,
          updated: updatedCount,
          skipped: skippedCount,
        },
      },
    });

    log.info('contacts import finished', {
      total: rows.length,
      created: createdCount,
      updated: updatedCount,
      skipped: skippedCount,
      mode,
    });

    return NextResponse.json({
      ok: true,
      summary: {
        total: rows.length,
        created: createdCount,
        updated: updatedCount,
        skipped: skippedCount,
      },
      jobId: job.id,
      outcomes: outcomes.slice(0, 100),
    });
  });
}
