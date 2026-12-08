// GET  /api/syncrolum/memberships/products — list course products
// POST /api/syncrolum/memberships/products — create course product with optional blueprints
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

const CreateProductSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().optional(),
  blueprint: z.enum(['blank', 'sprint', 'marathon', 'membership', 'kajabi']).default('blank'),
  themeLayout: z.enum(['CLASSIC', 'NEW_YORK', 'NEUE', 'NEO_CLASSIC']).default('CLASSIC'),
  instructorName: z.string().trim().optional(),
  instructorBio: z.string().trim().optional(),
  thumbnailUrl: z.string().trim().nullable().optional(),
  bannerUrl: z.string().trim().nullable().optional(),
  communityGroupId: z.string().trim().nullable().optional(),
  kajabiData: z.any().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search')?.trim().toLowerCase();

    const products = await prisma.courseProduct.findMany({
      where: {
        organizationId: auth.organizationId,
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        categories: {
          orderBy: { order: 'asc' },
          include: {
            lessons: {
              orderBy: { order: 'asc' },
              select: { id: true, title: true, contentType: true, published: true, order: true },
            },
            subCategories: {
              include: {
                lessons: { select: { id: true } },
              },
            },
          },
        },
        offers: {
          include: {
            offer: {
              select: { id: true, title: true, price: true, currency: true, published: true },
            },
          },
        },
        communityGroup: {
          select: { id: true, name: true, slug: true },
        },
        _count: {
          select: {
            lessons: true,
            progresses: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ products });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateProductSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.message, 400);
    }

    const {
      title,
      description,
      blueprint,
      themeLayout,
      instructorName,
      instructorBio,
      thumbnailUrl,
      bannerUrl,
      communityGroupId,
      kajabiData,
    } = parsed.data;
    let baseSlug = slugify(title);
    if (!baseSlug) baseSlug = 'nouveau-cours';

    // Assurer l'unicité du slug pour cette organisation
    let slug = baseSlug;
    let counter = 1;
    while (
      await prisma.courseProduct.findUnique({
        where: { organizationId_slug: { organizationId: auth.organizationId, slug } },
      })
    ) {
      slug = `${baseSlug}-${counter++}`;
    }

    const product = await prisma.courseProduct.create({
      data: {
        organizationId: auth.organizationId,
        title,
        slug,
        description: description || null,
        themeLayout,
        instructorName: instructorName || null,
        instructorBio: instructorBio || null,
        thumbnailUrl: thumbnailUrl || null,
        bannerUrl: bannerUrl || null,
        communityGroupId: communityGroupId || null,
        published: false,
      },
    });

    // Peupler la structure selon le blueprint choisi
    if (blueprint === 'sprint') {
      const cat = await prisma.courseCategory.create({
        data: {
          courseId: product.id,
          title: 'Sprint Intensif 48h',
          description: 'Passez de 0 à vos premiers résultats',
          order: 0,
        },
      });
      const sprintLessons = [
        { title: '1. Clarté d’action & Objectifs immédiats', type: 'VIDEO' },
        { title: '2. Méthode d’exécution rapide & Outils', type: 'VIDEO' },
        { title: '3. Mise en pratique & Premiers leads', type: 'ARTICLE' },
        { title: '4. Évaluation & Validation du Sprint', type: 'ASSESSMENT' },
      ];
      for (let i = 0; i < sprintLessons.length; i++) {
        const item = sprintLessons[i];
        if (!item) continue;
        await prisma.courseLesson.create({
          data: {
            courseId: product.id,
            categoryId: cat.id,
            title: item.title,
            slug: slugify(item.title),
            contentType: item.type,
            order: i,
            published: true,
          },
        });
      }
    } else if (blueprint === 'marathon') {
      const modules = [
        {
          title: 'Module 1 : Fondations & Principes clés',
          lessons: ['Bienvenue & Feuille de route', 'Les piliers fondamentaux'],
        },
        {
          title: 'Module 2 : Stratégies Avancées',
          lessons: ['Techniques de prospection', 'Conversion & Scripts'],
        },
        {
          title: 'Module 3 : Cas Pratiques & Ateliers',
          lessons: ['Étude de cas complète', 'Plan d’action 30 jours'],
        },
        {
          title: 'Module 4 : Automatisation & Scalabilité',
          lessons: ['Délégation & Systèmes', 'Examen final de certification'],
        },
      ];
      for (let m = 0; m < modules.length; m++) {
        const mod = modules[m];
        if (!mod) continue;
        const cat = await prisma.courseCategory.create({
          data: { courseId: product.id, title: mod.title, order: m },
        });
        for (let l = 0; l < mod.lessons.length; l++) {
          const lessonTitle = mod.lessons[l];
          if (!lessonTitle) continue;
          await prisma.courseLesson.create({
            data: {
              courseId: product.id,
              categoryId: cat.id,
              title: lessonTitle,
              slug: slugify(lessonTitle),
              contentType: l === mod.lessons.length - 1 && m === 3 ? 'ASSESSMENT' : 'VIDEO',
              order: l,
              published: true,
            },
          });
        }
      }
    } else if (blueprint === 'membership') {
      const catIntro = await prisma.courseCategory.create({
        data: { courseId: product.id, title: 'Orientation & Ressources Membres', order: 0 },
      });
      await prisma.courseLesson.create({
        data: {
          courseId: product.id,
          categoryId: catIntro.id,
          title: 'Bienvenue dans la Communauté VIP',
          slug: 'bienvenue-vip',
          contentType: 'VIDEO',
          order: 0,
        },
      });
      const catMonthly = await prisma.courseCategory.create({
        data: { courseId: product.id, title: 'Masterclasses & Replays Mensuels', order: 1 },
      });
      await prisma.courseLesson.create({
        data: {
          courseId: product.id,
          categoryId: catMonthly.id,
          title: 'Masterclass du Mois : Focus Croissance',
          slug: 'masterclass-du-mois',
          contentType: 'VIDEO',
          order: 0,
        },
      });
    } else if (blueprint === 'kajabi' && Array.isArray(kajabiData?.categories)) {
      // Import Kajabi JSON
      for (let m = 0; m < kajabiData.categories.length; m++) {
        const catData = kajabiData.categories[m];
        const cat = await prisma.courseCategory.create({
          data: {
            courseId: product.id,
            title: catData.title || `Module ${m + 1}`,
            description: catData.description || null,
            order: m,
          },
        });
        if (Array.isArray(catData.lessons)) {
          for (let l = 0; l < catData.lessons.length; l++) {
            const lessonData = catData.lessons[l];
            await prisma.courseLesson.create({
              data: {
                courseId: product.id,
                categoryId: cat.id,
                title: lessonData.title || `Leçon ${l + 1}`,
                slug: slugify(lessonData.title || `lecon-${l + 1}`),
                contentType: lessonData.contentType || 'VIDEO',
                bodyHtml: lessonData.bodyHtml || null,
                videoUrl: lessonData.videoUrl || null,
                order: l,
                published: true,
              },
            });
          }
        }
      }
    } else {
      // Blueprint Blank / Build your own
      const cat = await prisma.courseCategory.create({
        data: {
          courseId: product.id,
          title: 'Module 1 : Introduction',
          description: 'Commencez à structurer votre contenu ici',
          order: 0,
        },
      });
      await prisma.courseLesson.create({
        data: {
          courseId: product.id,
          categoryId: cat.id,
          title: 'Leçon 1 : Bienvenue dans la formation',
          slug: 'lecon-1-bienvenue',
          contentType: 'VIDEO',
          order: 0,
          published: true,
        },
      });
    }

    return NextResponse.json({ success: true, product });
  });
}
