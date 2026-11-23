// Public Funnel Runtime Route
// URL: /{locale}/f/{orgSlug}/{funnelSlug}/{stepSlug?}

export const runtime = 'nodejs';

import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import type { Metadata } from 'next';
import { prisma } from '@/lib/server/prisma';
import { FunnelRuntimeClient } from '@/components/funnels/FunnelRuntimeClient';
import type { Block } from '@/lib/syncrolum/site-blocks';

type PageParams = {
  locale: string;
  orgSlug: string;
  funnelSlug: string;
  stepSlug?: string[];
};

interface LoadFunnelResult {
  funnel: {
    id: string;
    name: string;
    slug: string;
    type: string;
    status: string;
    customDomain: string | null;
    organization: {
      id: string;
      slug: string;
      name: string;
    };
  };
  step: {
    id: string;
    funnelId: string;
    name: string;
    slug: string;
    type: string;
    orderIndex: number;
    contentJson: Block[];
    variantBJson: Block[] | null;
    abTrafficSplit: number;
    nextStepId: string | null;
    altStepId: string | null;
    offers: Array<{
      id: string;
      name: string;
      headline: string | null;
      description: string | null;
      type: string;
      priceXof: number;
      compareAtXof: number | null;
      courseId: string | null;
      applyTag: string | null;
    }>;
  };
  nextStepSlug: string | null;
  altStepSlug: string | null;
}

async function loadFunnelAndStep(
  orgSlug: string,
  funnelSlug: string,
  stepSlugParam?: string,
): Promise<LoadFunnelResult | null> {
  const funnel = await prisma.funnel.findFirst({
    where: {
      slug: funnelSlug,
      status: { not: 'ARCHIVED' },
      organization: { slug: orgSlug },
    },
    include: {
      organization: { select: { id: true, slug: true, name: true } },
    },
  });

  if (!funnel) return null;

  // Si un stepSlug est fourni, trouver cette étape. Sinon, charger la première étape (orderIndex min).
  const step = stepSlugParam
    ? await prisma.funnelStep.findFirst({
        where: {
          funnelId: funnel.id,
          slug: stepSlugParam,
        },
        include: {
          offers: {
            select: {
              id: true,
              title: true,
              description: true,
              offerType: true,
              priceXof: true,
              courseId: true,
              applyTag: true,
            },
          },
        },
      })
    : await prisma.funnelStep.findFirst({
        where: {
          funnelId: funnel.id,
        },
        orderBy: { position: 'asc' },
        include: {
          offers: {
            select: {
              id: true,
              title: true,
              description: true,
              offerType: true,
              priceXof: true,
              courseId: true,
              applyTag: true,
            },
          },
        },
      });

  if (!step) return null;

  let nextStepSlug: string | null = null;
  if (step.nextStepId) {
    const nextStep = await prisma.funnelStep.findUnique({
      where: { id: step.nextStepId },
      select: { slug: true },
    });
    nextStepSlug = nextStep?.slug ?? null;
  }

  let altStepSlug: string | null = null;
  if (step.altStepId) {
    const altStep = await prisma.funnelStep.findUnique({
      where: { id: step.altStepId },
      select: { slug: true },
    });
    altStepSlug = altStep?.slug ?? null;
  }

  return {
    funnel,
    step: {
      id: step.id,
      funnelId: step.funnelId,
      name: step.name,
      slug: step.slug,
      type: step.stepType,
      orderIndex: step.position,
      abTrafficSplit: step.abSplitPercent,
      nextStepId: step.nextStepId,
      altStepId: step.altStepId,
      contentJson: Array.isArray(step.contentJson) ? (step.contentJson as unknown as Block[]) : [],
      variantBJson: Array.isArray(step.variantBJson)
        ? (step.variantBJson as unknown as Block[])
        : null,
      offers: step.offers.map((o) => ({
        id: o.id,
        name: o.title,
        headline: null,
        description: o.description,
        type: o.offerType,
        priceXof: o.priceXof,
        compareAtXof: null,
        courseId: o.courseId,
        applyTag: o.applyTag,
      })),
    },
    nextStepSlug,
    altStepSlug,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>;
}): Promise<Metadata> {
  const { orgSlug, funnelSlug, stepSlug } = await params;
  const result = await loadFunnelAndStep(orgSlug, funnelSlug, stepSlug?.[0]);

  if (!result) {
    return { title: 'Page introuvable · Syncrolum' };
  }

  return {
    title: `${result.step.name} · ${result.funnel.name}`,
    description: `Tunnel de vente ${result.funnel.name} par ${result.funnel.organization.name}`,
  };
}

export default async function PublicFunnelPage({
  params,
}: {
  params: Promise<PageParams>;
}): Promise<React.ReactElement> {
  const { orgSlug, funnelSlug, stepSlug } = await params;
  const result = await loadFunnelAndStep(orgSlug, funnelSlug, stepSlug?.[0]);

  if (!result) {
    notFound();
  }

  // Résolution Sticky A/B Testing
  const cookieStore = await cookies();
  const abCookieKey = `syncrolum_ab_${result.step.id}`;
  const existingCookieVariant = cookieStore.get(abCookieKey)?.value as 'A' | 'B' | undefined;

  let assignedVariant: 'A' | 'B' = 'A';
  if (existingCookieVariant === 'A' || existingCookieVariant === 'B') {
    assignedVariant = existingCookieVariant;
  } else if (
    result.step.variantBJson &&
    Array.isArray(result.step.variantBJson) &&
    result.step.variantBJson.length > 0 &&
    result.step.abTrafficSplit > 0
  ) {
    assignedVariant = Math.random() * 100 < result.step.abTrafficSplit ? 'B' : 'A';
  }

  return (
    <Suspense fallback={null}>
      <FunnelRuntimeClient
        funnel={result.funnel}
        step={result.step}
        variant={assignedVariant}
        nextStepSlug={result.nextStepSlug}
        altStepSlug={result.altStepSlug}
        brand={{
          name: result.funnel.organization.name,
        }}
      />
    </Suspense>
  );
}
