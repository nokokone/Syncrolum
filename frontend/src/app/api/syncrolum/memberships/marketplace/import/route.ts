// POST /api/syncrolum/memberships/marketplace/import — Import a full pedagogical course template
// GET  /api/syncrolum/memberships/marketplace/import — List all available templates
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import {
  getCourseTemplateById,
  getAllCourseTemplates,
  getAllCertificateTemplates,
} from '@/lib/syncrolum/memberships/templates-catalog';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

const ImportBodySchema = z.object({
  templateId: z.string().min(1),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    return NextResponse.json({
      courses: getAllCourseTemplates(),
      certificates: getAllCertificateTemplates(),
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = ImportBodySchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Paramètre templateId manquant ou invalide.', 400);
    }

    const { templateId } = parsed.data;
    const template = getCourseTemplateById(templateId);
    if (!template) {
      return jsonError('Modèle de formation introuvable dans le catalogue officiel.', 404);
    }

    // Générer un slug unique pour le cours
    const baseSlug = slugify(template.slug || template.title);
    let finalSlug = baseSlug;
    let counter = 1;
    while (
      await prisma.courseProduct.findFirst({
        where: { organizationId: auth.organizationId, slug: finalSlug },
      })
    ) {
      finalSlug = `${baseSlug}-${counter++}`;
    }

    // Générer un slug unique pour l'offre
    const offerBaseSlug = slugify(template.defaultOffer.title);
    let offerSlug = offerBaseSlug;
    let offerCounter = 1;
    while (await prisma.courseOffer.findUnique({ where: { slug: offerSlug } })) {
      offerSlug = `${offerBaseSlug}-${offerCounter++}`;
    }

    // Transaction atomique : Création du cours, catégories, leçons, offre et certificat
    const result = await prisma.$transaction(async (tx) => {
      // 1. Créer le CourseProduct
      const product = await tx.courseProduct.create({
        data: {
          organizationId: auth.organizationId,
          title: template.title,
          slug: finalSlug,
          description: template.description,
          published: true,
          themeLayout: template.themeLayout,
          instructorName: template.instructorName,
          instructorBio: template.instructorBio,
        },
      });

      // 2. Créer les Catégories et les Leçons complètes
      for (const cat of template.categories) {
        const createdCat = await tx.courseCategory.create({
          data: {
            courseId: product.id,
            title: cat.title,
            description: cat.description,
            order: cat.order,
          },
        });

        for (const lesson of cat.lessons) {
          await tx.courseLesson.create({
            data: {
              courseId: product.id,
              categoryId: createdCat.id,
              title: lesson.title,
              slug: lesson.slug,
              order: lesson.order,
              contentType: lesson.contentType,
              videoUrl: lesson.videoUrl || null,
              audioUrl: lesson.audioUrl || null,
              bodyHtml: lesson.bodyHtml,
              assessmentJson: lesson.assessmentJson || {},
              published: true,
            },
          });
        }
      }

      // 3. Créer l'Offre liée
      const offer = await tx.courseOffer.create({
        data: {
          organizationId: auth.organizationId,
          title: template.defaultOffer.title,
          slug: offerSlug,
          description: template.defaultOffer.description,
          pricingType: template.defaultOffer.pricingType,
          price: template.defaultOffer.price,
          currency: template.defaultOffer.currency,
          published: true,
        },
      });

      await tx.courseOfferProduct.create({
        data: {
          offerId: offer.id,
          courseId: product.id,
        },
      });

      // 4. Créer le Certificat officiel lié
      const credTemplate = await tx.credentialTemplate.create({
        data: {
          organizationId: auth.organizationId,
          courseId: product.id,
          title: template.linkedCertificate.title,
          description: template.linkedCertificate.description,
          type: template.linkedCertificate.type,
          canvasJson: template.linkedCertificate.canvasJson,
        },
      });

      return { product, offer, credTemplate };
    });

    return NextResponse.json({
      success: true,
      product: {
        id: result.product.id,
        title: result.product.title,
        slug: result.product.slug,
      },
      offer: {
        id: result.offer.id,
        slug: result.offer.slug,
        title: result.offer.title,
      },
      credentialTemplate: {
        id: result.credTemplate.id,
        title: result.credTemplate.title,
      },
    });
  });
}
