export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { assertSafePublicUrl } from '@/lib/syncrolum/ai/parsers/web-parser';
import type { Prisma } from '@prisma/client';

const importSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('URL'),
    name: z.string().min(1).max(120),
    url: z.string().url(),
    category: z.string().optional().default('CUSTOM'),
  }),
  z.object({
    type: z.literal('CAMPAIGN'),
    name: z.string().min(1).max(120),
    campaignId: z.string().min(1),
    category: z.string().optional().default('CUSTOM'),
  }),
]);

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = importSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  if (parsed.data.type === 'CAMPAIGN') {
    const campaign = await prisma.emailCampaign.findFirst({
      where: { id: parsed.data.campaignId, organizationId: gate.organizationId },
    });
    if (!campaign) {
      return NextResponse.json({ error: 'CAMPAIGN_NOT_FOUND' }, { status: 404 });
    }

    const template = await prisma.emailTemplate.create({
      data: {
        organizationId: gate.organizationId,
        name: parsed.data.name,
        category: parsed.data.category,
        htmlContent: campaign.htmlContent,
        designJson: campaign.designJson as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({ template }, { status: 201 });
  }

  if (parsed.data.type === 'URL') {
    let safeUrl: URL;
    try {
      safeUrl = assertSafePublicUrl(parsed.data.url);
    } catch (err) {
      return NextResponse.json(
        {
          error: 'SSRF_BLOCKED',
          message: err instanceof Error ? err.message : 'URL non autorisÃ©e.',
        },
        { status: 400 },
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000); // 8s timeout

    let html = '';
    try {
      const response = await fetch(safeUrl.toString(), {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Syncrolum-Template-Importer/1.0 (+https://syncrolum.com)',
          Accept: 'text/html,application/xhtml+xml',
        },
      });

      if (!response.ok) {
        return NextResponse.json(
          { error: 'FETCH_FAILED', message: `Erreur HTTP ${response.status} lors de l'import.` },
          { status: 502 },
        );
      }

      html = await response.text();
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      return NextResponse.json(
        {
          error: isTimeout ? 'TIMEOUT' : 'FETCH_ERROR',
          message: isTimeout
            ? "Le dÃ©lai d'attente de 8s a expirÃ© lors de la rÃ©cupÃ©ration du modÃ¨le."
            : 'Impossible de joindre le serveur distant.',
        },
        { status: 504 },
      );
    } finally {
      clearTimeout(timeout);
    }

    // CrÃ©ation du template importÃ©
    const template = await prisma.emailTemplate.create({
      data: {
        organizationId: gate.organizationId,
        name: parsed.data.name,
        category: parsed.data.category,
        htmlContent: html,
        designJson: {
          importedFrom: safeUrl.hostname,
          importedAt: new Date().toISOString(),
        },
      },
    });

    return NextResponse.json({ template }, { status: 201 });
  }

  return NextResponse.json({ error: 'UNKNOWN_TYPE' }, { status: 400 });
}
