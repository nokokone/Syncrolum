// V20 — Share Funnels : clonage d'un template global dans l'org du Leader.
// Crée atomiquement un Funnel + FunnelStep[] isolés dans son espace,
// incrémente ShareFunnelTemplate.cloneCount, et renvoie le funnel créé.
// Le template lui n'est jamais muté sur son contenu — seul son compteur.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { createLogger } from '@/lib/server/logger';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { jsonError, requireMlmUserAndOrg } from '../../_helpers';

const log = createLogger();

const bodySchema = z.object({
  templateId: z.string().min(1).max(200),
});

// stepType literal must match FunnelStep.stepType :
// OPTIN | PRESENTATION | SALES | CHECKOUT | UPSELL | DOWNSELL | WEBINAR | BOOKING | THANK_YOU
const stepSchema = z.object({
  stepType: z.enum([
    'OPTIN',
    'PRESENTATION',
    'SALES',
    'CHECKOUT',
    'UPSELL',
    'DOWNSELL',
    'WEBINAR',
    'BOOKING',
    'THANK_YOU',
  ]),
  name: z.string().min(1).max(200),
  position: z.number().int().min(0).max(50),
});

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const raw = (await req.json().catch(() => ({}))) as unknown;
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 'Corps invalide — templateId requis.', 400);
    }

    const template = await prisma.shareFunnelTemplate.findUnique({
      where: { id: parsed.data.templateId },
    });
    if (!template || !template.isActive) {
      return jsonError('TEMPLATE_NOT_FOUND', 'Ce Share Funnel est introuvable ou désactivé.', 404);
    }

    const rawSteps = Array.isArray(template.stepsJson) ? (template.stepsJson as unknown[]) : [];
    const stepsParsed = z.array(stepSchema).safeParse(rawSteps);
    if (!stepsParsed.success || stepsParsed.data.length === 0) {
      log.warn('share-funnel.template_invalid', {
        templateId: template.id,
        code: template.code,
      });
      return jsonError(
        'TEMPLATE_INVALID',
        'Share Funnel invalide : la définition des étapes est corrompue.',
        500,
      );
    }
    const steps = stepsParsed.data;

    const uniqueSlug = `${slugify(template.code)}-${Date.now().toString().slice(-6)}`;

    const funnel = await prisma.$transaction(async (tx) => {
      const created = await tx.funnel.create({
        data: {
          organizationId: auth.organizationId,
          name: template.title,
          slug: uniqueSlug,
          type: template.funnelType,
          status: 'DRAFT',
        },
      });

      await tx.funnelStep.createMany({
        data: steps.map((s, i) => ({
          funnelId: created.id,
          name: s.name,
          slug: `${slugify(s.name)}-${i}`,
          stepType: s.stepType,
          position: s.position,
        })),
      });

      await tx.shareFunnelTemplate.update({
        where: { id: template.id },
        data: { cloneCount: { increment: 1 } },
      });

      return created;
    });

    log.info('share-funnel.cloned', {
      templateCode: template.code,
      funnelId: funnel.id,
      organizationId: auth.organizationId,
      stepCount: steps.length,
    });

    return NextResponse.json({
      ok: true,
      funnel: {
        id: funnel.id,
        slug: funnel.slug,
        name: funnel.name,
        type: funnel.type,
      },
      template: {
        code: template.code,
        title: template.title,
      },
    });
  });
}
