// GET    /api/syncrolum/contacts/companies/[id] — get company detail with contacts
// PATCH  /api/syncrolum/contacts/companies/[id] — update company
// DELETE /api/syncrolum/contacts/companies/[id] — delete company
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const UpdateCompanySchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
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

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const company = await prisma.crmCompany.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        contacts: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            jobTitle: true,
            stage: true,
          },
        },
        _count: { select: { contacts: true } },
      },
    });

    if (!company) return jsonError('NOT_FOUND', 404, 'Entreprise introuvable');
    return NextResponse.json({ company });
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

    const body = await req.json().catch(() => null);
    const parsed = UpdateCompanySchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const existing = await prisma.crmCompany.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!existing) return jsonError('NOT_FOUND', 404, 'Entreprise introuvable');

    const d = parsed.data;
    const updateData: Prisma.CrmCompanyUpdateInput = {};
    if (d.name !== undefined) updateData.name = d.name;
    if (d.phone !== undefined) updateData.phone = d.phone ?? null;
    if (d.email !== undefined) updateData.email = d.email ?? null;
    if (d.website !== undefined) updateData.website = d.website ?? null;
    if (d.description !== undefined) updateData.description = d.description ?? null;
    if (d.streetAddress !== undefined) updateData.streetAddress = d.streetAddress ?? null;
    if (d.city !== undefined) updateData.city = d.city ?? null;
    if (d.state !== undefined) updateData.state = d.state ?? null;
    if (d.postalCode !== undefined) updateData.postalCode = d.postalCode ?? null;
    if (d.country !== undefined) updateData.country = d.country ?? null;

    const updated = await prisma.crmCompany.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ ok: true, company: updated });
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

    const existing = await prisma.crmCompany.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!existing) return jsonError('NOT_FOUND', 404, 'Entreprise introuvable');

    // Unlink contacts first
    await prisma.contact.updateMany({
      where: { companyId: id, organizationId: auth.organizationId },
      data: { companyId: null },
    });

    await prisma.crmCompany.delete({ where: { id } });

    return NextResponse.json({ ok: true });
  });
}
