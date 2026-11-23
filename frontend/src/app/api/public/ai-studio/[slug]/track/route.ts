// POST /api/public/ai-studio/[slug]/track
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import crypto from 'crypto';
import { prisma } from '@/lib/server/prisma';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

const TrackSchema = z.object({
  eventType: z.enum(['PAGE_VIEW', 'FORM_SUBMIT', 'CTA_CLICK', 'CHECKOUT_START', 'CUSTOM']),
  path: z.string().trim().max(256).default('/'),
  referrer: z.string().trim().max(512).optional(),
  utmSource: z.string().trim().max(128).optional(),
  utmMedium: z.string().trim().max(128).optional(),
  utmCampaign: z.string().trim().max(128).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

function computeVisitorHash(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  const realIp = req.headers.get('x-real-ip');
  const ip = (forwarded ? (forwarded.split(',')[0] || '').trim() : realIp) || '127.0.0.1';
  const ua = req.headers.get('user-agent') || 'unknown';
  const salt = process.env.ANALYTICS_SALT || 'syncrolum-ai-studio-visitor-salt';

  return crypto
    .createHash('sha256')
    .update(`${ip}:${ua}:${salt}`)
    .digest('hex');
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  try {
    const { slug } = await params;
    if (!slug) {
      return NextResponse.json({ error: 'Slug requis' }, { status: 400, headers: corsHeaders });
    }

    const body = await req.json().catch(() => ({}));
    const parsed = TrackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Données de télémétrie invalides', issues: parsed.error.issues },
        { status: 400, headers: corsHeaders },
      );
    }

    // 1. Résolution du projet (par slug de projet, publicSlug de déploiement, ou customDomain)
    const project = await prisma.aIStudioProject.findFirst({
      where: {
        OR: [
          { slug },
          { customDomain: slug },
          { deployments: { some: { publicSlug: slug } } },
        ],
      },
      select: {
        id: true,
        organizationId: true,
        deployments: {
          where: { status: 'LIVE' },
          select: { id: true },
          take: 1,
        },
      },
    });

    if (!project) {
      return NextResponse.json({ error: 'Projet introuvable' }, { status: 404, headers: corsHeaders });
    }

    const visitorHash = computeVisitorHash(req);
    const liveDeploymentId = project.deployments[0]?.id || null;

    // 2. Enregistrement de l'événement réel en base
    await prisma.aIStudioAnalyticsEvent.create({
      data: {
        projectId: project.id,
        organizationId: project.organizationId,
        deploymentId: liveDeploymentId,
        eventType: parsed.data.eventType,
        path: parsed.data.path || '/',
        referrer: parsed.data.referrer || null,
        utmSource: parsed.data.utmSource || null,
        utmMedium: parsed.data.utmMedium || null,
        utmCampaign: parsed.data.utmCampaign || null,
        visitorHash,
        metadataJson: (parsed.data.metadata || {}) as any,
      },
    });

    return NextResponse.json({ success: true }, { headers: corsHeaders });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erreur interne de télémétrie' },
      { status: 500, headers: corsHeaders },
    );
  }
}
