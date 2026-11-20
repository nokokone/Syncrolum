import { z } from 'zod';

// ─── HELPERS COMMUNS ────────────────────────────────────────────────────────

const safeUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) =>
      val === '' || val.startsWith('https://') || val.startsWith('http://') || val.startsWith('/'),
    { message: 'URL invalide (doit commencer par https://, http:// ou /)' },
  );

const baseBlockFields = {
  id: z.string().min(1),
  visible: z.boolean().default(true),
  paddingY: z.enum(['sm', 'md', 'lg']).default('md'),
};

// ─── 1. BLOCS DE CAPTURE & QUALIFICATION ────────────────────────────────────

export const OptinFormBlockSchema = z.object({
  ...baseBlockFields,
  blockType: z.literal('OPTIN_FORM'),
  props: z.object({
    headline: z.string().min(1).max(160),
    subheadline: z.string().max(300).optional(),
    fields: z
      .array(z.enum(['firstName', 'lastName', 'phone', 'email']))
      .min(1)
      .default(['firstName', 'phone']),
    defaultCountryCode: z.string().default('+225'),
    submitLabel: z.string().min(1).max(60).default('Je reçois mon accès'),
    applyTag: z.string().max(60).optional(),
    redirectUrl: safeUrlSchema.optional(),
  }),
});

export const BookingEmbedBlockSchema = z.object({
  ...baseBlockFields,
  blockType: z.literal('BOOKING_EMBED'),
  props: z.object({
    headline: z.string().max(160).default('Réservez votre appel découverte'),
    calendarId: z.string().uuid(),
    durationMin: z.number().int().min(10).max(120).default(30),
    confirmStepId: z.string().uuid().optional(),
  }),
});

// ─── 2. BLOCS DE PERSUASION & URGENCE ───────────────────────────────────────

export const VslVideoBlockSchema = z.object({
  ...baseBlockFields,
  blockType: z.literal('VSL_VIDEO'),
  props: z.object({
    provider: z.enum(['YOUTUBE', 'VIMEO', 'CLOUDINARY']).default('YOUTUBE'),
    videoUrl: safeUrlSchema,
    autoplay: z.boolean().default(false),
    revealCtaAfterSec: z.number().int().min(0).max(7200).default(0),
    ctaLabel: z.string().max(80).optional(),
    ctaTargetStepId: z.string().uuid().optional(),
  }),
});

export const CountdownTimerBlockSchema = z.object({
  ...baseBlockFields,
  blockType: z.literal('COUNTDOWN_TIMER'),
  props: z.object({
    label: z.string().max(120).default('Offre spéciale valable encore :'),
    mode: z.enum(['FIXED', 'EVERGREEN']).default('EVERGREEN'),
    endDate: z.string().datetime().optional(), // Requis si mode === 'FIXED'
    durationMin: z.number().int().min(1).max(10080).default(15), // Requis si mode === 'EVERGREEN'
    onExpireAction: z.enum(['NONE', 'HIDE_OFFER', 'REDIRECT']).default('NONE'),
    expireRedirectUrl: safeUrlSchema.optional(),
  }),
});

export const SocialProofBlockSchema = z.object({
  ...baseBlockFields,
  blockType: z.literal('SOCIAL_PROOF'),
  props: z.object({
    headline: z.string().max(140).default('Ils ont déjà rejoint le mouvement'),
    layout: z.enum(['GRID', 'CAROUSEL']).default('GRID'),
    showPaymentBadges: z.boolean().default(true), // Wave, Orange Money, MTN MoMo, Visa
    items: z
      .array(
        z.object({
          id: z.string().min(1),
          author: z.string().min(1).max(80),
          roleOrCity: z.string().max(80).optional(), // Ex: "Abidjan · Leader"
          quote: z.string().max(500).optional(),
          screenshotUrl: safeUrlSchema.optional(), // Capture WhatsApp
          rating: z.number().int().min(1).max(5).default(5),
        }),
      )
      .default([]),
  }),
});

export const FaqAccordionBlockSchema = z.object({
  ...baseBlockFields,
  blockType: z.literal('FAQ_ACCORDION'),
  props: z.object({
    headline: z.string().max(140).default('Questions fréquentes'),
    defaultOpenIndex: z.number().int().min(-1).default(0),
    items: z
      .array(
        z.object({
          id: z.string().min(1),
          question: z.string().min(1).max(200),
          answer: z.string().min(1).max(1200),
        }),
      )
      .default([]),
  }),
});

// ─── 3. BLOCS DE MONÉTISATION & PANIER MOYEN ────────────────────────────────

