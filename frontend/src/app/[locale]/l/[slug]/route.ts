// GET /l/[slug] - public redirect for a TriggerLink.
//
// Logs the click, increments totalClicks/uniqueClicks on the owning row,
// attaches to a Contact when `?c=<contactId>` is present and valid, and
// fires LINK_CLICKED automation (fire-and-forget) before 302ing to the
// destination URL. The query string is stripped from the destination so
// tracking params aren't passed through.
//
// Lives under /[locale]/l/[slug] because the next-intl middleware would
// otherwise redirect bare /l/<slug> to /<locale>/l/<slug>. The locale is
// ignored - this endpoint is URL-only, no UI.
export const runtime = 'nodejs';

import { createHash } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { fireAutomations } from '@/lib/syncrolum/automations';

function clientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

function hashIp(ip: string, salt: string): string {
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ locale: string; slug: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const { slug } = await params;
    const link = await prisma.triggerLink.findUnique({
      where: { slug },
      select: {
        id: true,
        organizationId: true,
        destinationUrl: true,
        isActive: true,
      },
    });
    if (!link || !link.isActive) {
      // Soft 404: redirect to the Syncrolum home instead of a bare 404
      // so a dead link is at least not a broken page.
      return NextResponse.redirect(new URL('/', req.url), 302);
    }

    const url = new URL(req.url);
    const contactIdParam = url.searchParams.get('c');
    const contactId = contactIdParam
      ? ((
          await prisma.contact.findFirst({
            where: { id: contactIdParam, organizationId: link.organizationId },
            select: { id: true },
          })
        )?.id ?? null)
      : null;

    const ip = clientIp(req);
    const ipHash = hashIp(ip, link.id);

    // Was this IP already recorded against this link? Determines unique
    // increment. We check for ANY prior click with the same ipHash on this
    // link; the hash is salted by linkId so cross-link counts don't leak.
    const prior = await prisma.triggerLinkClick.findFirst({
      where: { triggerLinkId: link.id, ipHash },
      select: { id: true },
    });
    const isUnique = !prior;

    // Insert the click + increment counters in one tx.
    try {
      await prisma.$transaction(async (tx) => {
        await tx.triggerLinkClick.create({
          data: {
            triggerLinkId: link.id,
            contactId,
            ipHash,
            userAgent: req.headers.get('user-agent')?.slice(0, 500) ?? null,
            referer: req.headers.get('referer')?.slice(0, 500) ?? null,
          },
        });
        await tx.triggerLink.update({
          where: { id: link.id },
          data: {
            totalClicks: { increment: 1 },
            ...(isUnique ? { uniqueClicks: { increment: 1 } } : {}),
          },
        });
      });
    } catch (e) {
      log.warn('trigger link click log failed', {
        linkId: link.id,
        err: e instanceof Error ? e.message : 'unknown',
      });
    }

    // Fire-and-forget automation.
    fireAutomations(link.organizationId, 'LINK_CLICKED', {
      triggerLinkId: link.id,
      triggerLinkSlug: slug,
      ...(contactId ? { contactId } : {}),
    });

    return NextResponse.redirect(link.destinationUrl, 302);
  });
}
