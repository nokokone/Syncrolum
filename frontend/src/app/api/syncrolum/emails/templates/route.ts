export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { type Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { compileEmailDesign } from '@/lib/syncrolum/email/design-compiler';

const CreateTemplateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  folderId: z.string().optional().nullable(),
  category: z.string().default('General'),
  tags: z.array(z.string()).default([]),
  editorMode: z.enum(['DESIGN', 'CODE']).default('DESIGN'),
  designJson: z.record(z.string(), z.unknown()).optional().nullable(),
  htmlContent: z.string().optional().nullable(),
  isFavorite: z.boolean().default(false),
});

const SYSTEM_TEMPLATES = [
  {
    name: 'Bienvenue & Démarrage Nouveau Filleul / Client',
    category: 'Welcome',
    tags: ['Onboarding', 'MLM', 'Bienvenue'],
    editorMode: 'DESIGN' as const,
    htmlContent: `<h2>Bienvenue dans notre réseau !</h2><p>Bonjour {{contact.first_name}}, nous sommes ravis de vous compter parmi nous. Découvrez vos premiers pas dans votre espace membre.</p><p><a href="{{login_url}}" style="background:#2563EB;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;">Accéder à mon espace</a></p><hr><p><small><a href="{{unsubscribe_link}}">Se désabonner</a></small></p>`,
  },
  {
    name: 'Invitation Webinaire Opportunité d’Affaires',
    category: 'Webinar',
    tags: ['Webinaire', 'Présentation', 'Direct'],
    editorMode: 'DESIGN' as const,
    htmlContent: `<h2>Webinaire Exclusif : Nouveau Plan de Carrière</h2><p>Rejoignez-nous ce jeudi à 20h00 pour découvrir comment générer des revenus en ligne avec notre communauté.</p><p><a href="{{webinar_url}}" style="background:#10B981;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;">Réserver ma place gratuite</a></p><hr><p><small><a href="{{unsubscribe_link}}">Se désabonner</a></small></p>`,
  },
  {
    name: 'Relance Panier & Suivi Deal Closer',
    category: 'Sales',
    tags: ['Closing', 'Relance', 'Ventes'],
    editorMode: 'DESIGN' as const,
    htmlContent: `<h2>Votre opportunité vous attend toujours</h2><p>Bonjour {{contact.first_name}}, nous avons remarqué que vous n'avez pas finalisé votre inscription. Avez-vous une question avant de commencer ?</p><p><a href="{{checkout_url}}" style="background:#F59E0B;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;">Finaliser mon adhésion</a></p><hr><p><small><a href="{{unsubscribe_link}}">Se désabonner</a></small></p>`,
  },
  {
    name: 'Newsletter Mensuelle Leaders',
    category: 'Newsletter',
    tags: ['Newsletter', 'Stratégie', 'Équipe'],
    editorMode: 'DESIGN' as const,
    htmlContent: `<h2>La Gazette des Leaders — Édition du Mois</h2><p>Retrouvez toutes les nouveautés, le classement des meilleurs closers et les prochaines dates de tournée en Afrique de l’Ouest.</p><hr><p><small><a href="{{unsubscribe_link}}">Se désabonner</a></small></p>`,
  },
  {
    name: 'Annonce Nouveau Produit & Offre Spéciale',
    category: 'Promotion',
    tags: ['Promotion', 'Nouveauté', 'Produit'],
    editorMode: 'DESIGN' as const,
    htmlContent: `<h2>Lancement Officiel de notre Nouvelle Gamme</h2><p>Profitez d'une remise exclusive de 20% valable pendant 48 heures seulement avec le code promo <strong>BOOST20</strong>.</p><p><a href="{{shop_url}}" style="background:#8B5CF6;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;">Profiter de l’offre</a></p><hr><p><small><a href="{{unsubscribe_link}}">Se désabonner</a></small></p>`,
  },
  {
    name: 'Témoignage Succès & Storytelling MLM',
    category: 'Storytelling',
    tags: ['Témoignage', 'Motivation', 'Inspiration'],
    editorMode: 'DESIGN' as const,
    htmlContent: `<h2>De 0 à Leader Diamant : Le parcours de Mariam</h2><p>Découvrez comment Mariam a bâti une équipe de 150 personnes en partant de zéro grâce au système Syncrolum.</p><p><a href="{{story_url}}" style="background:#EC4899;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;">Lire son histoire</a></p><hr><p><small><a href="{{unsubscribe_link}}">Se désabonner</a></small></p>`,
  },
];

export async function GET(req: NextRequest) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const folderId = searchParams.get('folderId');
    const query = searchParams.get('q');

    // Auto-seed si l'organisation n'a aucun modèle
    const count = await prisma.emailTemplate.count({
      where: { organizationId: auth.organizationId },
    });

    if (count === 0) {
      for (const tpl of SYSTEM_TEMPLATES) {
        await prisma.emailTemplate.create({
          data: {
            organizationId: auth.organizationId,
            name: tpl.name,
            category: tpl.category,
            tags: tpl.tags,
            editorMode: tpl.editorMode,
            htmlContent: tpl.htmlContent,
            isSystem: true,
            isFavorite: false,
          },
        });
      }
    }

    const templates = await prisma.emailTemplate.findMany({
      where: {
        organizationId: auth.organizationId,
        ...(category && category !== 'ALL' ? { category } : {}),
        ...(folderId ? { folderId } : {}),
        ...(query ? { name: { contains: query, mode: 'insensitive' } } : {}),
      },
      orderBy: [{ isFavorite: 'desc' }, { updatedAt: 'desc' }],
      include: {
        folder: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ templates });
  });
}

export async function POST(req: NextRequest) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateTemplateSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const { name, folderId, category, tags, editorMode, designJson, htmlContent, isFavorite } =
      parsed.data;

    let compiledHtml = htmlContent || '';
    if (editorMode === 'DESIGN' && designJson) {
      compiledHtml = compileEmailDesign(
        designJson as unknown as Parameters<typeof compileEmailDesign>[0],
      );
    }

    const template = await prisma.emailTemplate.create({
      data: {
        organizationId: auth.organizationId,
        folderId: folderId ?? null,
        name,
        category,
        tags,
        editorMode,
        htmlContent: compiledHtml,
        isSystem: false,
        isFavorite,
        ...(designJson
          ? { designJson: JSON.parse(JSON.stringify(designJson)) as Prisma.InputJsonValue }
          : {}),
      },
    });

    return NextResponse.json({ template });
  });
}
