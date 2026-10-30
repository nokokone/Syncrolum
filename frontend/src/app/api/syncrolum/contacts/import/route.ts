// POST /api/syncrolum/contacts/import
//
// Accepts an array of rows ({firstName, lastName, email, phone, company,
// jobTitle, stage, tags, source, notes, cf_*}) and upserts contacts into
// the caller's organization. Returns per-row outcomes so the client UI
// can show a summary.
//
// Match strategy:
//   - If email is provided and we already have a contact with that email,
//     we UPDATE (merge: non-empty incoming fields overwrite existing).
//   - Otherwise we CREATE a new contact.
//   - Rows missing both email and name fall through as "skipped".
//
// Hard cap: 10 000 rows per import to avoid timeouts. For bigger datasets
// the client should split.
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
  tags: z.array(z.string()).optional(),
  source: z.string().trim().max(60).optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
  customFields: z.record(z.string(), z.unknown()).optional(),
});

const Body = z.object({
  rows: z.array(RowSchema).max(10_000),
});

type Outcome = { index: number; action: 'created' | 'updated' | 'skipped'; reason?: string };

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const json = await req.json().catch(() => null);
    const parsed = Body.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const { rows } = parsed.data;

    const outcomes: Outcome[] = [];
    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;

    // Sequential to keep errors mapped to the right row and to avoid
    // overwhelming Neon with thousands of parallel connections.
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]!;
      const hasAnything = r.email || r.firstName || r.lastName || r.phone || r.company;
      if (!hasAnything) {
        outcomes.push({ index: i, action: 'skipped', reason: 'empty row' });
        skippedCount++;
        continue;
      }

      try {
        const existing = r.email
          ? await prisma.contact.findFirst({
              where: { organizationId: auth.organizationId, email: r.email },
              select: { id: true, customFields: true, tags: true },
            })
          : null;

        const baseData: Prisma.ContactUncheckedCreateInput | Prisma.ContactUpdateInput = {
          organizationId: auth.organizationId,
        };
        if (r.firstName !== undefined) baseData.firstName = r.firstName ?? null;
        if (r.lastName !== undefined) baseData.lastName = r.lastName ?? null;
        if (r.email !== undefined) baseData.email = r.email ?? null;
        if (r.phone !== undefined) baseData.phone = r.phone ?? null;
        if (r.company !== undefined) baseData.company = r.company ?? null;
        if (r.jobTitle !== undefined) baseData.jobTitle = r.jobTitle ?? null;
        if (r.stage !== undefined) baseData.stage = r.stage;
        if (r.source !== undefined) baseData.source = r.source ?? null;
        if (r.notes !== undefined) baseData.notes = r.notes ?? null;
        if (r.tags !== undefined) baseData.tags = r.tags;
        if (r.customFields !== undefined) {
          const existingCfs = (existing?.customFields as Record<string, unknown> | null) ?? {};
          baseData.customFields = {
            ...existingCfs,
            ...r.customFields,
          } as unknown as Prisma.InputJsonValue;
        }

        if (existing) {
          await prisma.contact.update({ where: { id: existing.id }, data: baseData });
          outcomes.push({ index: i, action: 'updated' });
          updatedCount++;
        } else {
          await prisma.contact.create({
            data: baseData as Prisma.ContactUncheckedCreateInput,
          });
          outcomes.push({ index: i, action: 'created' });
          createdCount++;
        }
      } catch (e) {
        outcomes.push({
          index: i,
          action: 'skipped',
          reason: e instanceof Error ? e.message.slice(0, 200) : 'unknown',
        });
        skippedCount++;
      }
    }

    log.info('contacts import', {
      total: rows.length,
      created: createdCount,
      updated: updatedCount,
      skipped: skippedCount,
    });

    return NextResponse.json({
      ok: true,
      summary: {
        total: rows.length,
        created: createdCount,
        updated: updatedCount,
        skipped: skippedCount,
      },
      // Trim outcomes to the first 100 for the response payload to stay small.
      outcomes: outcomes.slice(0, 100),
    });
  });
}
