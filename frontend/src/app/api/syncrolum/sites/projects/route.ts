// GET  /api/syncrolum/sites/projects — list projects
// POST /api/syncrolum/sites/projects — create a project (Funnel, Website, Store)
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import type { Prisma } from '@prisma/client';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import {
  createHeroSection,
  createFeaturesSection,
  createThankYouSection,
} from '@/lib/syncrolum/sites/templates';

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  kind: z.enum(['FUNNEL', 'WEBSITE', 'STORE', 'TUNNEL']).default('FUNNEL'),
  folderId: z.string().trim().nullable().optional(),
  domainId: z.string().trim().nullable().optional(),
  templateId: z.string().trim().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const kind = searchParams.get('kind');
    const folderId = searchParams.get('folderId');
    const search = searchParams.get('search');

    const where: Prisma.SiteProjectWhereInput = {
      organizationId: auth.organizationId,
      ...(kind
        ? kind === 'TUNNEL' || kind === 'FUNNEL'
          ? { kind: { in: ['TUNNEL', 'FUNNEL'] } }
          : { kind }
        : {}),
      ...(folderId ? { folderId } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { slug: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const items = await prisma.siteProject.findMany({
      where,
      include: {
        folder: { select: { id: true, name: true } },
        domain: { select: { id: true, hostname: true, status: true } },
        _count: { select: { pages: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return NextResponse.json({ items, projects: items });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const d = parsed.data;

    // Generate unique slug per organization
    const baseSlug = slugify(d.name) || 'projet';
    let slug = baseSlug;
    for (let i = 0; i < 20; i++) {
      const existing = await prisma.siteProject.findFirst({
        where: { organizationId: auth.organizationId, slug },
        select: { id: true },
      });
      if (!existing) break;
      slug = `${baseSlug}-${i + 2}`;
    }

    const project = await prisma.$transaction(async (tx) => {
      const p = await tx.siteProject.create({
        data: {
          organizationId: auth.organizationId,
          name: d.name,
          slug,
          kind: d.kind,
          folderId: d.folderId ?? null,
          domainId: d.domainId ?? null,
          status: 'DRAFT',
          settingsJson: {},
        },
      });

      // Default pages depending on kind
      if (d.kind === 'FUNNEL') {
        await tx.sitePage.create({
          data: {
            projectId: p.id,
            organizationId: auth.organizationId,
            name: 'Page d’Offre',
            path: '/offre',
            slug: 'offre',
            title: `Offre - ${d.name}`,
            order: 0,
            contentJson: {
              version: 2,
              sections: [
                createHeroSection(
                  `Découvrez notre offre exclusive`,
                  `Transformez vos résultats dès aujourd’hui avec une solution éprouvée.`,
                ),
                createFeaturesSection([
                  {
                    title: 'Simplicité & Rapidité',
                    desc: 'Mise en place en quelques clics sans compétences techniques.',
                  },
                  {
                    title: 'Support Continu',
                    desc: 'Une assistance dédiée pour vous accompagner pas à pas.',
                  },
                ]),
              ],
            } as unknown as Prisma.InputJsonValue,
            seoMetaJson: {
              title: `${d.name} | Offre Spéciale`,
              description: `Découvrez la solution complète ${d.name}.`,
              language: 'fr',
            } as unknown as Prisma.InputJsonValue,
          },
        });
        await tx.sitePage.create({
          data: {
            projectId: p.id,
            organizationId: auth.organizationId,
            name: 'Remerciements',
            path: '/merci',
            slug: 'merci',
            title: `Merci - ${d.name}`,
            order: 1,
            contentJson: {
              version: 2,
              sections: [createThankYouSection(d.name)],
            } as unknown as Prisma.InputJsonValue,
            seoMetaJson: {
              title: `Merci | ${d.name}`,
              description: `Confirmation de votre commande.`,
              language: 'fr',
            } as unknown as Prisma.InputJsonValue,
          },
        });
      } else {
        // Website or Store
        await tx.sitePage.create({
          data: {
            projectId: p.id,
            organizationId: auth.organizationId,
            name: 'Accueil',
            path: '/',
            slug: 'accueil',
            title: `Accueil - ${d.name}`,
            order: 0,
            contentJson: {
              version: 2,
              sections: [
                createHeroSection(
                  `Bienvenue sur ${d.name}`,
                  `Votre partenaire de confiance pour des résultats exceptionnels.`,
                ),
                createFeaturesSection([
                  {
                    title: 'Excellence & Qualité',
                    desc: 'Nos produits et services répondent aux plus hauts standards.',
                  },
                  {
                    title: 'Engagement Client',
                    desc: 'Votre satisfaction au cœur de toutes nos démarches.',
                  },
                ]),
              ],
            } as unknown as Prisma.InputJsonValue,
            seoMetaJson: {
              title: `${d.name} | Site Officiel`,
              description: `Bienvenue sur le site officiel de ${d.name}.`,
              language: 'fr',
            } as unknown as Prisma.InputJsonValue,
          },
        });
      }

      return p;
    });

    return NextResponse.json({ ok: true, project }, { status: 201 });
  });
}
