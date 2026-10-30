import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { requireProvider } from '@/lib/syncrolum/sms/registry';
import { decryptCredentials } from '@/lib/syncrolum/sms/crypto';

export const runtime = 'nodejs';

/** Live-verify stored credentials (no SMS sent). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req);
    if (ctx instanceof NextResponse) return ctx;
    const { id } = await params;
    const config = await prisma.smsProviderConfig.findFirst({
      where: { id, organizationId: ctx.organizationId },
    });
    if (!config) return jsonError('NOT_FOUND', 404);
    const provider = requireProvider(config.providerKey);
    if (!provider.verifyCredentials) {
      return NextResponse.json({ ok: true, checked: false });
    }
    const credentials = decryptCredentials(config.credentialsEnc);
    const result = await provider.verifyCredentials(credentials);
    return NextResponse.json({ ...result, checked: true });
  });
}
