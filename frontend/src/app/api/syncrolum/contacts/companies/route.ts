// GET  /api/syncrolum/contacts/companies — list companies
// POST /api/syncrolum/contacts/companies — create company
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreateCompanySchema = z.object({
  name: z.string().trim().min(1).max(200),
  phone: z.string().trim().max(40).optional().nullable(),
  email: z.string().trim().email().max(200).optional().nullable(),
  website: z.string().trim().max(250).optional().nullable(),
  description: z.string().max(2000).optional().nullable(),
  streetAddress: z.string().max(200).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  state: z.string().max(100).optional().nullable(),
  postalCode: z.string().max(30).optional().nullable(),
  country: z.string().max(100).optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const search = url.searchParams.get('search')?.trim() || '';

    const items = await prisma.crmCompany.findMany({
      where: {
        organizationId: auth.organizationId,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { city: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        _count: { select: { contacts: true } },
      },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({ items });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateCompanySchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const d = parsed.data;

    const company = await prisma.crmCompany.create({
      data: {
        organizationId: auth.organizationId,
        name: d.name,
        phone: d.phone ?? null,
        email: d.email ?? null,
        website: d.website ?? null,
        description: d.description ?? null,
        streetAddress: d.streetAddress ?? null,
        city: d.city ?? null,
        state: d.state ?? null,
        postalCode: d.postalCode ?? null,
        country: d.country ?? null,
      },
    });

    return NextResponse.json({ ok: true, company }, { status: 201 });
  });
}
