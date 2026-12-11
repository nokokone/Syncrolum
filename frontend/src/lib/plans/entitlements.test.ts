/**
 * V42 — Tests unitaires de la matrice d'entitlements.
 *
 * Ces tests sont la preuve exécutable que l'héritage cumulatif est
 * appliqué dans la source unique de vérité : si un futur refactor
 * omet une capacité du socle ou duplique une capacité entre paliers,
 * le test casse.
 */
import { describe, it, expect } from 'vitest';
import {
  type Capability,
  PLAN_OWN_CAPABILITIES,
  PLAN_CAPABILITIES,
  PLAN_RANK,
  getEffectiveCapabilities,
  hasCapability,
  minPlanForCapability,
  normalizePlanSlug,
  toDbPlan,
  compareRank,
  isAtLeast,
  subAccountLimitFor,
  subAccountQuotaFor,
  planFromAgencyBillingSlug,
  planFromSignupChoice,
  highestPlan,
  UNLIMITED_QUOTA,
} from './entitlements';

describe('entitlements — héritage cumulatif obligatoire', () => {
  it('Growth inclut impérativement toutes les capacités de Starter', () => {
    const starter = PLAN_CAPABILITIES.starter;
    const growth = PLAN_CAPABILITIES.growth;
    for (const cap of starter) {
      expect(growth.has(cap)).toBe(true);
    }
  });

  it('Scale/SaaS Pro inclut impérativement toutes les capacités de Growth (donc Starter aussi)', () => {
    const growth = PLAN_CAPABILITIES.growth;
    const agency = PLAN_CAPABILITIES.agency;
    for (const cap of growth) {
      expect(agency.has(cap)).toBe(true);
    }
    for (const cap of PLAN_CAPABILITIES.starter) {
      expect(agency.has(cap)).toBe(true);
    }
  });

  it('Growth apporte au moins les capacités propres annoncées (API, sous-comptes illimités, domaine, branding)', () => {
    expect(hasCapability('growth', 'CAN_USE_API')).toBe(true);
    expect(hasCapability('growth', 'CAN_UNLIMITED_SUBACCOUNTS')).toBe(true);
    expect(hasCapability('growth', 'CAN_CUSTOM_DOMAIN')).toBe(true);
    expect(hasCapability('growth', 'CAN_BRANDING_CUSTOMIZATION')).toBe(true);
  });

  it('Scale/SaaS Pro apporte au moins les capacités propres annoncées (auto-provisioning, refacturation, refacturation IA)', () => {
    expect(hasCapability('agency', 'CAN_AUTO_PROVISION_TENANTS')).toBe(true);
    expect(hasCapability('agency', 'CAN_REBILL_SUBACCOUNTS')).toBe(true);
    expect(hasCapability('agency', 'CAN_REBILL_AI_CONVERSATION')).toBe(true);
  });

  it("Starter ne donne PAS accès aux capacités d'un palier supérieur", () => {
    expect(hasCapability('starter', 'CAN_USE_API')).toBe(false);
    expect(hasCapability('starter', 'CAN_CUSTOM_DOMAIN')).toBe(false);
    expect(hasCapability('starter', 'CAN_AUTO_PROVISION_TENANTS')).toBe(false);
  });

  it('Growth ne donne PAS accès aux capacités propres de Scale/SaaS Pro', () => {
    expect(hasCapability('growth', 'CAN_AUTO_PROVISION_TENANTS')).toBe(false);
    expect(hasCapability('growth', 'CAN_REBILL_SUBACCOUNTS')).toBe(false);
  });

  it("minPlanForCapability renvoie le palier minimal qui ouvre l'accès", () => {
    expect(minPlanForCapability('CAN_CAPTURE_LEADS')).toBe('starter');
    expect(minPlanForCapability('CAN_USE_API')).toBe('growth');
    expect(minPlanForCapability('CAN_AUTO_PROVISION_TENANTS')).toBe('agency');
  });

  it("PLAN_OWN_CAPABILITIES ne duplique pas une capacité d'un palier inférieur", () => {
    const starterOwn = new Set(PLAN_OWN_CAPABILITIES.starter);
    const growthOwn = new Set(PLAN_OWN_CAPABILITIES.growth);
    const agencyOwn = new Set(PLAN_OWN_CAPABILITIES.agency);

    for (const cap of growthOwn) {
      expect(starterOwn.has(cap)).toBe(false);
    }
    for (const cap of agencyOwn) {
      expect(starterOwn.has(cap)).toBe(false);
      expect(growthOwn.has(cap)).toBe(false);
    }
  });

  it('getEffectiveCapabilities fusionne tout le chemin', () => {
    const own = PLAN_OWN_CAPABILITIES.agency.length;
    const inherited = PLAN_OWN_CAPABILITIES.growth.length + PLAN_OWN_CAPABILITIES.starter.length;
    expect(getEffectiveCapabilities('agency').size).toBe(own + inherited);
  });

  it('PLAN_RANK ordonne du socle au plus élevé', () => {
    expect(PLAN_RANK).toEqual(['starter', 'growth', 'agency']);
  });
});

