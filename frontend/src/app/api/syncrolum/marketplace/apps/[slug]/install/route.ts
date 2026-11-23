export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/server/middleware';
import {
  installMarketplaceApp,
  uninstallMarketplaceApp,
} from '@/lib/server/marketplace/service';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/server/prisma';

const InstallPayloadSchema = z.object({
  config: z.any().optional(),
  resellPriceCents: z.number().int().nonnegative().optional().nullable(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const userId = auth.user.sub;
  const { slug } = await params;

  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    // empty body is acceptable
  }

  const parsed = InstallPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Paramètres invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  // Resolve caller context
  const cookieStore = await cookies();
  const activeOrgId = cookieStore.get('syncrolum-active-org')?.value;
  const agencyMode = cookieStore.get('syncrolum-agency-mode')?.value === 'true';

  let agencyId: string | null = null;
  let organizationId: string | null = null;

  if (agencyMode) {
    const agency = await prisma.agency.findFirst({
      where: { ownerId: userId },
      select: { id: true },
    });
    if (agency) agencyId = agency.id;
  } else if (activeOrgId) {
    organizationId = activeOrgId;
  }

  try {
    const installation = await installMarketplaceApp(slug, {
      agencyId,
      organizationId,
      userId,
      config: parsed.data.config,
      resellPriceCents: parsed.data.resellPriceCents,
    });
    return NextResponse.json({ success: true, installation });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de l’installation.' },
      { status: 400 },
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const userId = auth.user.sub;
  const { slug } = await params;

  // Resolve caller context
  const cookieStore = await cookies();
  const activeOrgId = cookieStore.get('syncrolum-active-org')?.value;
  const agencyMode = cookieStore.get('syncrolum-agency-mode')?.value === 'true';

  let agencyId: string | null = null;
  let organizationId: string | null = null;

  if (agencyMode) {
    const agency = await prisma.agency.findFirst({
      where: { ownerId: userId },
      select: { id: true },
    });
    if (agency) agencyId = agency.id;
  } else if (activeOrgId) {
    organizationId = activeOrgId;
  }

  try {
    const result = await uninstallMarketplaceApp(slug, { agencyId, organizationId });
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la désinstallation.' },
      { status: 400 },
    );
  }
}
