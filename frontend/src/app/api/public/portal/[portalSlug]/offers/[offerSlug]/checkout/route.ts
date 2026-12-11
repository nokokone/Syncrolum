// POST /api/public/portal/[portalSlug]/offers/[offerSlug]/checkout — Public checkout handler
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { randomBytes } from 'crypto';
import { prisma } from '@/lib/server/prisma';

const CheckoutSchema = z.object({
  email: z.string().trim().email(),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
  gateway: z.enum(['BICTORYS', 'STRIPE', 'PAYPAL']).default('BICTORYS'),
  upsellIds: z.array(z.string()).default([]),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ portalSlug: string; offerSlug: string }> },
): Promise<Response> {
  const { portalSlug, offerSlug } = await params;

  const config = await prisma.clientPortalConfig.findUnique({
    where: { portalSlug },
  });

  if (!config) {
    return NextResponse.json({ error: 'Portail introuvable.' }, { status: 404 });
  }

  const offer = await prisma.courseOffer.findFirst({
    where: {
      organizationId: config.organizationId,
      OR: [{ slug: offerSlug }, { id: offerSlug }],
      published: true,
    },
    include: {
      products: { select: { courseId: true } },
    },
  });

  if (!offer) {
    return NextResponse.json({ error: 'Offre commerciale introuvable.' }, { status: 404 });
  }

  const json = await req.json().catch(() => null);
  const parsed = CheckoutSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données de commande invalides.' }, { status: 400 });
  }

  const { email, fullName, phone } = parsed.data;
  const magicToken = randomBytes(24).toString('hex');
  const tokenExpiry = new Date(Date.now() + 14 * 24 * 3600 * 1000); // 14 jours

  // 1. Trouver ou créer le Contact CRM
  const [firstName, ...rest] = fullName.split(' ');
  const lastName = rest.join(' ');

  let contact = await prisma.contact.findFirst({
    where: {
      organizationId: config.organizationId,
      email: { equals: email, mode: 'insensitive' },
    },
  });

  if (!contact) {
    contact = await prisma.contact.create({
      data: {
        organizationId: config.organizationId,
        firstName: firstName || 'Client',
        lastName: lastName || '',
        email: email.toLowerCase(),
        phone: phone || null,
      },
    });
  }

  // 2. Trouver ou créer le PortalMember
  const member = await prisma.portalMember.upsert({
    where: {
      organizationId_email: {
        organizationId: config.organizationId,
        email: email.toLowerCase(),
      },
    },
    update: {
      fullName,
      status: 'ACTIVE',
      contactId: contact.id,
      magicToken,
      magicTokenExpiry: tokenExpiry,
      lastLoginAt: new Date(),
    },
    create: {
      organizationId: config.organizationId,
      email: email.toLowerCase(),
      fullName,
      status: 'ACTIVE',
      contactId: contact.id,
      magicToken,
      magicTokenExpiry: tokenExpiry,
      lastLoginAt: new Date(),
    },
  });

  // 3. Déterminer l'URL de redirection
  const firstCourseId = offer.products[0]?.courseId;
  const accessUrl = firstCourseId
    ? `/portal/${portalSlug}/courses/${firstCourseId}`
    : `/portal/${portalSlug}`;

  return NextResponse.json({
    success: true,
    member: { id: member.id, email: member.email, fullName: member.fullName },
    accessUrl,
  });
}
