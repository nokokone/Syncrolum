// GET /api/public/qr/[id] — redirect with scan tracking
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;

  const qr = await prisma.siteQrCode.findUnique({
    where: { id },
  });

  if (!qr) {
    return new Response('QR Code Introuvable', { status: 404 });
  }

  // Fire-and-forget scan counter increment
  prisma.siteQrCode
    .update({
      where: { id },
      data: {
        scansCount: { increment: 1 },
      },
    })
    .catch(() => {});

  return NextResponse.redirect(qr.targetUrl, 302);
}
