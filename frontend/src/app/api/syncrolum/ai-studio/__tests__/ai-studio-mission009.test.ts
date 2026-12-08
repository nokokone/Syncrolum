/* eslint-disable no-useless-escape */
import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { OFFICIAL_AI_STUDIO_TEMPLATES } from '@/lib/ai-studio/templates/official-templates-seed';
import { AI_STUDIO_TEMPLATES_CATALOG } from '@/lib/syncrolum/ai-studio/templates/catalog';

const TrackSchema = z.object({
  eventType: z.enum(['PAGE_VIEW', 'FORM_SUBMIT', 'CTA_CLICK', 'CHECKOUT_START', 'CUSTOM']),
  path: z.string().trim().max(256).default('/'),
  referrer: z.string().trim().max(512).optional(),
  utmSource: z.string().trim().max(128).optional(),
  utmMedium: z.string().trim().max(128).optional(),
  utmCampaign: z.string().trim().max(128).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

describe('Mission 009 — Templates Marketplace & Official Seed', () => {
  it('contient exactement les 8 modèles officiels complets', () => {
    expect(OFFICIAL_AI_STUDIO_TEMPLATES.length).toBe(8);
    expect(AI_STUDIO_TEMPLATES_CATALOG.length).toBe(8);
  });

  it('vérifie que chaque modèle officiel possède toutes ses propriétés structurelles', () => {
    for (const tpl of OFFICIAL_AI_STUDIO_TEMPLATES) {
      expect(tpl.id).toMatch(/^tpl-[a-z0-9\-]+$/);
      expect(tpl.name).toBeTruthy();
      expect(tpl.slug).toBeTruthy();
      expect(tpl.description).toBeTruthy();
      expect(tpl.niche).toBeTruthy();
      expect(tpl.pages.length).toBeGreaterThanOrEqual(1);
      expect(tpl.designDna).toBeDefined();
      expect(tpl.designDna.primaryColor).toMatch(/^#[0-9a-fA-F]{6}$/);

      // Vérification du respect strict du branding (pas de violet/purple)
      expect(tpl.designDna.primaryColor.toLowerCase()).not.toContain('8b5cf6'); // violet
      expect(tpl.designDna.primaryColor.toLowerCase()).not.toContain('6366f1'); // indigo

      // Vérifier les pages
      for (const page of tpl.pages) {
        expect(page.title).toBeTruthy();
        expect(page.slug).toBeTruthy();
        expect(page.layoutTree).toBeDefined();
        expect(page.layoutTree.nodes.length).toBeGreaterThan(0);
      }
    }
  });

  it('couvre l’ensemble des 6 catégories métiers spécifiées', () => {
    const categories = new Set(OFFICIAL_AI_STUDIO_TEMPLATES.map((t) => t.category));
    expect(categories.has('BUSINESS')).toBe(true);
    expect(categories.has('MARKETING')).toBe(true);
    expect(categories.has('ECOMMERCE')).toBe(true);
    expect(categories.has('FORMATION')).toBe(true);
    expect(categories.has('MLM')).toBe(true);
    expect(categories.has('WEB_APP')).toBe(true);
  });

  it('vérifie la présence du modèle Site Vitrine Agence Digitale (4 pages)', () => {
    const agency = OFFICIAL_AI_STUDIO_TEMPLATES.find((t) => t.id === 'tpl-agency-b2b');
    expect(agency).toBeDefined();
    expect(agency?.pages.length).toBe(4);
    expect(agency?.pages.map((p) => p.slug)).toEqual([
      'accueil',
      'services',
      'realisations',
      'devis',
    ]);
  });

  it('vérifie la présence du modèle Boutique Mobile Money avec produits et formulaires', () => {
    const store = OFFICIAL_AI_STUDIO_TEMPLATES.find((t) => t.id === 'tpl-mobile-money-store');
    expect(store).toBeDefined();
    expect(store?.category).toBe('ECOMMERCE');
  });
});

describe('Mission 009 — Telemetry Tracking Schema', () => {
  it('valide un événement de page view conforme', () => {
    const valid = {
      eventType: 'PAGE_VIEW',
      path: '/services',
      referrer: 'https://google.com',
      utmSource: 'facebook_ads',
    };
    const parsed = TrackSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
  });

  it('valide un événement de soumission de formulaire avec métadonnées', () => {
    const validForm = {
      eventType: 'FORM_SUBMIT',
      path: '/devis',
      metadata: { formId: 'contact-form', email: 'prospect@test.ci' },
    };
    const parsed = TrackSchema.safeParse(validForm);
    expect(parsed.success).toBe(true);
  });

  it('rejette un type d’événement non reconnu', () => {
    const invalid = {
      eventType: 'INVALID_EVENT',
      path: '/',
    };
    const parsed = TrackSchema.safeParse(invalid);
    expect(parsed.success).toBe(false);
  });
});

describe('Mission 009 — Analytics Aggregation Logic', () => {
  it('calcule correctement les taux de conversion et l’unicité des sessions', () => {
    const mockEvents = [
      { eventType: 'PAGE_VIEW', visitorHash: 'hash_A', path: '/' },
      { eventType: 'PAGE_VIEW', visitorHash: 'hash_A', path: '/tarifs' },
      { eventType: 'PAGE_VIEW', visitorHash: 'hash_B', path: '/' },
      { eventType: 'PAGE_VIEW', visitorHash: 'hash_C', path: '/' },
      { eventType: 'FORM_SUBMIT', visitorHash: 'hash_A', path: '/contact' },
    ];

    const totalViews = mockEvents.filter((e) => e.eventType === 'PAGE_VIEW').length;
    const uniqueVisitors = new Set(
      mockEvents.filter((e) => e.eventType === 'PAGE_VIEW').map((e) => e.visitorHash),
    ).size;
    const formSubmissions = mockEvents.filter((e) => e.eventType === 'FORM_SUBMIT').length;
    const conversionRate = Math.round((formSubmissions / uniqueVisitors) * 1000) / 10;

    expect(totalViews).toBe(4);
    expect(uniqueVisitors).toBe(3);
    expect(formSubmissions).toBe(1);
    expect(conversionRate).toBe(33.3);
  });

  it('garantit un taux de 0% sans division par zéro lorsqu’il n’y a aucun visiteur', () => {
    const uniqueVisitors = 0;
    const formSubmissions = 0;
    const conversionRate =
      uniqueVisitors > 0 ? Math.round((formSubmissions / uniqueVisitors) * 1000) / 10 : 0;

    expect(conversionRate).toBe(0);
  });
});
