import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import nodemailer from 'nodemailer';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { decryptSmtpSecret } from '@/lib/syncrolum/email/smtp-crypto';
import { assertSafeSmtpHost } from '@/lib/syncrolum/email/anti-ssrf';

export const runtime = 'nodejs';

const SmtpTestSchema = z.object({
  testToEmail: z.string().email(),
});

export async function POST(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: false });
    if (ctx instanceof NextResponse) return ctx;

    const body = await req.json().catch(() => null);
    const parsed = SmtpTestSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { testToEmail } = parsed.data;

    const config = await prisma.emailSmtpConfig.findFirst({
      where: { organizationId: ctx.organizationId },
      orderBy: { priority: 'asc' },
    });

    if (!config) {
      return NextResponse.json(
        {
          error: 'CONFIG_NOT_FOUND',
          message: 'Aucun serveur SMTP configuré pour cette organisation.',
        },
        { status: 404 },
      );
    }

    // 1. Validation Anti-SSRF
    try {
      await assertSafeSmtpHost(config.host);
    } catch (ssrfErr: unknown) {
      return NextResponse.json(
        {
          error: 'SSRF_BLOCKED',
          message: ssrfErr instanceof Error ? ssrfErr.message : 'Hôte SMTP interdit.',
        },
        { status: 400 },
      );
    }

    // 2. Déchiffrement AES-256-GCM
    let plaintextPass: string;
    try {
      plaintextPass = decryptSmtpSecret(config.encryptedPass);
    } catch {
      return NextResponse.json(
        { error: 'DECRYPTION_FAILED', message: 'Impossible de déchiffrer le mot de passe SMTP.' },
        { status: 500 },
      );
    }

    // 3. Test de connexion Nodemailer avec timeouts stricts
    try {
      const transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: {
          user: config.username,
          pass: plaintextPass,
        },
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 10000,
      });

      // Handshake initial
      await transporter.verify();

      // Envoi du mail de test
      await transporter.sendMail({
        from: `"${config.fromName}" <${config.fromEmail}>`,
        to: testToEmail,
        subject: '✅ [Syncrolum] Test de connexion SMTP réussi !',
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
            <h2 style="color: #10b981;">Connexion SMTP Opérationnelle</h2>
            <p>Félicitations, votre relais SMTP <strong>${config.providerLabel}</strong> (${config.host}:${config.port}) est correctement configuré et prêt à expédier vos campagnes et séquences d'emails.</p>
            <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
            <p style="font-size: 12px; color: #6b7280;">Test déclenché depuis Syncrolum Email Engine • ${new Date().toISOString()}</p>
          </div>
        `,
      });

      // Mise à jour de la vérification en base
      const updated = await prisma.emailSmtpConfig.update({
        where: { id: config.id },
        data: {
          isVerified: true,
          lastTestedAt: new Date(),
        },
      });

      return NextResponse.json({
        ok: true,
        message: `Email de test envoyé avec succès à ${testToEmail}.`,
        isVerified: updated.isVerified,
        lastTestedAt: updated.lastTestedAt?.toISOString(),
      });
    } catch (testErr: unknown) {
      const errorMsg = testErr instanceof Error ? testErr.message : String(testErr);

      await prisma.emailSmtpConfig.update({
        where: { id: config.id },
        data: {
          isVerified: false,
          lastTestedAt: new Date(),
        },
      });

      return NextResponse.json(
        {
          ok: false,
          error: 'SMTP_TEST_FAILED',
          message: `Échec du test SMTP : ${errorMsg}`,
        },
        { status: 422 },
      );
    }
  });
}
