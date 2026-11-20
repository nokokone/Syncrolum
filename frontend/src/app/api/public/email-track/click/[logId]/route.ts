import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';

export const runtime = 'nodejs';

export async function GET(req: NextRequest, { params }: { params: Promise<{ logId: string }> }) {
  const url = new URL(req.url);
  const targetUrl = url.searchParams.get('url');

  try {
    const { logId } = await params;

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
  } catch (err) {
    log.error('[Email Tracking] Erreur tracking clic', { err });
  }

  // Redirection immédiate vers l'URL d'origine
  if (targetUrl && (targetUrl.startsWith('http://') || targetUrl.startsWith('https://'))) {
    return NextResponse.redirect(targetUrl, 302);
  }

  return NextResponse.redirect(new URL('/', req.url), 302);
}
