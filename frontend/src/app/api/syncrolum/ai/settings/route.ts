export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const AiSettingsSchema = z.object({
  isEnabled: z.boolean(),
  agentName: z.string().trim().min(1).max(80),
  tone: z.enum(['CHALEUREUX', 'PRO', 'DIRECT']),
  objective: z.enum(['PLAN_48H', 'CALL', 'FAQ']),
  customRules: z.string().max(1000),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const resolved = await requireUserAndOrg(req, { needCsrf: false });
    if (resolved instanceof NextResponse) return resolved;

    const org = await prisma.organization.findUnique({
      where: { id: resolved.organizationId },
      select: { id: true, name: true, ai_settings: true },
    });

    if (!org) return jsonError('NOT_FOUND', 404);

    const rawSettings = (org.ai_settings as Record<string, unknown> | null) ?? {};

    return NextResponse.json({
      ok: true,
      settings: {
        isEnabled: typeof rawSettings.isEnabled === 'boolean' ? rawSettings.isEnabled : false,
        agentName: (rawSettings.agentName as string) || 'Assistant Virtuel',
        tone: (rawSettings.tone as string) || 'CHALEUREUX',
        objective: (rawSettings.objective as string) || 'PLAN_48H',
        customRules:
          (rawSettings.customRules as string) ||
          'Tutoyer le prospect. Ne jamais garantir de revenus financiers précis.',
      },
    });
  });
}

export async function PATCH(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const resolved = await requireUserAndOrg(req, { needCsrf: true });
    if (resolved instanceof NextResponse) return resolved;

    const json = await req.json().catch(() => null);
    const parsed = AiSettingsSchema.safeParse(json);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const updated = await prisma.organization.update({
      where: { id: resolved.organizationId },
      data: {
        ai_settings: parsed.data,
      },
      select: { id: true, ai_settings: true },
    });

    return NextResponse.json({
      ok: true,
      settings: updated.ai_settings,
    });
  });
}
