export const runtime = 'nodejs';

import { createHash } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { fireAutomations } from '@/lib/syncrolum/automations';

function clientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

function hashIp(ip: string, salt: string): string {
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ shortCode: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const { shortCode } = await params;

    const link = await prisma.triggerLink.findUnique({
      where: { slug: shortCode },
      select: {
        id: true,
        organizationId: true,
        destinationUrl: true,
        isActive: true,
        uniqueClicks: true,
      },
    });

    if (!link || !link.isActive) {
      return NextResponse.redirect(new URL('/', req.url), 302);
    }

    const url = new URL(req.url);
    const contactIdParam = url.searchParams.get('c');
    let contactId: string | null = null;

    if (contactIdParam) {
      const contact = await prisma.contact.findFirst({
        where: { id: contactIdParam, organizationId: link.organizationId },
        select: { id: true },
      });
      if (contact) {
        contactId = contact.id;
      }
    }

    const ip = clientIp(req);
    const ipHash = hashIp(ip, link.id);
    const userAgent = req.headers.get('user-agent') ?? null;
    const referer = req.headers.get('referer') ?? null;

    // Check if unique click by ipHash
    const priorClick = await prisma.triggerLinkClick.findFirst({
      where: { triggerLinkId: link.id, ipHash },
      select: { id: true },
    });

    await prisma.$transaction([
      prisma.triggerLinkClick.create({
        data: {
          triggerLinkId: link.id,
          contactId,
          ipHash,
          userAgent,
          referer,
        },
      }),
      prisma.triggerLink.update({
        where: { id: link.id },
        data: {
          totalClicks: { increment: 1 },
          ...(priorClick ? {} : { uniqueClicks: { increment: 1 } }),
        },
      }),
    ]);

    // Fire automations asynchronously
    try {
      fireAutomations(link.organizationId, 'LINK_CLICKED' as any, {
        triggerLinkId: link.id,
        contactId: contactId || undefined,
      }).catch(() => {});
    } catch {
      // Non-blocking
    }

    return NextResponse.redirect(new URL(link.destinationUrl), 302);
  });
}
