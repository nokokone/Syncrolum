export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';
import { getOrCreateReputationSettings } from '@/lib/server/reputation/service';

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

    const host = req.headers.get('host') || 'localhost:3003';
    const proto = req.headers.get('x-forwarded-proto') || 'http';
    const origin = `${proto}://${host}`;
    const targetUrl = `${origin}/t/${settings.reviewLinkSlug}`;

    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(
      targetUrl,
    )}&size=360x360&color=0d9488&bgcolor=ffffff&format=png`;

    const svgQrUrl = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(
      targetUrl,
    )}&size=360x360&color=0d9488&bgcolor=ffffff&format=svg`;

    return NextResponse.json({
      targetUrl,
      reviewLinkSlug: settings.reviewLinkSlug,
      qrImageUrl,
      svgQrUrl,
      organizationName: org?.name || 'Mon Entreprise',
    });
  });
}
