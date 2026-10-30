// GET    /api/syncrolum/trigger-links/[id] - detail + recent clicks + daily counts
// PATCH  /api/syncrolum/trigger-links/[id] - rename, change destination, enable/disable
// DELETE /api/syncrolum/trigger-links/[id]
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../_helpers';

const PatchBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  destinationUrl: z.string().trim().url().max(2000).optional(),
  description: z.string().trim().max(400).nullable().optional(),
  isActive: z.boolean().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const link = await prisma.triggerLink.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        clicks: {
          orderBy: { clickedAt: 'desc' },
          take: 30,
          include: {
            // Join contact by hand downstream to keep schema loose.
          },
        },
      },
    });
    if (!link) return jsonError('NOT_FOUND', 404);

    // Resolve contact names for the clicks that have a contactId.
    const contactIds = Array.from(
      new Set(link.clicks.map((c) => c.contactId).filter((x): x is string => !!x)),
    );
    const contactsById = new Map<
      string,
      { firstName: string | null; lastName: string | null; email: string | null }
    >();
    if (contactIds.length > 0) {
      const contacts = await prisma.contact.findMany({
        where: { id: { in: contactIds }, organizationId: auth.organizationId },
        select: { id: true, firstName: true, lastName: true, email: true },
      });
      for (const c of contacts) {
        contactsById.set(c.id, {
          firstName: c.firstName,
          lastName: c.lastName,
          email: c.email,
        });
      }
    }

    // Build last-14-days clicks histogram.
    const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    const recent = await prisma.triggerLinkClick.findMany({
      where: { triggerLinkId: link.id, clickedAt: { gte: since } },
      select: { clickedAt: true },
    });
    const perDay: Record<string, number> = {};
    for (const c of recent) {
      const d = c.clickedAt.toISOString().slice(0, 10);
      perDay[d] = (perDay[d] ?? 0) + 1;
    }

    return NextResponse.json({
      link,
      clicks: link.clicks.map((c) => ({
        id: c.id,
        clickedAt: c.clickedAt,
        userAgent: c.userAgent,
        referer: c.referer,
        contact: c.contactId ? (contactsById.get(c.contactId) ?? null) : null,
      })),
      perDay,
    });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const row = await prisma.triggerLink.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    const updated = await prisma.triggerLink.update({
      where: { id },
      data: pickDefined(parsed.data),
    });
    return NextResponse.json({ ok: true, link: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const row = await prisma.triggerLink.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    await prisma.triggerLink.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
