import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { sendEmail } from '@/lib/syncrolum/emails/email-engine';
import { log } from '@/lib/server/observability/log';

export const runtime = 'nodejs';

const ResendEmailSchema = z.object({
  from: z.string().min(3),
  to: z.union([z.string().email(), z.array(z.string().email()).min(1)]),
  subject: z.string().min(1),
  html: z.string().optional(),
  text: z.string().optional(),
  reply_to: z.string().optional(),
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
 * Permet d'envoyer des emails via clé d'API (Bearer sk_sync_...) sur votre propre relais SMTP
 */
export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    let organizationId: string | null = null;

    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '').trim();
      // Recherche de l'organisation associée à la clé API ou par slug/id
      if (token.startsWith('sk_sync_')) {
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

    // Fallback: première organisation active si non spécifié
    if (!organizationId) {
      const fallbackOrg = await prisma.organization.findFirst({
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      });
      if (!fallbackOrg) {
        return NextResponse.json(
          { statusCode: 401, message: 'Clé API invalide ou organisation introuvable' },
          { status: 401 },
        );
      }
      organizationId = fallbackOrg.id;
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

    const { from, to, subject, html, text, reply_to, attachments } = parsed.data;

    const result = await sendEmail({
      organizationId,
      from,
      to,
      subject,
      html,
      text,
      replyTo: reply_to,
      attachments,
      trackOpens: true,
      trackClicks: true,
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

    // Format de réponse officiel de Resend
    return NextResponse.json(
      {
        id: result.id,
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
