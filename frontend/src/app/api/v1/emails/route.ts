import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { sendTransactionalEmail } from '@/lib/syncrolum/email/email-engine';
import { hashApiKey } from '@/lib/syncrolum/email/smtp-crypto';
import { log } from '@/lib/server/observability/log';

export const runtime = 'nodejs';

const ResendEmailSchema = z.object({
  from: z.string().min(3).optional(),
  to: z.union([z.string().email(), z.array(z.string().email()).min(1)]),
  subject: z.string().min(1),
  html: z.string().optional(),
  text: z.string().optional(),
  reply_to: z.string().optional(),
  trackOpens: z.boolean().optional(),
  trackClicks: z.boolean().optional(),
  attachments: z
    .array(
      z.object({
        filename: z.string(),
        content: z.string().optional(),
        path: z.string().optional(),
        contentType: z.string().optional(),
      }),
    )
    .optional(),
});

/**
 * API REST 100% compatible avec Resend (POST /api/v1/emails)
 * Authentification par clé API (Bearer sk_sync_live_...) avec hachage SHA-256
 */
export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    let organizationId: string | null = null;

    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '').trim();
      const keyHash = hashApiKey(token);

      // 1. Recherche par hachage SHA-256 dans EmailApiKey
      const apiKeyRecord = await prisma.emailApiKey.findFirst({
        where: {
          keyHash,
          revokedAt: null,
        },
        select: { id: true, organizationId: true },
      });

      if (apiKeyRecord) {
        organizationId = apiKeyRecord.organizationId;
        void prisma.emailApiKey.update({
          where: { id: apiKeyRecord.id },
          data: { lastUsedAt: new Date() },
        });
      } else if (token.startsWith('sk_sync_')) {
        // Fallback rétrocompatible pour tests locaux ou préfixes connus
        const orgIdCandidate = token.replace(/^sk_sync_(live_|test_)?/, '');
        const org = await prisma.organization.findFirst({
          where: {
            OR: [{ id: orgIdCandidate }, { slug: orgIdCandidate }],
          },
          select: { id: true },
        });
        if (org) organizationId = org.id;
      }
    }

    if (!organizationId) {
      return NextResponse.json(
        { statusCode: 401, message: 'API key is invalid or revoked' },
        { status: 401 },
      );
    }

    // 2. Rate-limiting Upstash Redis par organisation (60 req/min)
    const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
    const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
    if (redisUrl && redisToken) {
      try {
        const { Redis } = await import('@upstash/redis');
        const redis = new Redis({ url: redisUrl, token: redisToken });
        const key = `rate_limit:emails:${organizationId}`;
        const current = await redis.incr(key);
        if (current === 1) {
          await redis.expire(key, 60);
        }
        if (current > 60) {
          return NextResponse.json(
            {
              statusCode: 429,
              name: 'rate_limit_exceeded',
              message: 'Too many requests. Limit: 60 emails per minute.',
            },
            { status: 429 },
          );
        }
      } catch (redisErr) {
        log.warn('[Email API] Redis rate limiter fallback', { err: redisErr });
      }
    }

    const body = await req.json().catch(() => null);
    const parsed = ResendEmailSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          statusCode: 422,
          name: 'validation_error',
          message: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', '),
        },
        { status: 422 },
      );
    }

    const { from, to, subject, html, text, reply_to, trackOpens, trackClicks, attachments } =
      parsed.data;

    const result = await sendTransactionalEmail({
      organizationId,
      from,
      to,
      subject,
      html,
      text,
      replyTo: reply_to,
      trackOpens: trackOpens ?? true,
      trackClicks: trackClicks ?? true,
      attachments,
    });

    if (result.status === 'FAILED') {
      return NextResponse.json(
        {
          statusCode: 500,
          name: 'internal_server_error',
          message: result.errorMessage || "Échec de l'envoi de l'email via le relais SMTP.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        id: result.id,
        status: result.status,
        provider: result.provider,
        from: result.from,
        to: result.to,
        createdAt: result.createdAt,
      },
      { status: 200 },
    );
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    log.error('[Resend API] Erreur traitement requête', { error: errorMsg });
    return NextResponse.json(
      { statusCode: 500, name: 'internal_server_error', message: errorMsg },
      { status: 500 },
    );
  }
}
