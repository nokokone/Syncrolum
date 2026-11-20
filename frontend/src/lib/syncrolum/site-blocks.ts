// Shared Site/Page & Funnel block type definitions + Zod validator.
// Each SitePage / FunnelStep stores an ordered array of these in blocksJson / contentJson.
// The public renderer reads the array and dispatches on `kind`.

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

// ─── 10 BLOCS DE CONVERSION SPECIFIQUES AUX TUNNELS ─────────────────────────

// 1. Blocs de Capture & Qualification
export type OptinFormBlock = {
  kind: 'optin_form' | 'OPTIN_FORM';
  title?: string;
  subtitle?: string;
  fields?: Array<'name' | 'phone' | 'email'>;
  submitLabel?: string;
  applyTag?: string;
  redirectUrl?: string;
};

export type BookingEmbedBlock = {
  kind: 'booking_embed' | 'BOOKING_EMBED';
  title?: string;
  subtitle?: string;
  calendarId: string;
  durationMin?: number;
  confirmStepId?: string;
  redirectUrl?: string;
};

// 2. Blocs de Persuasion & Urgence
export type VslVideoBlock = {
  kind: 'vsl_video' | 'VSL_VIDEO';
  title?: string;
  provider: 'youtube' | 'vimeo' | 'cloudinary' | 'direct';
  videoUrl: string;
  autoplay?: boolean;
  revealCtaAfterSec?: number;
  ctaLabel?: string;
  ctaHref?: string;
};

export type CountdownTimerBlock = {
  kind: 'countdown_timer' | 'COUNTDOWN_TIMER';
  title?: string;
  mode?: 'FIXED' | 'EVERGREEN';
  endDate?: string;
  durationMin?: number;
  onExpireAction?: 'HIDE_OFFER' | 'REDIRECT';
  redirectUrl?: string;
};

export type SocialProofBlock = {
  kind: 'social_proof' | 'SOCIAL_PROOF';
  title?: string;
  subtitle?: string;
  layout?: 'GRID' | 'CAROUSEL';
  items?: Array<{
    name: string;
    role?: string;
    avatarUrl?: string;
    rating?: number;
    text: string;
  }>;
  showPaymentBadges?: boolean;
};

export type FaqAccordionBlock = {
  kind: 'faq_accordion' | 'FAQ_ACCORDION';
  title?: string;
  subtitle?: string;
  items?: Array<{
    question: string;
    answer: string;
  }>;
  defaultOpenIndex?: number;
};

// 3. Blocs de Monétisation & Panier Moyen
export type PricingCardsBlock = {
  kind: 'pricing_cards' | 'PRICING_CARDS';
  title?: string;
  subtitle?: string;
  plans?: Array<{
    offerId?: string;
    name: string;
    priceXof: number;
    compareAtXof?: number;
    badge?: string;
    highlighted?: boolean;
    features: string[];
    ctaLabel?: string;
    checkoutUrl?: string;
  }>;
};

export type CheckoutBumpBlock = {
  kind: 'checkout_bump' | 'CHECKOUT_BUMP';
  title?: string;
  mainOfferId: string;
  bumpOfferId?: string;
  bumpHeadline?: string;
  bumpDescription?: string;
  providers?: Array<'BICTORYS' | 'STRIPE'>;
  mainOfferPriceXof?: number;
  bumpOfferPriceXof?: number;
  mainOfferName?: string;
  bumpOfferName?: string;
};

export type UpsellDecisionBlock = {
  kind: 'upsell_decision' | 'UPSELL_DECISION';
  offerId: string;
  offerName?: string;
  priceXof?: number;
  acceptLabel?: string;
  declineLabel?: string;
  showProgressSteps?: boolean;
  nextStepUrl?: string;
  altStepUrl?: string;
  parentOrderId?: string;
};

// 4. Bloc de Livraison & Contact Direct
export type DeliveryActionBlock = {
  kind: 'delivery_action' | 'DELIVERY_ACTION';
  title?: string;
  subtitle?: string;
  actionType: 'DOWNLOAD' | 'COURSE_ACCESS' | 'WHATSAPP_CHAT' | 'AFFILIATE_REDIRECT';
  targetUrl?: string;
  whatsappNumber?: string;
  whatsappMessage?: string;
  label?: string;
};

