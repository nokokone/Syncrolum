export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const ConnectAdAccountSchema = z.object({
  provider: z.enum(['GOOGLE_ADS', 'FACEBOOK_ADS']),
  accountId: z.string().min(1),
  accountName: z.string().min(1),
  currency: z.string().default('XOF'),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const connections = await prisma.adAccountConnection.findMany({
      where: { organizationId: auth.organizationId },
    });

    return NextResponse.json({ connections });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = ConnectAdAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Données invalides', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { provider, accountId, accountName, currency } = parsed.data;

    const connection = await prisma.adAccountConnection.upsert({
      where: { organizationId_provider: { organizationId: auth.organizationId, provider } },
      update: {
        accountId,
        accountName,
        currency,
        status: 'CONNECTED',
        lastSyncedAt: new Date(),
      },
      create: {
        organizationId: auth.organizationId,
        provider,
        accountId,
        accountName,
        currency,
        status: 'CONNECTED',
        lastSyncedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, connection });
  });
}

export async function DELETE(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const providerParam = (url.searchParams.get('provider') || '').toUpperCase();
    if (providerParam !== 'GOOGLE_ADS' && providerParam !== 'FACEBOOK_ADS') {
      return NextResponse.json({ error: 'Fournisseur inconnu' }, { status: 400 });
    }

    await prisma.adAccountConnection.deleteMany({
      where: { organizationId: auth.organizationId, provider: providerParam },
    });

    return NextResponse.json({ success: true, disconnected: providerParam });
  });
}
