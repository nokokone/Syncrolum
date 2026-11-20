import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';

export const runtime = 'nodejs';

// Image GIF transparente 1x1 pixel (43 octets)
const TRANSPARENT_1X1_GIF = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64',
);

export async function GET(_req: NextRequest, { params }: { params: Promise<{ logId: string }> }) {
  try {
    const { logId } = await params;

    if (logId) {
      await prisma.emailLog
        .update({
          where: { id: logId },
          data: {
            openCount: { increment: 1 },
            status: 'OPENED',
          },
        })
        .catch((err: unknown) => {
          log.debug('[Email Tracking] Log ID non trouvé pour ouverture', { logId, err });
        });
    }
  } catch (err) {
    log.error('[Email Tracking] Erreur tracking ouverture', { err });
  }

  return new NextResponse(TRANSPARENT_1X1_GIF, {
    status: 200,
    headers: {
      'Content-Type': 'image/gif',
      'Content-Length': String(TRANSPARENT_1X1_GIF.length),
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
      Pragma: 'no-cache',
      Expires: '0',
    },
  });
}
