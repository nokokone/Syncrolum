// GET /portal/[portalSlug]/manifest.webmanifest — Dynamic PWA Manifest for Client Portal
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ portalSlug: string }> },
): Promise<Response> {
  const { portalSlug } = await params;

  const config = await prisma.clientPortalConfig.findUnique({
    where: { portalSlug },
    include: {
      organization: {
        select: {
          name: true,
        },
      },
    },
  });

  const portalName = config?.portalName || 'Académie Syncrolum';
  const primaryColor = config?.primaryColor || '#0d9488';
  const logoUrl = config?.logoUrl || '/logo.png';

  const manifest = {
    name: portalName,
    short_name: portalName.slice(0, 12),
    description: config?.description || 'Portail de formation et communauté apprenante',
    start_url: `/portal/${portalSlug}`,
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: primaryColor,
    icons: [
      {
        src: logoUrl,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any maskable',
      },
      {
        src: logoUrl,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any maskable',
      },
    ],
  };

  return new NextResponse(JSON.stringify(manifest), {
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
