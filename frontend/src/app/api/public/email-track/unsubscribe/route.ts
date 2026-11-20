import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';
import { verifyUnsubscribeToken } from '@/lib/syncrolum/email/email-tracking';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const token = url.searchParams.get('t');

  if (!token) {
    return new NextResponse(
      renderHtmlResponse(
        'Lien invalide',
        'Le lien de désabonnement est incomplet ou manquant.',
        false,
      ),
      { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }

  const payload = verifyUnsubscribeToken(token);
  if (!payload) {
    return new NextResponse(
      renderHtmlResponse(
        'Lien expiré ou altéré',
        'La signature de ce lien de désabonnement est invalide.',
        false,
      ),
      { status: 403, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }

  const { organizationId, email } = payload;

  try {
    await prisma.emailSuppression.upsert({
      where: {
        organizationId_email: {
          organizationId,
          email,
        },
      },
      create: {
        organizationId,
        email,
        reason: 'UNSUBSCRIBED',
      },
      update: {
        reason: 'UNSUBSCRIBED',
      },
    });

    log.info('[Email Track] Contact désabonné avec succès', { organizationId, email });

    return new NextResponse(
      renderHtmlResponse(
        'Désabonnement confirmé',
        `L'adresse <strong>${escapeHtml(email)}</strong> a été retirée de nos listes d'envoi. Vous ne recevrez plus d'emails de notre part.`,
        true,
      ),
      { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  } catch (err: unknown) {
    log.error('[Email Track] Erreur enregistrement désabonnement', { organizationId, email, err });
    return new NextResponse(
      renderHtmlResponse(
        'Erreur serveur',
        'Une erreur est survenue lors de votre désabonnement. Veuillez réessayer.',
        false,
      ),
      { status: 500, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderHtmlResponse(title: string, message: string, success: boolean): string {
  const iconSvg = success
    ? '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>'
    : '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} - Syncrolum</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 32px; max-width: 480px; width: 100%; text-align: center; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5); }
    .icon { margin-bottom: 20px; }
    h1 { font-size: 20px; margin: 0 0 12px; color: #ffffff; }
    p { font-size: 14px; line-height: 1.6; color: #94a3b8; margin: 0; }
    strong { color: #f1f5f9; }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">${iconSvg}</div>
    <h1>${escapeHtml(title)}</h1>
    <p>${message}</p>
  </div>
</body>
</html>`;
}