describe('entitlements — comparaisons & DB mapping', () => {
  it('compareRank reflète la hiérarchie', () => {
    expect(compareRank('starter', 'growth')).toBeLessThan(0);
    expect(compareRank('growth', 'starter')).toBeGreaterThan(0);
    expect(compareRank('agency', 'agency')).toBe(0);
  });

  it("isAtLeast reconnaît l'héritage (agency satisfait growth)", () => {
    expect(isAtLeast('agency', 'growth')).toBe(true);
    expect(isAtLeast('agency', 'starter')).toBe(true);
    expect(isAtLeast('growth', 'starter')).toBe(true);
    expect(isAtLeast('starter', 'growth')).toBe(false);
  });

  it('normalizePlanSlug accepte les valeurs DB UPPERCASE', () => {
    expect(normalizePlanSlug('STARTER')).toBe('starter');
    expect(normalizePlanSlug('GROWTH')).toBe('growth');
    expect(normalizePlanSlug('AGENCY')).toBe('agency');
    expect(normalizePlanSlug('ENTERPRISE')).toBe('agency');
  });

  it('normalizePlanSlug est robuste à la casse et aux valeurs inconnues', () => {
    expect(normalizePlanSlug('starter')).toBe('starter');
    expect(normalizePlanSlug('unknown-plan')).toBe('starter');
  });

  it('toDbPlan écrit la forme UPPERCASE attendue par la colonne Organization.plan', () => {
    expect(toDbPlan('starter')).toBe('STARTER');
    expect(toDbPlan('growth')).toBe('GROWTH');
    expect(toDbPlan('agency')).toBe('AGENCY');
  });
});

describe('entitlements — pas de capacité orpheline', () => {
  it('toute Capability doit être accordée par au moins un plan', () => {
    const allCaps: Capability[] = [
      'CAN_CAPTURE_LEADS',
      'CAN_NURTURE_CLOSE',
      'CAN_ONLINE_BOOKING',
      'CAN_USE_PIPELINES',
      'CAN_SOCIAL_CALENDAR',
      'CAN_BUILD_WEBSITES',
      'CAN_UNLIMITED_CONTACTS',
      'CAN_UNLIMITED_USERS',
      'CAN_UP_TO_3_SUBACCOUNTS',
      'CAN_MOBILE_MONEY_CHECKOUT',
      'CAN_USE_API',
      'CAN_EXTENDED_INTEGRATIONS',
      'CAN_UNLIMITED_SUBACCOUNTS',
      'CAN_CUSTOM_DOMAIN',
      'CAN_BRANDING_CUSTOMIZATION',
      'CAN_NETWORK_MODULE',
      'CAN_AUTO_PROVISION_TENANTS',
      'CAN_REBILL_SUBACCOUNTS',
      'CAN_REBILL_AI_CONVERSATION',
      'CAN_TENANT_ISOLATED_ROLES',
      'CAN_MULTI_TENANT_REPORTING',
    ];
    for (const cap of allCaps) {
      expect(minPlanForCapability(cap)).not.toBeNull();
    }
  });
});

describe('entitlements — limites dérivées et souscription', () => {
  it('le quota de sous-comptes suit la matrice : Starter 3, Growth et Scale illimités', () => {
    expect(subAccountLimitFor('starter')).toBe(3);
    expect(subAccountLimitFor('growth')).toBeNull();
    expect(subAccountLimitFor('agency')).toBeNull();
    expect(subAccountQuotaFor('starter')).toBe(3);
    expect(subAccountQuotaFor('growth')).toBe(UNLIMITED_QUOTA);
    expect(subAccountQuotaFor('agency')).toBe(UNLIMITED_QUOTA);
  });

  it('les offres Stripe agence correspondent aux trois paliers, dans l’ordre', () => {
    expect(planFromAgencyBillingSlug('AGENCY_STARTER')).toBe('starter');
    expect(planFromAgencyBillingSlug('AGENCY_GROWTH')).toBe('growth');
    expect(planFromAgencyBillingSlug('AGENCY_UNLIMITED')).toBe('agency');
    expect(planFromAgencyBillingSlug('INCONNU')).toBeNull();
    expect(planFromAgencyBillingSlug(null)).toBeNull();
  });

  it('le choix fait à l’inscription donne le bon palier', () => {
    expect(planFromSignupChoice('STARTER')).toBe('starter');
    expect(planFromSignupChoice('UNLIMITED')).toBe('growth');
    expect(planFromSignupChoice('PRO')).toBe('agency');
    expect(planFromSignupChoice(undefined)).toBe('starter');
  });

  it('un locataire qui souscrit Growth reçoit tous les droits Starter + ceux de Growth', () => {
    const subscribed = planFromSignupChoice('UNLIMITED');
    for (const cap of PLAN_OWN_CAPABILITIES.starter) {
      expect(hasCapability(subscribed, cap)).toBe(true);
    }
    for (const cap of PLAN_OWN_CAPABILITIES.growth) {
      expect(hasCapability(subscribed, cap)).toBe(true);
    }
  });

  it('un locataire qui souscrit Scale reçoit tous les droits Growth et Starter + ceux de Scale', () => {
    const subscribed = planFromAgencyBillingSlug('AGENCY_UNLIMITED')!;
    for (const tier of ['starter', 'growth', 'agency'] as const) {
      for (const cap of PLAN_OWN_CAPABILITIES[tier]) {
        expect(hasCapability(subscribed, cap)).toBe(true);
      }
    }
  });

  it('highestPlan garde le palier le plus élevé', () => {
    expect(highestPlan('starter', 'agency', 'growth')).toBe('agency');
    expect(highestPlan(null, undefined)).toBe('starter');
    expect(highestPlan('growth', null)).toBe('growth');
  });
});
