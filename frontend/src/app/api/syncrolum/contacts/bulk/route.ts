// POST /api/syncrolum/contacts/bulk — bulk operations on contacts (GoHighLevel style)
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { executeAndFinalize } from '@/lib/syncrolum/automations';

const BulkActionSchema = z.object({
  contactIds: z.array(z.string().min(1)).min(1).max(500),
  action: z.enum(['ADD_TAG', 'REMOVE_TAG', 'SET_STAGE', 'DELETE', 'ENROLL_WORKFLOW']),
  payload: z
    .object({
      tag: z.string().trim().min(1).max(50).optional(),
      tags: z.array(z.string().trim().min(1).max(50)).optional(),
      stage: z.enum(['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED']).optional(),
      automationId: z.string().min(1).optional(),
    })
    .optional(),
});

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

    const parsed = BulkActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const { contactIds, action, payload } = parsed.data;

    // 1. ADD_TAG
    if (action === 'ADD_TAG') {
      const tagsToAdd = payload?.tags?.length
        ? payload.tags
        : payload?.tag
          ? [payload.tag]
          : [];

      if (tagsToAdd.length === 0) {
        return jsonError('MISSING_TAG', 400, 'Au moins un tag est requis pour ADD_TAG.');
      }

      const contacts = await prisma.contact.findMany({
        where: { id: { in: contactIds }, organizationId: auth.organizationId },
        select: { id: true, tags: true },
      });

      if (contacts.length === 0) {
        return NextResponse.json({ ok: true, action, affectedCount: 0 });
      }

      await prisma.$transaction(
        contacts.map((c) => {
          const merged = Array.from(new Set([...c.tags, ...tagsToAdd]));
          return prisma.contact.update({
            where: { id: c.id },
            data: { tags: merged },
          });
        }),
      );

      return NextResponse.json({ ok: true, action, affectedCount: contacts.length });
    }

    // 2. REMOVE_TAG
    if (action === 'REMOVE_TAG') {
      const tagsToRemoveList = payload?.tags?.length
        ? payload.tags
        : payload?.tag
          ? [payload.tag]
          : [];

      if (tagsToRemoveList.length === 0) {
        return jsonError('MISSING_TAG', 400, 'Au moins un tag est requis pour REMOVE_TAG.');
      }

      const tagsToRemove = new Set(tagsToRemoveList);

      const contacts = await prisma.contact.findMany({
        where: { id: { in: contactIds }, organizationId: auth.organizationId },
        select: { id: true, tags: true },
      });

      if (contacts.length === 0) {
        return NextResponse.json({ ok: true, action, affectedCount: 0 });
      }

      await prisma.$transaction(
        contacts.map((c) => {
          const filtered = c.tags.filter((t) => !tagsToRemove.has(t));
          return prisma.contact.update({
            where: { id: c.id },
            data: { tags: filtered },
          });
        }),
      );

      return NextResponse.json({ ok: true, action, affectedCount: contacts.length });
    }

    // 3. SET_STAGE
    if (action === 'SET_STAGE') {
      if (!payload?.stage) {
        return jsonError('MISSING_STAGE', 400, 'Étape requise pour SET_STAGE.');
      }

      const result = await prisma.contact.updateMany({
        where: { id: { in: contactIds }, organizationId: auth.organizationId },
        data: { stage: payload.stage },
      });

      return NextResponse.json({ ok: true, action, affectedCount: result.count });
    }

    // 4. DELETE
    if (action === 'DELETE') {
      const result = await prisma.contact.deleteMany({
        where: { id: { in: contactIds }, organizationId: auth.organizationId },
      });

      return NextResponse.json({ ok: true, action, affectedCount: result.count });
    }

    // 5. ENROLL_WORKFLOW
    if (action === 'ENROLL_WORKFLOW') {
      if (!payload?.automationId) {
        return jsonError('MISSING_AUTOMATION_ID', 400, 'automationId requis pour ENROLL_WORKFLOW.');
      }

      const automation = await prisma.automation.findFirst({
        where: { id: payload.automationId, organizationId: auth.organizationId },
      });

      if (!automation) {
        return jsonError('AUTOMATION_NOT_FOUND', 404, 'Automatisation introuvable.');
      }

      const contacts = await prisma.contact.findMany({
        where: { id: { in: contactIds }, organizationId: auth.organizationId },
        select: { id: true },
      });

      for (const c of contacts) {
        const run = await prisma.automationRun.create({
          data: {
            automationId: automation.id,
            status: 'PENDING',
            contextJson: { contactId: c.id },
          },
        });

        // Trigger execution asynchronously without blocking the response
        void Promise.resolve(
          executeAndFinalize(
            run.id,
            auth.organizationId,
            automation.action,
            automation.actionConfig,
            { contactId: c.id },
          ),
        ).catch(() => {});
      }

      return NextResponse.json({ ok: true, action, affectedCount: contacts.length });
    }

    return jsonError('UNSUPPORTED_ACTION', 400);
  });
}
