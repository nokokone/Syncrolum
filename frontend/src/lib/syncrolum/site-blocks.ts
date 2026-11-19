// Shared Site/Page block type definitions + Zod validator.
// Each SitePage stores an ordered array of these in blocksJson. The admin
// editor builds blocks locally and PATCHes the full array; the public
// renderer reads blocksJson and dispatches on `kind`.
//
// Adding a block kind: append the type here, add the discriminated-union
// branch to BlockSchema, then handle the kind in BlockRenderer.

import { z } from 'zod';

export type HeroBlock = {
  kind: 'hero';
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaHref?: string;
  imageUrl?: string;
};

export type MarkdownBlock = {
  kind: 'markdown';
  body: string;
};

export type FeaturesBlock = {
  kind: 'features';
  title?: string;
  subtitle?: string;
  items: Array<{ title: string; body: string }>;
};

export type CtaBlock = {
  kind: 'cta';
  title: string;
  subtitle?: string;
  buttonLabel: string;
  buttonHref: string;
};

export type FormBlock = {
  kind: 'form';
  formId: string;
  title?: string;
  subtitle?: string;
};

// Auto-pulls APPROVED testimonials from the OWNING site's organization at
// render time (server-side query). Owners don't curate per-page: the
// moderation happens once in /app/reputation and every block showing this
// kind on this org's sites stays in sync automatically.
export type TestimonialsBlock = {
  kind: 'testimonials';
  title?: string;
  subtitle?: string;
  limit?: number;
};

export type CheckoutBlock = {
  kind: 'checkout';
  productId: string;
  title?: string;
  subtitle?: string;
  successRedirectUrl?: string;
};

export type Block =
  | HeroBlock
  | MarkdownBlock
  | FeaturesBlock
  | CtaBlock
  | FormBlock
  | TestimonialsBlock
  | CheckoutBlock;

export const BlockSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('hero'),
    title: z.string().min(1).max(200),
    subtitle: z.string().max(400).optional(),
    ctaLabel: z.string().max(60).optional(),
    ctaHref: z.string().max(500).optional(),
    imageUrl: z.string().max(1000).optional(),
  }),
  z.object({
    kind: z.literal('markdown'),
    body: z.string().min(1).max(20000),
  }),
  z.object({
    kind: z.literal('features'),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
    items: z
      .array(
        z.object({
          title: z.string().min(1).max(120),
          body: z.string().min(1).max(400),
        }),
      )
      .min(1)
      .max(12),
  }),
  z.object({
    kind: z.literal('cta'),
    title: z.string().min(1).max(200),
    subtitle: z.string().max(400).optional(),
    buttonLabel: z.string().min(1).max(60),
    buttonHref: z.string().min(1).max(500),
  }),
  z.object({
    kind: z.literal('form'),
    formId: z.string().min(1).max(30),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
  }),
  z.object({
    kind: z.literal('testimonials'),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
    limit: z.number().int().min(1).max(50).optional(),
  }),
  z.object({
    kind: z.literal('checkout'),
    productId: z.string().min(1).max(60),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
    successRedirectUrl: z.string().max(500).optional(),
  }),
]);

export const BlocksArraySchema = z.array(BlockSchema).max(50);

export function blockTemplate(kind: Block['kind']): Block {
  switch (kind) {
    case 'hero':
      return {
        kind: 'hero',
        title: 'Un titre percutant',
        subtitle: 'Décrivez votre offre en une phrase.',
        ctaLabel: 'Commencer',
        ctaHref: '#',
      };
    case 'markdown':
      return {
        kind: 'markdown',
        body: '## Section\n\nVotre texte en **markdown**.\n\n- Point 1\n- Point 2',
      };
    case 'features':
      return {
        kind: 'features',
        title: 'Nos atouts',
        items: [
          { title: 'Rapide', body: 'Lorem ipsum dolor sit amet.' },
          { title: 'Fiable', body: 'Consectetur adipiscing elit.' },
          { title: 'Pensé pour vous', body: 'Sed do eiusmod tempor.' },
        ],
      };
    case 'cta':
      return {
        kind: 'cta',
        title: 'Prêt à démarrer ?',
        subtitle: 'Essai gratuit, sans carte bancaire.',
        buttonLabel: 'Commencer',
        buttonHref: '#',
      };
    case 'form':
      return {
        kind: 'form',
        formId: '',
        title: 'Contactez-nous',
      };
    case 'testimonials':
      return {
        kind: 'testimonials',
        title: 'Ils nous font confiance',
        subtitle: 'Ce que nos clients disent de nous.',
        limit: 6,
      };
    case 'checkout':
      return {
        kind: 'checkout',
        productId: '',
        title: 'Commander',
        subtitle: 'Paiement sécurisé par Carte Bancaire ou Mobile Money.',
      };
  }
}
