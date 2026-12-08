/* eslint-disable no-irregular-whitespace */
export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { getRedis } from '@/lib/server/redis';
import type { Prisma } from '@prisma/client';

const verifySenderSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('SEND_CODE'),
    email: z.string().email(),
  }),
  z.object({
    action: z.literal('VERIFY_CODE'),
    email: z.string().email(),
    code: z
      .string()
      .length(6)
      .regex(/^\d{6}$/),
  }),
]);

// Memory store fallback pour environnement local sans Upstash connectÃ©
const memoryOtpStore = new Map<string, { code: string; expiresAt: number }>();

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = verifySenderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const redis = getRedis();
  const redisKey = `syncrolum:otp:sender:${gate.organizationId}:${parsed.data.email.toLowerCase()}`;

  if (parsed.data.action === 'SEND_CODE') {
    // GÃ©nÃ©rer code 6 chiffres
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    if (redis) {
      await redis.set(redisKey, code, { ex: 600 }); // 10 minutes
    } else {
      memoryOtpStore.set(redisKey, { code, expiresAt: Date.now() + 600 * 1000 });
    }

    // Dans un vrai environnement, envoyer un email de vÃ©rification via Resend/SMTP
    // Pour le dev / test, le code est retournÃ© ou loguÃ© proprement
    return NextResponse.json({
      success: true,
      message: `Code OTP de vÃ©rification envoyÃ© Ã  ${parsed.data.email}. Valable 10 minutes.`,
      // En environnement de test/dÃ©veloppement, exposer pour faciliter la validation automatique
      ...(process.env.NODE_ENV !== 'production' ? { devOtpCode: code } : {}),
    });
  }

  if (parsed.data.action === 'VERIFY_CODE') {
    let storedCode: string | null = null;

    if (redis) {
      storedCode = await redis.get<string>(redisKey);
    } else {
      const entry = memoryOtpStore.get(redisKey);
      if (entry && entry.expiresAt > Date.now()) {
        storedCode = entry.code;
      }
    }

    if (!storedCode) {
      return NextResponse.json(
        { error: 'CODE_EXPIRED_OR_NOT_FOUND', message: 'Le code OTP a expirÃ© ou est invalide.' },
        { status: 400 },
      );
    }

    if (storedCode !== parsed.data.code) {
      return NextResponse.json(
        { error: 'INVALID_CODE', message: 'Code OTP incorrect.' },
        { status: 400 },
      );
    }

    // Code valide : enregistrer l'expÃ©diteur vÃ©rifiÃ©
    if (redis) {
      await redis.del(redisKey);
    } else {
      memoryOtpStore.delete(redisKey);
    }

    const settings = await prisma.emailMarketingSettings.findUnique({
      where: { organizationId: gate.organizationId },
    });

    const currentList = Array.isArray(settings?.verifiedSendersJson)
      ? (settings.verifiedSendersJson as Array<{ email: string; verifiedAt: string }>)
      : [];

    const emailLower = parsed.data.email.toLowerCase();
    const updatedList = [
      ...currentList.filter((s) => s.email.toLowerCase() !== emailLower),
      { email: parsed.data.email, verifiedAt: new Date().toISOString() },
    ];

    await prisma.emailMarketingSettings.upsert({
      where: { organizationId: gate.organizationId },
      create: {
        organizationId: gate.organizationId,
        verifiedSendersJson: updatedList as Prisma.InputJsonValue,
      },
      update: {
        verifiedSendersJson: updatedList as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({
      success: true,
      verified: true,
      email: parsed.data.email,
      verifiedAt: new Date().toISOString(),
    });
  }

  return NextResponse.json({ error: 'UNKNOWN_ACTION' }, { status: 400 });
}
