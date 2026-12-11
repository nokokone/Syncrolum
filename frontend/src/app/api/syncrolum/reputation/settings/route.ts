export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { getOrCreateReputationSettings } from '@/lib/server/reputation/service';

const UpdateSettingsSchema = z.object({
  invitesMonthlyGoal: z.number().int().min(1).max(1000).optional(),
  reviewLinkSlug: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9-]+$/i, {
      message: 'Format de slug invalide (lettres, chiffres et tirets uniquement)',
    })
    .optional(),
  externalReviewUrl: z.string().trim().url().optional().nullable().or(z.literal('')),
  emailEnabled: z.boolean().optional(),
  smsEnabled: z.boolean().optional(),
  whatsappEnabled: z.boolean().optional(),
  sendDelay: z.enum(['IMMEDIATELY', '1_HOUR', '24_HOURS', '3_DAYS']).optional(),
  repeatInterval: z.enum(['NONE', '3_DAYS', '7_DAYS', '14_DAYS']).optional(),
  maxRetries: z.number().int().min(0).max(5).optional(),
  reviewsAiMode: z.enum(['OFF', 'SUGGESTIVE', 'AUTO_PILOT']).optional(),
  reviewsAiTone: z.enum(['PROFESSIONAL', 'FRIENDLY', 'CONCISE']).optional(),
  spamFilterEnabled: z.boolean().optional(),
  gbpConnected: z.boolean().optional(),
  gbpConfigJson: z.record(z.string(), z.unknown()).optional(),
  onboardingDismissed: z.boolean().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const org = await prisma.organization.findUnique({
      where: { id: auth.organizationId },
      select: { id: true, name: true, slug: true },
    });

    const settings = await getOrCreateReputationSettings(auth.organizationId, org?.slug);

    return NextResponse.json({ settings, organization: org });
  });
}

export async function PATCH(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = UpdateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    // Vérifier l'unicité du reviewLinkSlug s'il change
    if (parsed.data.reviewLinkSlug) {
      const conflict = await prisma.reputationSettings.findFirst({
        where: {
          reviewLinkSlug: parsed.data.reviewLinkSlug,
          organizationId: { not: auth.organizationId },
        },
      });
      if (conflict) {
        return NextResponse.json(
          { error: 'SLUG_ALREADY_EXISTS', message: 'Ce lien d’avis est déjà utilisé.' },
          { status: 409 },
        );
      }
    }

    const data: Record<string, unknown> = {};
    if (parsed.data.invitesMonthlyGoal !== undefined)
      data.invitesMonthlyGoal = parsed.data.invitesMonthlyGoal;
    if (parsed.data.reviewLinkSlug !== undefined) data.reviewLinkSlug = parsed.data.reviewLinkSlug;
    if (parsed.data.externalReviewUrl !== undefined)
      data.externalReviewUrl = parsed.data.externalReviewUrl || null;
    if (parsed.data.emailEnabled !== undefined) data.emailEnabled = parsed.data.emailEnabled;
    if (parsed.data.smsEnabled !== undefined) data.smsEnabled = parsed.data.smsEnabled;
    if (parsed.data.whatsappEnabled !== undefined)
      data.whatsappEnabled = parsed.data.whatsappEnabled;
    if (parsed.data.sendDelay !== undefined) data.sendDelay = parsed.data.sendDelay;
    if (parsed.data.repeatInterval !== undefined) data.repeatInterval = parsed.data.repeatInterval;
    if (parsed.data.maxRetries !== undefined) data.maxRetries = parsed.data.maxRetries;
    if (parsed.data.reviewsAiMode !== undefined) data.reviewsAiMode = parsed.data.reviewsAiMode;
    if (parsed.data.reviewsAiTone !== undefined) data.reviewsAiTone = parsed.data.reviewsAiTone;
    if (parsed.data.spamFilterEnabled !== undefined)
      data.spamFilterEnabled = parsed.data.spamFilterEnabled;
    if (parsed.data.gbpConnected !== undefined) data.gbpConnected = parsed.data.gbpConnected;
    if (parsed.data.gbpConfigJson !== undefined) data.gbpConfigJson = parsed.data.gbpConfigJson;
    if (parsed.data.onboardingDismissed !== undefined)
      data.onboardingDismissed = parsed.data.onboardingDismissed;

    const updated = await prisma.reputationSettings.upsert({
      where: { organizationId: auth.organizationId },
      create: {
        organizationId: auth.organizationId,
        reviewLinkSlug: parsed.data.reviewLinkSlug || `org-${auth.organizationId.slice(0, 8)}`,
        ...data,
      },
      update: data,
    });

    return NextResponse.json({ ok: true, settings: updated });
  });
}