export type Block =
  | HeroBlock
  | MarkdownBlock
  | FeaturesBlock
  | CtaBlock
  | FormBlock
  | TestimonialsBlock
  | CheckoutBlock
  | OptinFormBlock
  | BookingEmbedBlock
  | VslVideoBlock
  | CountdownTimerBlock
  | SocialProofBlock
  | FaqAccordionBlock
  | PricingCardsBlock
  | CheckoutBumpBlock
  | UpsellDecisionBlock
  | DeliveryActionBlock;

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
  // 10 Conversion Blocks (lowercase & uppercase variants for zero-break compatibility)
  z.object({
    kind: z.literal('optin_form'),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
    fields: z.array(z.enum(['name', 'phone', 'email'])).optional(),
    submitLabel: z.string().max(120).optional(),
    applyTag: z.string().max(80).optional(),
    redirectUrl: z.string().max(500).optional(),
  }),
  z.object({
    kind: z.literal('OPTIN_FORM'),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
    fields: z.array(z.enum(['name', 'phone', 'email'])).optional(),
    submitLabel: z.string().max(120).optional(),
    applyTag: z.string().max(80).optional(),
    redirectUrl: z.string().max(500).optional(),
  }),
  z.object({
    kind: z.literal('booking_embed'),
    calendarId: z.string().min(1),
    durationMin: z.number().int().min(5).max(240).optional(),
    confirmStepId: z.string().optional(),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
    redirectUrl: z.string().max(500).optional(),
  }),
  z.object({
    kind: z.literal('BOOKING_EMBED'),
    calendarId: z.string().min(1),
    durationMin: z.number().int().min(5).max(240).optional(),
    confirmStepId: z.string().optional(),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
    redirectUrl: z.string().max(500).optional(),
  }),
  z.object({
    kind: z.literal('vsl_video'),
    title: z.string().max(200).optional(),
    provider: z.enum(['youtube', 'vimeo', 'cloudinary', 'direct']),
    videoUrl: z.string().min(1),
    autoplay: z.boolean().optional(),
    revealCtaAfterSec: z.number().int().min(0).optional(),
    ctaLabel: z.string().max(120).optional(),
    ctaHref: z.string().max(500).optional(),
  }),
  z.object({
    kind: z.literal('VSL_VIDEO'),
    title: z.string().max(200).optional(),
    provider: z.enum(['youtube', 'vimeo', 'cloudinary', 'direct']),
    videoUrl: z.string().min(1),
    autoplay: z.boolean().optional(),
    revealCtaAfterSec: z.number().int().min(0).optional(),
    ctaLabel: z.string().max(120).optional(),
    ctaHref: z.string().max(500).optional(),
  }),
  z.object({
    kind: z.literal('countdown_timer'),
    title: z.string().max(200).optional(),
    mode: z.enum(['FIXED', 'EVERGREEN']).optional(),
    endDate: z.string().optional(),
    durationMin: z.number().int().min(1).max(10080).optional(),
    onExpireAction: z.enum(['HIDE_OFFER', 'REDIRECT']).optional(),
    redirectUrl: z.string().max(500).optional(),
  }),
  z.object({
    kind: z.literal('COUNTDOWN_TIMER'),
    title: z.string().max(200).optional(),
    mode: z.enum(['FIXED', 'EVERGREEN']).optional(),
    endDate: z.string().optional(),
    durationMin: z.number().int().min(1).max(10080).optional(),
    onExpireAction: z.enum(['HIDE_OFFER', 'REDIRECT']).optional(),
    redirectUrl: z.string().max(500).optional(),
  }),
  z.object({
    kind: z.literal('social_proof'),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
    layout: z.enum(['GRID', 'CAROUSEL']).optional(),
    items: z
      .array(
        z.object({
          name: z.string().min(1).max(120),
          role: z.string().max(120).optional(),
          avatarUrl: z.string().max(1000).optional(),
          rating: z.number().int().min(1).max(5).optional(),
          text: z.string().min(1).max(2000),
        }),
      )
      .optional(),
    showPaymentBadges: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('SOCIAL_PROOF'),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
    layout: z.enum(['GRID', 'CAROUSEL']).optional(),
    items: z
      .array(
        z.object({
          name: z.string().min(1).max(120),
          role: z.string().max(120).optional(),
          avatarUrl: z.string().max(1000).optional(),
          rating: z.number().int().min(1).max(5).optional(),
          text: z.string().min(1).max(2000),
        }),
      )
      .optional(),
    showPaymentBadges: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('faq_accordion'),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
    items: z
      .array(
        z.object({
          question: z.string().min(1).max(300),
          answer: z.string().min(1).max(4000),
        }),
      )
      .optional(),
    defaultOpenIndex: z.number().int().min(0).optional(),
  }),
  z.object({
    kind: z.literal('FAQ_ACCORDION'),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
    items: z
      .array(
        z.object({
          question: z.string().min(1).max(300),
          answer: z.string().min(1).max(4000),
        }),
      )
      .optional(),
    defaultOpenIndex: z.number().int().min(0).optional(),
  }),
  z.object({
    kind: z.literal('pricing_cards'),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
    plans: z
      .array(
        z.object({
          offerId: z.string().optional(),
          name: z.string().min(1).max(120),
          priceXof: z.number().int().min(0),
          compareAtXof: z.number().int().min(0).optional(),
          badge: z.string().max(60).optional(),
          highlighted: z.boolean().optional(),
          features: z.array(z.string().min(1).max(200)),
          ctaLabel: z.string().max(60).optional(),
          checkoutUrl: z.string().max(500).optional(),
        }),
      )
      .optional(),
  }),
  z.object({
    kind: z.literal('PRICING_CARDS'),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
    plans: z
      .array(
        z.object({
          offerId: z.string().optional(),
          name: z.string().min(1).max(120),
          priceXof: z.number().int().min(0),
          compareAtXof: z.number().int().min(0).optional(),
          badge: z.string().max(60).optional(),
          highlighted: z.boolean().optional(),
          features: z.array(z.string().min(1).max(200)),
          ctaLabel: z.string().max(60).optional(),
          checkoutUrl: z.string().max(500).optional(),
        }),
      )
      .optional(),
  }),
  z.object({
    kind: z.literal('checkout_bump'),
    title: z.string().max(200).optional(),
    mainOfferId: z.string().min(1),
    bumpOfferId: z.string().optional(),
    bumpHeadline: z.string().max(200).optional(),
    bumpDescription: z.string().max(1000).optional(),
    providers: z.array(z.enum(['BICTORYS', 'STRIPE'])).optional(),
    mainOfferPriceXof: z.number().int().min(0).optional(),
    bumpOfferPriceXof: z.number().int().min(0).optional(),
    mainOfferName: z.string().max(120).optional(),
    bumpOfferName: z.string().max(120).optional(),
  }),
  z.object({
    kind: z.literal('CHECKOUT_BUMP'),
    title: z.string().max(200).optional(),
    mainOfferId: z.string().min(1),
    bumpOfferId: z.string().optional(),
    bumpHeadline: z.string().max(200).optional(),
    bumpDescription: z.string().max(1000).optional(),
    providers: z.array(z.enum(['BICTORYS', 'STRIPE'])).optional(),
    mainOfferPriceXof: z.number().int().min(0).optional(),
    bumpOfferPriceXof: z.number().int().min(0).optional(),
    mainOfferName: z.string().max(120).optional(),
    bumpOfferName: z.string().max(120).optional(),
  }),
  z.object({
    kind: z.literal('upsell_decision'),
    offerId: z.string().min(1),
    offerName: z.string().max(120).optional(),
    priceXof: z.number().int().min(0).optional(),
    acceptLabel: z.string().max(120).optional(),
    declineLabel: z.string().max(200).optional(),
    showProgressSteps: z.boolean().optional(),
    nextStepUrl: z.string().max(500).optional(),
    altStepUrl: z.string().max(500).optional(),
    parentOrderId: z.string().optional(),
  }),
  z.object({
    kind: z.literal('UPSELL_DECISION'),
    offerId: z.string().min(1),
    offerName: z.string().max(120).optional(),
    priceXof: z.number().int().min(0).optional(),
    acceptLabel: z.string().max(120).optional(),
    declineLabel: z.string().max(200).optional(),
    showProgressSteps: z.boolean().optional(),
    nextStepUrl: z.string().max(500).optional(),
    altStepUrl: z.string().max(500).optional(),
    parentOrderId: z.string().optional(),
  }),
  z.object({
    kind: z.literal('delivery_action'),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
    actionType: z.enum(['DOWNLOAD', 'COURSE_ACCESS', 'WHATSAPP_CHAT', 'AFFILIATE_REDIRECT']),
    targetUrl: z.string().max(1000).optional(),
    whatsappNumber: z.string().max(40).optional(),
    whatsappMessage: z.string().max(1000).optional(),
    label: z.string().max(120).optional(),
  }),
  z.object({
    kind: z.literal('DELIVERY_ACTION'),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(400).optional(),
    actionType: z.enum(['DOWNLOAD', 'COURSE_ACCESS', 'WHATSAPP_CHAT', 'AFFILIATE_REDIRECT']),
    targetUrl: z.string().max(1000).optional(),
    whatsappNumber: z.string().max(40).optional(),
    whatsappMessage: z.string().max(1000).optional(),
    label: z.string().max(120).optional(),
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
    case 'optin_form':
    case 'OPTIN_FORM':
      return {
        kind: 'optin_form',
        title: 'Accès Immédiat WhatsApp',
        subtitle: 'Recevez votre kit de formation directement sur WhatsApp.',
        fields: ['name', 'phone', 'email'],
        submitLabel: 'Débloquer mon accès gratuit',
      };
    case 'booking_embed':
    case 'BOOKING_EMBED':
      return {
        kind: 'booking_embed',
        calendarId: 'cal_default',
        durationMin: 30,
        title: 'Réservez votre Session Stratégique',
        subtitle: 'Échangez 30 minutes avec un Closer pour valider votre plan.',
      };
    case 'vsl_video':
    case 'VSL_VIDEO':
      return {
        kind: 'vsl_video',
        title: 'Regardez la présentation avant de continuer',
        provider: 'youtube',
        videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        revealCtaAfterSec: 0,
        ctaLabel: 'Accéder à l’offre spéciale',
      };
    case 'countdown_timer':
    case 'COUNTDOWN_TIMER':
      return {
        kind: 'countdown_timer',
        title: 'Offre spéciale limitée dans le temps :',
        mode: 'EVERGREEN',
        durationMin: 15,
        onExpireAction: 'HIDE_OFFER',
      };
    case 'social_proof':
    case 'SOCIAL_PROOF':
      return {
        kind: 'social_proof',
        title: 'Ce que disent nos membres',
        layout: 'GRID',
        showPaymentBadges: true,
      };
    case 'faq_accordion':
    case 'FAQ_ACCORDION':
      return {
        kind: 'faq_accordion',
        title: 'Questions Fréquentes',
      };
    case 'pricing_cards':
    case 'PRICING_CARDS':
      return {
        kind: 'pricing_cards',
        title: 'Choisissez votre formule',
      };
    case 'checkout_bump':
    case 'CHECKOUT_BUMP':
      return {
        kind: 'checkout_bump',
        mainOfferId: 'main_offer',
        bumpOfferId: 'bump_offer',
        bumpHeadline: 'Offre exclusive en 1 clic (Order Bump)',
      };
    case 'upsell_decision':
    case 'UPSELL_DECISION':
      return {
        kind: 'upsell_decision',
        offerId: 'upsell_offer',
        priceXof: 35000,
        offerName: 'Coaching VIP Accélérateur',
      };
    case 'delivery_action':
    case 'DELIVERY_ACTION':
      return {
        kind: 'delivery_action',
        actionType: 'COURSE_ACCESS',
        title: 'Félicitations pour votre commande !',
        subtitle: 'Votre accès est débloqué. Cliquez ci-dessous pour démarrer.',
      };
  }
}
