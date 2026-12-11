import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';
import {
  listProviderDescriptors,
  requireProvider,
  providerExists,
} from '@/lib/syncrolum/sms/registry';
import { encryptCredentials, encryptionConfigured } from '@/lib/syncrolum/sms/crypto';

export const runtime = 'nodejs';

const CreateSchema = z.object({
  providerKey: z.string().min(1),
  name: z.string().min(1).max(80),
  credentials: z.record(z.string(), z.unknown()),
  fromAddress: z.string().trim().max(120).optional().nullable(),
  allowedCountries: z.array(z.string().length(2).toUpperCase()).default([]),
  priority: z.number().int().min(0).max(1000).default(100),
});

export async function GET(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: false });
    if (ctx instanceof NextResponse) return ctx;
    const items = await prisma.smsProviderConfig.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
      select: {
        id: true,
        providerKey: true,
        name: true,
        fromAddress: true,
        allowedCountries: true,
        priority: true,
        isActive: true,
        totalSent: true,
        totalFailed: true,
        lastSendAt: true,
        lastErrorAt: true,
        lastErrorMessage: true,
        createdAt: true,
      },
    });
    return NextResponse.json({
      items,
      catalog: listProviderDescriptors(),
      encryptionConfigured: encryptionConfigured(),
    });
  });
}

export async function POST(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req);
    if (ctx instanceof NextResponse) return ctx;
    if (!encryptionConfigured()) {
      return jsonError('ENCRYPTION_NOT_CONFIGURED', 503);
    }
    const parsed = CreateSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const { providerKey, name, credentials, fromAddress, allowedCountries, priority } = parsed.data;

    if (!providerExists(providerKey)) return jsonError('UNKNOWN_PROVIDER', 400);
    const provider = requireProvider(providerKey);

    const check = provider.validateCredentials(credentials);
    if (!check.ok) {
      return NextResponse.json(
        { error: 'INVALID_CREDENTIALS', message: check.error },
        { status: 400 },
      );
    }
    // Isolation : un numéro d'envoi déjà actif dans une autre organisation ne
    // peut pas être réutilisé, sinon les SMS entrants ne savent plus à qui aller.
    const trimmedFrom = fromAddress?.trim();
    if (trimmedFrom) {
      const taken = await prisma.smsProviderConfig.findFirst({
        where: {
          fromAddress: trimmedFrom,
          isActive: true,
          organizationId: { not: ctx.organizationId },
        },
        select: { id: true },
      });
      if (taken) {
        return jsonError(
          'FROM_ADDRESS_IN_USE',
          409,
          "Ce numéro d'envoi est déjà utilisé par une autre organisation.",
        );
      }
    }

    const created = await prisma.smsProviderConfig.create({
      data: {
        organizationId: ctx.organizationId,
        providerKey,
        name,
        credentialsEnc: encryptCredentials(check.normalized),
        fromAddress: fromAddress?.trim() ?? null,
        allowedCountries,
        priority,
      },
      select: { id: true },
    });
    return NextResponse.json({ id: created.id }, { status: 201 });
  });
}
