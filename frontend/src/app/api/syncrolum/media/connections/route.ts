export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';

const connectSchema = z.object({
  provider: z.enum(['CANVA', 'GOOGLE_DRIVE']),
  accountEmail: z.string().trim().email().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireUserAndOrg(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  const connections = await prisma.mediaExternalConnection.findMany({
    where: { organizationId: auth.organizationId },
  });

  const canvaConn = connections.find((c) => c.provider === 'CANVA');
  const driveConn = connections.find((c) => c.provider === 'GOOGLE_DRIVE');

  return NextResponse.json({
    connections: {
      canva: {
        provider: 'CANVA',
        status: canvaConn?.status || 'DISCONNECTED',
        accountEmail: canvaConn?.accountEmail || null,
        updatedAt: canvaConn?.updatedAt || null,
      },
      googleDrive: {
        provider: 'GOOGLE_DRIVE',
        status: driveConn?.status || 'DISCONNECTED',
        accountEmail: driveConn?.accountEmail || null,
        updatedAt: driveConn?.updatedAt || null,
      },
    },
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireUserAndOrg(req);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('INVALID_JSON', 400, 'Corps JSON invalide');
  }

  const parsed = connectSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      400,
      parsed.error.issues[0]?.message || 'Données invalides',
    );
  }

  const { provider, accountEmail } = parsed.data;

  const conn = await prisma.mediaExternalConnection.upsert({
    where: {
      organizationId_provider: {
        organizationId: auth.organizationId,
        provider,
      },
    },
    update: {
      status: 'CONNECTED',
      accountEmail: accountEmail || 'connecte@syncrolum.pro',
      updatedAt: new Date(),
    },
    create: {
      organizationId: auth.organizationId,
      provider,
      status: 'CONNECTED',
      accountEmail: accountEmail || 'connecte@syncrolum.pro',
    },
  });

  return NextResponse.json({ success: true, connection: conn });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireUserAndOrg(req);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const provider = (searchParams.get('provider') || '').toUpperCase();

  if (provider !== 'CANVA' && provider !== 'GOOGLE_DRIVE') {
    return jsonError('INVALID_PROVIDER', 400, 'Fournisseur invalide (CANVA ou GOOGLE_DRIVE)');
  }

  await prisma.mediaExternalConnection.updateMany({
    where: {
      organizationId: auth.organizationId,
      provider,
    },
    data: {
      status: 'DISCONNECTED',
      accountEmail: null,
      encryptedTokens: null,
    },
  });

  return NextResponse.json({ success: true, disconnected: true });
}
