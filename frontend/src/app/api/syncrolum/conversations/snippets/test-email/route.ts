export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { enqueueOutbox } from '@/lib/server/outbox';
import { enforceOrgRateLimit } from '@/lib/server/middleware/rate-limit-by-orgid';

const TestEmailSnippetSchema = z.object({
  toEmail: z.string().trim().email('Adresse email du destinataire invalide'),
  fromEmail: z.string().trim().email().optional().nullable(),
  subject: z.string().trim().min(1, "L'objet de l'email est obligatoire"),
  body: z.string().trim().min(1, "Le corps de l'email est obligatoire"),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    // V5 §F-S6 — per-org 'email' bucket pour couper un script qui envoie
    // en boucle un email de test (coût Resend + risque réputation domaine).
    const limited = await enforceOrgRateLimit(auth.organizationId, 'email');
    if (limited) return limited;

    const json = await req.json().catch(() => null);
    const parsed = TestEmailSnippetSchema.safeParse(json);
    if (!parsed.success) {
      return jsonError('INVALID_INPUT', 400, parsed.error.issues[0]?.message);
    }

    const { toEmail, subject, body } = parsed.data;

    try {
      const formattedHtml = `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b;">
        <div style="background-color: #0d9488; color: white; padding: 12px 16px; border-radius: 6px 6px 0 0; font-weight: 600; font-size: 14px;">
          Aperçu de l'Extrait Syncrolum (Mode Test)
        </div>
        <div style="padding: 20px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 6px 6px; background-color: #ffffff;">
          ${body.replace(/\n/g, '<br/>')}
        </div>
        <div style="font-size: 12px; color: #64748b; margin-top: 12px; text-align: center;">
          Envoyé depuis le module Conversations de Syncrolum
        </div>
      </div>`;

      await prisma.emailJob.create({
        data: {
          organizationId: auth.organizationId,
          to: toEmail,
          subject: `[TEST] ${subject}`,
          html: formattedHtml,
          text: body,
          status: 'PENDING',
        },
      });

      try {
        await prisma.$transaction(async (tx) => {
          await enqueueOutbox(tx, {
            kind: 'email.contact_lead',
            payload: {
              to: toEmail,
              subject: `[TEST] ${subject}`,
              html: formattedHtml,
            },
          });
        });
      } catch {
        // Non-blocking fallback
      }

      return NextResponse.json({ success: true, message: 'Email de test envoyé avec succès' });
    } catch (err: unknown) {
      return jsonError(
        'SEND_FAILED',
        500,
        (err instanceof Error ? err.message : undefined) || "Échec de l'envoi de l'email de test",
      );
    }
  });
}
