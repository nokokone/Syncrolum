export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { ensureDefaultTemplates } from '@/lib/server/reputation/service';

const CreateTemplateSchema = z.object({
  channel: z.enum(['EMAIL', 'SMS', 'WHATSAPP']),
  name: z.string().trim().min(1).max(120),
  subject: z.string().trim().max(200).optional().nullable(),
  bodyHtml: z.string().trim().min(5).max(10000),
  status: z.enum(['LIVE', 'DRAFT']).default('LIVE'),
  isDefault: z.boolean().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const channel = url.searchParams.get('channel') || undefined;

    let templates = await prisma.reputationTemplate.findMany({
      where: {
        organizationId: auth.organizationId,
        ...(channel && channel !== 'ALL' ? { channel } : {}),
      },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });

    if (templates.length === 0) {
      templates = await ensureDefaultTemplates(auth.organizationId);
      if (channel && channel !== 'ALL') {
        templates = templates.filter((t) => t.channel === channel);
      }
    }

    return NextResponse.json({ templates });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateTemplateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    if (parsed.data.isDefault) {
      await prisma.reputationTemplate.updateMany({
        where: { organizationId: auth.organizationId, channel: parsed.data.channel },
        data: { isDefault: false },
      });
    }

    const template = await prisma.reputationTemplate.create({
      data: {
        organizationId: auth.organizationId,
        channel: parsed.data.channel,
        name: parsed.data.name,
        subject: parsed.data.subject || null,
        bodyHtml: parsed.data.bodyHtml,
        status: parsed.data.status,
        isDefault: Boolean(parsed.data.isDefault),
      },
    });

    return NextResponse.json({ ok: true, template }, { status: 201 });
  });
}
