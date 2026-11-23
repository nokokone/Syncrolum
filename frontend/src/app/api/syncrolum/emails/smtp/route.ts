import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { encryptSmtpSecret } from '@/lib/syncrolum/email/smtp-crypto';

export const runtime = 'nodejs';

const SmtpConfigSchema = z.object({
  providerLabel: z.enum(['SES', 'QUEENSMTP', 'CUSTOM_SMTP']).default('CUSTOM_SMTP'),
  host: z.string().min(1),
  port: z.number().int().min(1).max(65535).default(587),
  secure: z.boolean().default(false),
  username: z.string().min(1),
  password: z.string().min(1).optional(),
  fromName: z.string().min(1),
  fromEmail: z.string().email(),
});

export async function GET(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: false });
    if (ctx instanceof NextResponse) return ctx;

    const config = await prisma.emailSmtpConfig.findFirst({
      where: { organizationId: ctx.organizationId },
      orderBy: { priority: 'asc' },
    });

    if (!config) {
      return NextResponse.json({ config: null });
    }

    return NextResponse.json({
      config: {
        id: config.id,
        providerLabel: config.providerLabel,
        host: config.host,
        port: config.port,
        secure: config.secure,
        username: config.username,
        fromName: config.fromName,
        fromEmail: config.fromEmail,
        isVerified: config.isVerified,
        lastTestedAt: config.lastTestedAt ? config.lastTestedAt.toISOString() : null,
        updatedAt: config.updatedAt.toISOString(),
      },
    });
  });
}

export async function PUT(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: false });
    if (ctx instanceof NextResponse) return ctx;

    const body = await req.json().catch(() => null);
    const parsed = SmtpConfigSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { providerLabel, host, port, secure, username, password, fromName, fromEmail } =
      parsed.data;

    const existing = await prisma.emailSmtpConfig.findFirst({
      where: { organizationId: ctx.organizationId },
      orderBy: { priority: 'asc' },
    });

    let effectiveEncryptedPass = existing?.encryptedPass || '';
    let isVerified = existing?.isVerified ?? false;

    // Si les paramètres hôte/port/user changent, on réinitialise isVerified
    if (
      existing &&
      (existing.host !== host ||
        existing.port !== port ||
        existing.username !== username ||
        (password && password.length > 0))
    ) {
      isVerified = false;
    }

    if (password) {
      effectiveEncryptedPass = encryptSmtpSecret(password);
    } else if (!effectiveEncryptedPass) {
      return NextResponse.json(
        {
          error: 'PASSWORD_REQUIRED',
          message: 'Mot de passe SMTP requis pour la première configuration.',
        },
        { status: 400 },
      );
    }

    const saved = existing
      ? await prisma.emailSmtpConfig.update({
          where: { id: existing.id },
          data: {
            providerLabel,
            host,
            port,
            secure,
            username,
            encryptedPass: effectiveEncryptedPass,
            fromName,
            fromEmail,
            isVerified,
          },
        })
      : await prisma.emailSmtpConfig.create({
          data: {
            organizationId: ctx.organizationId,
            providerLabel,
            host,
            port,
            secure,
            username,
            encryptedPass: effectiveEncryptedPass,
            fromName,
            fromEmail,
            isVerified: false,
          },
        });

    return NextResponse.json({
      ok: true,
      config: {
        id: saved.id,
        providerLabel: saved.providerLabel,
        host: saved.host,
        port: saved.port,
        secure: saved.secure,
        username: saved.username,
        fromName: saved.fromName,
        fromEmail: saved.fromEmail,
        isVerified: saved.isVerified,
        lastTestedAt: saved.lastTestedAt ? saved.lastTestedAt.toISOString() : null,
        updatedAt: saved.updatedAt.toISOString(),
      },
    });
  });
}

export async function DELETE(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: false });
    if (ctx instanceof NextResponse) return ctx;

    await prisma.emailSmtpConfig.deleteMany({
      where: { organizationId: ctx.organizationId },
    });

    return NextResponse.json({ ok: true });
  });
}
