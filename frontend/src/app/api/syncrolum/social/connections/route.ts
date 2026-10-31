export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';
import { listSocialProviders } from '@/lib/syncrolum/social/registry';
import { encryptionConfigured } from '@/lib/syncrolum/social/crypto';

export async function GET(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const items = await prisma.socialConnection.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: [{ platform: 'asc' }, { createdAt: 'asc' }],
      select: {
        id: true,
        platform: true,
        accountName: true,
        accountId: true,
        pageId: true,
        isActive: true,
        totalPublished: true,
        totalFailed: true,
        lastPublishAt: true,
        lastErrorMessage: true,
        expiresAt: true,
        createdAt: true,
      },
    });
    return NextResponse.json({
      items,
      catalog: listSocialProviders().map((p) => ({
        key: p.key,
        name: p.name,
        tagline: p.tagline,
        brandColor: p.brandColor,
        envVars: p.envVars,
        publishHint: p.publishHint,
      })),
      encryptionConfigured: encryptionConfigured(),
    });
  });
}
