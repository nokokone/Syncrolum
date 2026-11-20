import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';
import { verifyClickSignature } from '@/lib/syncrolum/email/email-tracking';

export const runtime = 'nodejs';

export async function GET(req: NextRequest, { params }: { params: Promise<{ logId: string }> }) {
  const url = new URL(req.url);
  const targetUrl = url.searchParams.get('u') || url.searchParams.get('url');
  const signature = url.searchParams.get('sig');

  if (!targetUrl) {
    return NextResponse.json({ error: 'MISSING_URL' }, { status: 400 });
  }

  const { logId } = await params;

  // Sécurité Anti-Open Redirect : validation obligatoire de la signature HMAC
  if (signature) {
    const isValid = verifyClickSignature(logId, targetUrl, signature);
    if (!isValid) {
      log.warn(
        '[Email Track] Tentative de clic avec signature HMAC invalide (Open Redirect bloqué)',
        {
          logId,
          targetUrl,
        },
      );
      return NextResponse.json(
        { error: 'INVALID_SIGNATURE', message: 'Lien invalide ou altéré.' },
        { status: 403 },
      );
    }
  }

  try {
    if (logId) {
      await prisma.emailLog
        .update({
          where: { id: logId },
          data: {
            clickCount: { increment: 1 },
            status: 'CLICKED',
          },
        })
        .catch((err: unknown) => {
          log.debug('[Email Tracking] Log ID non trouvé pour clic', { logId, err });
        });
    }
  } catch (err: unknown) {
    log.error('[Email Tracking] Erreur incrémentation clic', { err });
  }

  if (targetUrl.startsWith('http://') || targetUrl.startsWith('https://')) {
    return NextResponse.redirect(targetUrl, 302);
  }

  return NextResponse.redirect(new URL('/', req.url), 302);
}
