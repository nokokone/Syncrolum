import { describe, it, expect } from 'vitest';
import {
  FunnelBlockSchema,
  FunnelPageContentSchema,
  BLOCK_REGISTRY_META,
  type FunnelBlockType,
} from './funnel-blocks';

describe('Funnel Block Schemas & Registry', () => {
  const all10BlockTypes: FunnelBlockType[] = [
    'OPTIN_FORM',
    'BOOKING_EMBED',
    'VSL_VIDEO',
    'COUNTDOWN_TIMER',
    'SOCIAL_PROOF',
    'FAQ_ACCORDION',
    'PRICING_CARDS',
    'CHECKOUT_BUMP',
    'UPSELL_DECISION',
    'DELIVERY_ACTION',
  ];

  it('BLOCK_REGISTRY_META registers exactly all 10 block types with categories', () => {
    for (const type of all10BlockTypes) {
      expect(BLOCK_REGISTRY_META[type]).toBeDefined();
      expect(BLOCK_REGISTRY_META[type].label).toBeTruthy();
      expect(['CAPTURE', 'PERSUASION', 'MONETISATION', 'LIVRAISON']).toContain(
        BLOCK_REGISTRY_META[type].category,
      );
    }
    expect(Object.keys(BLOCK_REGISTRY_META)).toHaveLength(10);
  });

  it('FunnelBlockSchema validates sample valid blocks of each category', () => {
    // 1. Optin
    const optin = FunnelBlockSchema.parse({
      id: 'blk_optin_1',
      blockType: 'OPTIN_FORM',
      props: {
        headline: 'Recevez votre accès exclusif',
        fields: ['firstName', 'phone'],
        defaultCountryCode: '+225',
      },
    });
    expect(optin.blockType).toBe('OPTIN_FORM');

    // 2. Booking
    const booking = FunnelBlockSchema.parse({
      id: 'blk_booking_1',
      blockType: 'BOOKING_EMBED',
      props: {
        headline: 'Réservez votre appel',
        calendarId: 'a0000000-0000-4000-8000-000000000001',
        durationMin: 30,
      },
    });
    expect(booking.blockType).toBe('BOOKING_EMBED');

    // 3. VSL
    const vsl = FunnelBlockSchema.parse({
      id: 'blk_vsl_1',
      blockType: 'VSL_VIDEO',
      props: {
        provider: 'YOUTUBE',
        videoUrl: 'https://youtube.com/watch?v=dQw4w9WgXcQ',
        revealCtaAfterSec: 120,
      },
    });
    expect(vsl.blockType).toBe('VSL_VIDEO');

    // 4. Countdown
    const countdown = FunnelBlockSchema.parse({
      id: 'blk_cd_1',
      blockType: 'COUNTDOWN_TIMER',
      props: {
        mode: 'EVERGREEN',
        durationMin: 15,
        onExpireAction: 'HIDE_OFFER',
      },
    });
    expect(countdown.blockType).toBe('COUNTDOWN_TIMER');

    // 5. Social Proof
    const social = FunnelBlockSchema.parse({
      id: 'blk_sp_1',
      blockType: 'SOCIAL_PROOF',
      props: {
        headline: 'Témoignages de nos leaders',
        layout: 'GRID',
        showPaymentBadges: true,
        items: [
          {
            id: 'item_1',
            author: 'Kouassi Yves',
            roleOrCity: 'Abidjan',
            quote: 'Le Plan 48h a transformé mes résultats.',
            rating: 5,
          },
        ],
      },
    });
    expect(social.blockType).toBe('SOCIAL_PROOF');

    // 6. Faq
    const faq = FunnelBlockSchema.parse({
      id: 'blk_faq_1',
      blockType: 'FAQ_ACCORDION',
      props: {
        headline: 'Questions fréquentes',
        items: [
          {
            id: 'q_1',
            question: 'Comment payer par Wave ?',
            answer: 'Sélectionnez Wave sur la page de paiement sécurisée.',
          },
        ],
      },
    });
    expect(faq.blockType).toBe('FAQ_ACCORDION');

    // 7. Pricing
    const pricing = FunnelBlockSchema.parse({
      id: 'blk_price_1',
      blockType: 'PRICING_CARDS',
      props: {
        headline: 'Choisissez votre pack de démarrage',
        plans: [
          {
            offerId: 'a0000000-0000-4000-8000-000000000002',
            badge: 'Populaire',
            features: ['Module 1', 'Module 2'],
            highlighted: true,
            ctaLabel: 'Rejoindre',
          },
        ],
      },
    });
    expect(pricing.blockType).toBe('PRICING_CARDS');

    // 8. Checkout Bump
    const checkout = FunnelBlockSchema.parse({
      id: 'blk_chk_1',
      blockType: 'CHECKOUT_BUMP',
      props: {
        mainOfferId: 'a0000000-0000-4000-8000-000000000003',
        bumpOfferId: 'a0000000-0000-4000-8000-000000000004',
        bumpHeadline: 'Ajouter le Kit Audio',
        providers: ['BICTORYS', 'STRIPE'],
      },
    });
    expect(checkout.blockType).toBe('CHECKOUT_BUMP');

    // 9. Upsell Decision
    const upsell = FunnelBlockSchema.parse({
      id: 'blk_up_1',
      blockType: 'UPSELL_DECISION',
      props: {
        offerId: 'a0000000-0000-4000-8000-000000000005',
        acceptLabel: 'Oui, ajouter à ma commande',
        declineLabel: 'Non merci',
      },
    });
    expect(upsell.blockType).toBe('UPSELL_DECISION');

    // 10. Delivery Action
    const delivery = FunnelBlockSchema.parse({
      id: 'blk_del_1',
      blockType: 'DELIVERY_ACTION',
      props: {
        actionType: 'WHATSAPP_CHAT',
        buttonLabel: 'Contacter mon parrain sur WhatsApp',
        whatsappPhone: '+2250700000000',
        whatsappMessage: 'Bonjour, je viens de finaliser mon inscription !',
      },
    });
    expect(delivery.blockType).toBe('DELIVERY_ACTION');
  });

  it('FunnelPageContentSchema parses full page content with theme and multiple blocks', () => {
    const pageContent = FunnelPageContentSchema.parse({
      version: 1,
      theme: {
        primaryColor: '#6366f1',
        backgroundColor: '#ffffff',
      },
      blocks: [
        {
          id: 'blk_1',
          blockType: 'OPTIN_FORM',
          props: {
            headline: 'Formation Offerte : Plan 48h',
            fields: ['firstName', 'phone'],
          },
        },
        {
          id: 'blk_2',
          blockType: 'DELIVERY_ACTION',
          props: {
            actionType: 'COURSE_ACCESS',
            buttonLabel: 'Accéder à ma formation',
            targetUrl: '/app/memberships/portal',
          },
        },
      ],
    });

    expect(pageContent.version).toBe(1);
    expect(pageContent.theme.primaryColor).toBe('#6366f1');
    expect(pageContent.blocks).toHaveLength(2);
  });
});
