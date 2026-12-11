// GET /api/public/verify/[code] — Public Certificate & Badge Verification
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> },
): Promise<Response> {
  const { code } = await params;

  const credential = await prisma.issuedCredential.findUnique({
    where: { verificationCode: code },
    include: {
      template: true,
      organization: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      member: {
        select: {
          id: true,
          fullName: true,
          email: true,
        },
      },
    },
  });

  if (!credential) {
    return NextResponse.json(
      { valid: false, error: 'Identifiant de vérification invalide ou inexistant.' },
      { status: 404 },
    );
  }

  return NextResponse.json({
    valid: true,
    verificationCode: credential.verificationCode,
    recipientName: credential.recipientName,
    courseTitle: credential.courseTitle,
    issuedAt: credential.issuedAt,
    type: credential.template.type,
    templateTitle: credential.template.title,
    canvasJson: credential.template.canvasJson,
    bgImageUrl: credential.template.bgImageUrl,
    badgeIconUrl: credential.template.badgeIconUrl,
    organization: credential.organization,
  });
}
