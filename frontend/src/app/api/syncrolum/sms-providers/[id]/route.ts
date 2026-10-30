import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { requireProvider } from '@/lib/syncrolum/sms/registry';
import { encryptCredentials, encryptionConfigured } from '@/lib/syncrolum/sms/crypto';

export const runtime = 'nodejs';

const PatchSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  fromAddress: z.string().trim().max(120).nullable().optional(),
  allowedCountries: z.array(z.string().length(2).toUpperCase()).optional(),
  priority: z.number().int().min(0).max(1000).optional(),
  isActive: z.boolean().optional(),
  // Full credentials replacement — optional (don't require every PATCH to resend them).
  credentials: z.record(z.string(), z.unknown()).optional(),
});

type PatchData = {
  name?: string;
  fromAddress?: string | null;
  allowedCountries?: string[];
  priority?: number;
  isActive?: boolean;
  credentialsEnc?: string;
};

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req);
    if (ctx instanceof NextResponse) return ctx;
    const { id } = await params;
    const existing = await prisma.smsProviderConfig.findFirst({
      where: { id, organizationId: ctx.organizationId },
      select: { id: true, providerKey: true },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const data: PatchData = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.fromAddress !== undefined) data.fromAddress = parsed.data.fromAddress;
    if (parsed.data.allowedCountries !== undefined)
      data.allowedCountries = parsed.data.allowedCountries;
    if (parsed.data.priority !== undefined) data.priority = parsed.data.priority;
    if (parsed.data.isActive !== undefined) data.isActive = parsed.data.isActive;

    if (parsed.data.credentials) {
      if (!encryptionConfigured()) return jsonError('ENCRYPTION_NOT_CONFIGURED', 503);
      const provider = requireProvider(existing.providerKey);
      const check = provider.validateCredentials(parsed.data.credentials);
      if (!check.ok) {
        return NextResponse.json(
          { error: 'INVALID_CREDENTIALS', message: check.error },
          { status: 400 },
        );
      }
      data.credentialsEnc = encryptCredentials(check.normalized);
    }

    await prisma.smsProviderConfig.update({ where: { id }, data });
    return NextResponse.json({ ok: true });
  });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req);
    if (ctx instanceof NextResponse) return ctx;
    const { id } = await params;
    const existing = await prisma.smsProviderConfig.findFirst({
      where: { id, organizationId: ctx.organizationId },
      select: { id: true },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);
    await prisma.smsProviderConfig.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
