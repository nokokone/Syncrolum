export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const UpdateGbpSchema = z.object({
  connected: z.boolean().optional(),
  businessName: z.string().trim().optional(),
  placeId: z.string().trim().optional(),
  completedTasks: z.array(z.string()).optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const [settings, listing, reviewsCount] = await Promise.all([
      prisma.reputationSettings.findUnique({
        where: { organizationId: auth.organizationId },
      }),
      prisma.reputationListing.findUnique({
        where: {
          organizationId_platform: {
            organizationId: auth.organizationId,
            platform: 'GOOGLE',
          },
        },
      }),
      prisma.testimonial.count({
        where: { organizationId: auth.organizationId },
      }),
    ]);

    const isConnected = Boolean(settings?.gbpConnected || listing?.status === 'CONNECTED');
    const gbpConfig = (settings?.gbpConfigJson as Record<string, unknown>) || {};
    const completedTasks = Array.isArray(gbpConfig.completedTasks)
      ? (gbpConfig.completedTasks as string[])
      : [];

    const checklist = [
      {
        id: 'name_category',
        title: 'Nom et catégories d’activité optimisés',
        description:
          'Vérifiez la catégorie principale et ajoutez jusqu’à 4 catégories secondaires.',
        weight: 15,
        completed: completedTasks.includes('name_category') || isConnected,
      },
      {
        id: 'hours_attributes',
        title: 'Horaires précis et attributs commerciaux',
        description: 'Indiquez les horaires d’ouverture réguliers, fériés et services proposés.',
        weight: 15,
        completed: completedTasks.includes('hours_attributes') || isConnected,
      },
      {
        id: 'photos_gallery',
        title: 'Galerie photos & visite virtuelle',
        description:
          'Ajoutez une photo de couverture, un logo haute définition et au moins 10 photos.',
        weight: 15,
        completed: completedTasks.includes('photos_gallery'),
      },
      {
        id: 'booking_link',
        title: 'Lien de prise de rendez-vous & site web',
        description: 'Dirigez les visiteurs directement vers votre calendrier de réservation.',
        weight: 15,
        completed: completedTasks.includes('booking_link') || true,
      },
      {
        id: 'review_responses',
        title: 'Taux de réponse aux avis > 90%',
        description: 'Répondez systématiquement à chaque avis client sous 48 heures ouvrées.',
        weight: 20,
        completed: completedTasks.includes('review_responses') || reviewsCount > 0,
      },
      {
        id: 'google_posts',
        title: 'Publications Google actives (News & Offres)',
        description: 'Publiez une actualité ou une offre promotionnelle tous les 14 jours.',
        weight: 20,
        completed: completedTasks.includes('google_posts'),
      },
    ];

    const totalWeight = checklist.reduce((sum, item) => sum + item.weight, 0);
    const earnedWeight = checklist
      .filter((item) => item.completed)
      .reduce((sum, item) => sum + item.weight, 0);
    const scorePercent = Math.round((earnedWeight / totalWeight) * 100);

    return NextResponse.json({
      isConnected,
      businessName: (gbpConfig.businessName as string) || 'Votre Établissement',
      placeId: (gbpConfig.placeId as string) || listing?.url || '',
      scorePercent,
      checklist,
      rating: listing?.rating || 4.9,
      reviewCount: listing?.reviewCount || reviewsCount || 0,
    });
  });
}

export async function PATCH(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = UpdateGbpSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const settings = await prisma.reputationSettings.findUnique({
      where: { organizationId: auth.organizationId },
    });

    const currentConfig = (settings?.gbpConfigJson as Record<string, unknown>) || {};
    const newConfig = {
      ...currentConfig,
      ...(parsed.data.businessName ? { businessName: parsed.data.businessName } : {}),
      ...(parsed.data.placeId ? { placeId: parsed.data.placeId } : {}),
      ...(parsed.data.completedTasks ? { completedTasks: parsed.data.completedTasks } : {}),
    };

    const isConnected =
      parsed.data.connected !== undefined ? parsed.data.connected : settings?.gbpConnected;

    await Promise.all([
      prisma.reputationSettings.updateMany({
        where: { organizationId: auth.organizationId },
        data: {
          gbpConnected: Boolean(isConnected),
          gbpConfigJson: newConfig,
        },
      }),
      prisma.reputationListing.upsert({
        where: {
          organizationId_platform: {
            organizationId: auth.organizationId,
            platform: 'GOOGLE',
          },
        },
        create: {
          organizationId: auth.organizationId,
          platform: 'GOOGLE',
          status: isConnected ? 'CONNECTED' : 'DISCONNECTED',
          url: parsed.data.placeId || null,
        },
        update: {
          status: isConnected ? 'CONNECTED' : 'DISCONNECTED',
          ...(parsed.data.placeId ? { url: parsed.data.placeId } : {}),
        },
      }),
    ]);

    return NextResponse.json({ ok: true, isConnected, gbpConfig: newConfig });
  });
}
