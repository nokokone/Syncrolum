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

export type Block = HeroBlock | MarkdownBlock | FeaturesBlock | CtaBlock | FormBlock;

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
  }
}
