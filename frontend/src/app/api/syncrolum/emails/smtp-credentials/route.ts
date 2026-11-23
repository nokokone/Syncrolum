export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';

const CreateSmtpCredentialSchema = z.object({
  name: z.string().trim().min(1).max(100),
  allowedDomainId: z.string().optional().nullable(),
});

export async function GET(req: NextRequest) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const credentials = await prisma.emailSmtpCredential.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        username: true,
        allowedDomainId: true,
        isActive: true,
        lastUsedAt: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      credentials,
      serverInfo: {
        host: 'smtp.syncrolum.com',
        ports: [587, 465, 2525],
        security: 'STARTTLS (587) ou SSL/TLS (465)',
      },
    });
  });
}

export async function POST(req: NextRequest) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateSmtpCredentialSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { name, allowedDomainId } = parsed.data;

    // Génération du username unique et du password
    const username = `sync_smtp_${crypto.randomBytes(6).toString('hex')}`;
    const clearPassword = `sync_sec_${crypto.randomBytes(16).toString('hex')}`;
    const passwordHash = crypto.createHash('sha256').update(clearPassword).digest('hex');

    const credential = await prisma.emailSmtpCredential.create({
      data: {
        organizationId: auth.organizationId,
        name,
        username,
        passwordHash,
        allowedDomainId: allowedDomainId ?? null,
        isActive: true,
      },
    });

    return NextResponse.json({
      credential: {
        id: credential.id,
        name: credential.name,
        username: credential.username,
        allowedDomainId: credential.allowedDomainId,
        isActive: credential.isActive,
        createdAt: credential.createdAt,
      },
      clearPassword, // Retourné une seule fois à la création
      serverInfo: {
        host: 'smtp.syncrolum.com',
        port: 587,
      },
    });
  });
}

export async function DELETE(req: NextRequest) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return jsonError('MISSING_ID', 400);

    const cred = await prisma.emailSmtpCredential.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!cred) return jsonError('NOT_FOUND', 404);

    await prisma.emailSmtpCredential.delete({ where: { id } });

    return NextResponse.json({ success: true });
  });
}
