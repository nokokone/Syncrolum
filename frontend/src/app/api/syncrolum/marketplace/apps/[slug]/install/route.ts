export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import {
  installMarketplaceApp,
  uninstallMarketplaceApp,
} from '@/lib/server/marketplace/service';
import { resolveMarketplaceCallerContext } from '@/lib/server/marketplace/auth';

const InstallPayloadSchema = z.object({
  config: z.any().optional(),
  resellPriceCents: z.number().int().nonnegative().optional().nullable(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const context = await resolveMarketplaceCallerContext(req, {
    requireManagePermission: true,
  });
  if (context instanceof NextResponse) return context;
  const { userId, agencyId, organizationId } = context;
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
    const status = err?.message?.startsWith('ACCES_INTERDIT') ? 403 : 400;
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de l’installation.' },
      { status },
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const context = await resolveMarketplaceCallerContext(req, {
    requireManagePermission: true,
  });
  if (context instanceof NextResponse) return context;
  const { userId, agencyId, organizationId } = context;
  const { slug } = await params;

  try {
    const result = await uninstallMarketplaceApp(slug, { agencyId, organizationId, userId });
    return NextResponse.json(result);
  } catch (err: any) {
    const status = err?.message?.startsWith('ACCES_INTERDIT') ? 403 : 400;
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la désinstallation.' },
      { status },
    );
  }
}