export const PricingCardsBlockSchema = z.object({
  ...baseBlockFields,
  blockType: z.literal('PRICING_CARDS'),
  props: z.object({
    headline: z.string().max(140).default('Choisissez votre pack'),
    plans: z
      .array(
        z.object({
          offerId: z.string().uuid(),
          badge: z.string().max(40).optional(), // Ex: "Populaire"
          features: z.array(z.string().max(120)).default([]),
          highlighted: z.boolean().default(false),
          ctaLabel: z.string().max(60).default('Choisir ce pack'),
        }),
      )
      .min(1)
      .max(3),
  }),
});

export const CheckoutBumpBlockSchema = z.object({
  ...baseBlockFields,
  blockType: z.literal('CHECKOUT_BUMP'),
  props: z.object({
    mainOfferId: z.string().uuid(),
    bumpOfferId: z.string().uuid().optional(),
    bumpHeadline: z.string().max(160).default('Oui ! Ajouter cette offre exclusive à ma commande'),
    bumpDescription: z.string().max(300).optional(),
    providers: z
      .array(z.enum(['BICTORYS', 'STRIPE']))
      .min(1)
      .default(['BICTORYS', 'STRIPE']),
    submitLabel: z.string().max(80).default('Valider ma commande sécurisée'),
  }),
});

export const UpsellDecisionBlockSchema = z.object({
  ...baseBlockFields,
  blockType: z.literal('UPSELL_DECISION'),
  props: z.object({
    offerId: z.string().uuid(),
    acceptLabel: z.string().max(100).default('Oui, ajouter cette offre à ma commande'),
    declineLabel: z.string().max(100).default('Non merci, je passe cette offre unique'),
    showProgressSteps: z.boolean().default(true),
  }),
});

// ─── 4. BLOC DE LIVRAISON & CONTACT DIRECT ──────────────────────────────────

export const DeliveryActionBlockSchema = z.object({
  ...baseBlockFields,
  blockType: z.literal('DELIVERY_ACTION'),
  props: z.object({
    actionType: z.enum(['DOWNLOAD', 'COURSE_ACCESS', 'WHATSAPP_CHAT', 'AFFILIATE_REDIRECT']),
    buttonLabel: z.string().min(1).max(80),
    targetUrl: safeUrlSchema.optional(),
    whatsappPhone: z.string().max(30).optional(),
    whatsappMessage: z.string().max(400).optional(),
  }),
});

// ─── UNION DISCRIMINÉE & SCHÉMA DE PAGE ─────────────────────────────────────

export const FunnelBlockSchema = z.discriminatedUnion('blockType', [
  OptinFormBlockSchema,
  BookingEmbedBlockSchema,
  VslVideoBlockSchema,
  CountdownTimerBlockSchema,
  SocialProofBlockSchema,
  FaqAccordionBlockSchema,
  PricingCardsBlockSchema,
  CheckoutBumpBlockSchema,
  UpsellDecisionBlockSchema,
  DeliveryActionBlockSchema,
]);

export const FunnelPageContentSchema = z.object({
  version: z.literal(1).default(1),
  theme: z
    .object({
      primaryColor: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/)
        .default('#10b981'),
      backgroundColor: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/)
        .default('#ffffff'),
    })
    .default({ primaryColor: '#10b981', backgroundColor: '#ffffff' }),
  blocks: z.array(FunnelBlockSchema).default([]),
});

export type FunnelBlock = z.infer<typeof FunnelBlockSchema>;
export type FunnelBlockType = FunnelBlock['blockType'];
export type FunnelPageContent = z.infer<typeof FunnelPageContentSchema>;

// ─── MÉTADONNÉES POUR LA PALETTE DE L'ÉDITEUR VISUEL ────────────────────────

export const BLOCK_REGISTRY_META: Record<
  FunnelBlockType,
  { label: string; category: 'CAPTURE' | 'PERSUASION' | 'MONETISATION' | 'LIVRAISON' }
> = {
  OPTIN_FORM: { label: 'Formulaire de capture (WhatsApp)', category: 'CAPTURE' },
  BOOKING_EMBED: { label: 'Calendrier de rendez-vous', category: 'CAPTURE' },
  VSL_VIDEO: { label: 'Vidéo VSL (CTA différé)', category: 'PERSUASION' },
  COUNTDOWN_TIMER: { label: 'Compte à rebours', category: 'PERSUASION' },
  SOCIAL_PROOF: { label: 'Preuve sociale & Captures WhatsApp', category: 'PERSUASION' },
  FAQ_ACCORDION: { label: 'FAQ / Objections', category: 'PERSUASION' },
  PRICING_CARDS: { label: 'Cartes Tarifs (XOF)', category: 'MONETISATION' },
  CHECKOUT_BUMP: { label: 'Commande + Order Bump', category: 'MONETISATION' },
  UPSELL_DECISION: { label: 'Décision Upsell / Downsell', category: 'MONETISATION' },
  DELIVERY_ACTION: { label: 'Livraison / Accès / WhatsApp', category: 'LIVRAISON' },
};
