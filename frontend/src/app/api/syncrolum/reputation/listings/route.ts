export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { ensureDefaultListings } from '@/lib/server/reputation/service';

const UpdateListingSchema = z.object({
  platform: z.enum(['GOOGLE', 'FACEBOOK', 'TRUSTPILOT', 'YELP', 'TRIPADVISOR']),
  status: z.enum(['CONNECTED', 'DISCONNECTED', 'PENDING_VERIFICATION']).optional(),
  url: z.string().trim().url().optional().nullable().or(z.literal('')),
  rating: z.number().min(0).max(5).optional().nullable(),
  reviewCount: z.number().int().min(0).optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    let listings = await prisma.reputationListing.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { platform: 'asc' },
    });

    if (listings.length === 0) {
      listings = await ensureDefaultListings(auth.organizationId);
    }

    return NextResponse.json({ listings });
  });
}

export async function PATCH(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = UpdateListingSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { platform, status, url, rating, reviewCount } = parsed.data;

    const data: Record<string, unknown> = {};
    if (status !== undefined) data.status = status;
    if (url !== undefined) data.url = url || null;
    if (rating !== undefined) data.rating = rating;
    if (reviewCount !== undefined) data.reviewCount = reviewCount;
    if (status === 'CONNECTED') data.lastSyncedAt = new Date();

    const listing = await prisma.reputationListing.upsert({
      where: {
        organizationId_platform: {
          organizationId: auth.organizationId,
          platform,
        },
      },
      create: {
        organizationId: auth.organizationId,
        platform,
        status: status || 'CONNECTED',
        url: url || null,
        rating: rating || null,
        reviewCount: reviewCount || null,
        lastSyncedAt: status === 'CONNECTED' ? new Date() : null,
      },
      update: data,
    });

    // Si GOOGLE connecté, synchroniser aussi ReputationSettings.gbpConnected
    if (platform === 'GOOGLE') {
      await prisma.reputationSettings.updateMany({
        where: { organizationId: auth.organizationId },
        data: { gbpConnected: listing.status === 'CONNECTED' },
      });
    }

    return NextResponse.json({ ok: true, listing });
  });
}
