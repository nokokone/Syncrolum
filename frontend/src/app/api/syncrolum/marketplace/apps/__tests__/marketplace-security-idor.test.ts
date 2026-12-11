import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as installApp, DELETE as uninstallApp } from '../[slug]/install/route';
import { GET as listApps } from '../route';
import { userHasOrgAccess, checkUserCanManageOrgApps } from '@/lib/server/marketplace/auth';

// ─────────────────────────────────────────────────────────────────────────────
// Mocks d'authentification et cookies
// ─────────────────────────────────────────────────────────────────────────────

let mockUserId = 'user_alice';
let mockActiveOrgCookie: string | undefined = 'org_alice';
let mockAgencyModeCookie: string | undefined = undefined;

vi.mock('@/lib/server/middleware', () => ({
  requireAuth: vi.fn(async () => ({
    user: { sub: mockUserId, email: `${mockUserId}@syncrolum.com` },
  })),
}));

vi.mock('@/lib/server/auth', () => ({
  verifyCsrf: vi.fn(() => null), // CSRF valide par défaut dans les tests unitaires
}));

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({
    get: vi.fn((name: string) => {
      if (name === 'syncrolum-active-org' || name === 'app-active-org') {
        return mockActiveOrgCookie ? { value: mockActiveOrgCookie } : undefined;
      }
      if (name === 'syncrolum-agency-mode' || name === 'app-agency-mode') {
        return mockAgencyModeCookie ? { value: mockAgencyModeCookie } : undefined;
      }
      return undefined;
    }),
  })),
}));

// ─────────────────────────────────────────────────────────────────────────────
// Mocks de base de données Prisma
// ─────────────────────────────────────────────────────────────────────────────

const mockOrganizations: Record<string, any> = {
  org_alice: {
    id: 'org_alice',
    ownerId: 'user_alice',
    kind: 'PRIMARY',
    parentOrganizationId: null,
  },
  org_bob_victim: {
    id: 'org_bob_victim',
    ownerId: 'user_bob',
    kind: 'PRIMARY',
    parentOrganizationId: null,
  },
  org_sub_authorized: {
    id: 'org_sub_authorized',
    ownerId: 'user_sub_owner',
    kind: 'SUB_ACCOUNT',
    parentOrganizationId: 'org_agency_parent',
  },
  org_sub_unauthorized: {
    id: 'org_sub_unauthorized',
    ownerId: 'user_other',
    kind: 'SUB_ACCOUNT',
    parentOrganizationId: 'org_other_agency',
  },
};

const mockMemberships: Record<string, any> = {
  // Alice est membre simple (rôle MEMBER) dans org_member_only
  'org_member_only:user_alice': {
    id: 'mem_1',
    organizationId: 'org_member_only',
    userId: 'user_alice',
    role: 'MEMBER',
    allowedSubAccountIds: [],
  },
  // Alice est ADMIN dans org_admin
  'org_admin:user_alice': {
    id: 'mem_2',
    organizationId: 'org_admin',
    userId: 'user_alice',
    role: 'ADMIN',
    allowedSubAccountIds: [],
  },
  // Alice est membre d'agence avec accès délégué à org_sub_authorized
  'org_agency_parent:user_alice': {
    id: 'mem_3',
    organizationId: 'org_agency_parent',
    userId: 'user_alice',
    role: 'ADMIN',
    allowedSubAccountIds: ['org_sub_authorized'],
  },
};

mockOrganizations.org_member_only = {
  id: 'org_member_only',
  ownerId: 'user_charlie',
  kind: 'PRIMARY',
  parentOrganizationId: null,
};
mockOrganizations.org_admin = {
  id: 'org_admin',
  ownerId: 'user_charlie',
  kind: 'PRIMARY',
  parentOrganizationId: null,
};

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    organization: {
      findUnique: vi.fn(async ({ where }) => mockOrganizations[where.id] ?? null),
      findFirst: vi.fn(async ({ where }) => {
        if (where?.ownerId) {
          const found = Object.values(mockOrganizations).find(
            (o: any) => o.ownerId === where.ownerId,
          );
          return found ? { id: found.id } : null;
        }
        return null;
      }),
    },
    organizationMember: {
      findFirst: vi.fn(async ({ where }) => {
        const key = `${where.organizationId}:${where.userId}`;
        return mockMemberships[key] ?? null;
      }),
    },
    agency: {
      findFirst: vi.fn(async ({ where }) => {
        if (where?.ownerId === 'user_agency_owner') {
          return { id: 'agency_123', ownerId: 'user_agency_owner' };
        }
        return null;
      }),
    },
    marketplaceApp: {
      findUnique: vi.fn(async ({ where }) => {
        if (where.slug === 'whatsapp-automation') {
          return {
            id: 'app_whatsapp',
            slug: 'whatsapp-automation',
            name: 'WhatsApp Automation',
            distributionType: 'ALL',
            isActive: true,
          };
        }
        if (where.slug === 'agency-billing-pro') {
          return {
            id: 'app_agency_only',
            slug: 'agency-billing-pro',
            name: 'Agency Billing Pro',
            distributionType: 'AGENCY_ONLY',
            isActive: true,
          };
        }
        return null;
      }),
      findMany: vi.fn(async () => [
        {
          id: 'app_whatsapp',
          slug: 'whatsapp-automation',
          name: 'WhatsApp Automation',
          isActive: true,
        },
      ]),
      count: vi.fn(async () => 1),
      groupBy: vi.fn(async () => [{ category: 'CRM', _count: { id: 1 } }]),
    },
    installedMarketplaceApp: {
      findFirst: vi.fn(async ({ where }) => {
        if (where.appId === 'app_whatsapp' && where.organizationId === 'org_alice') {
          return { id: 'inst_alice', appId: 'app_whatsapp', organizationId: 'org_alice' };
        }
        if (where.appId === 'app_whatsapp' && where.organizationId === 'org_bob_victim') {
          return { id: 'inst_bob', appId: 'app_whatsapp', organizationId: 'org_bob_victim' };
        }
        return null;
      }),
      findMany: vi.fn(async () => []),
      create: vi.fn(async ({ data }) => ({
        id: 'inst_new_' + Date.now(),
        ...data,
      })),
      update: vi.fn(async ({ where, data }) => ({
        id: where.id,
        organizationId: 'org_alice',
        ...data,
      })),
      delete: vi.fn(async ({ where }) => ({
        id: where.id,
      })),
    },
  },
}));

// ─────────────────────────────────────────────────────────────────────────────
// TESTS DE SÉCURITÉ CONTRADICTOIRES IDOR (10 SCÉNARIOS EXIGÉS)
// ─────────────────────────────────────────────────────────────────────────────

describe('Audit de Sécurité Multi-Tenant Marketplace (SEC-M06-01)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUserId = 'user_alice';
    mockActiveOrgCookie = 'org_alice';
    mockAgencyModeCookie = undefined;
  });

  // 1. Utilisateur A avec son organisation A : opération autorisée
  it('Scénario 1 : Utilisateur A avec son organisation A légitime -> Installation autorisée (200)', async () => {
    mockUserId = 'user_alice';
    mockActiveOrgCookie = 'org_alice';

    const req = new NextRequest(
      'http://localhost:3000/api/syncrolum/marketplace/apps/whatsapp-automation/install',
      {
        method: 'POST',
        body: JSON.stringify({ config: { autoReply: true } }),
      },
    );

    const res = await installApp(req, { params: Promise.resolve({ slug: 'whatsapp-automation' }) });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
  });

  // 2. Utilisateur A avec le cookie falsifié de l'organisation B : accès refusé (403)
  it('Scénario 2 : Utilisateur A avec cookie falsifié org_bob_victim -> Accès rejeté (403 IDOR Bloqué)', async () => {
    mockUserId = 'user_alice';
    mockActiveOrgCookie = 'org_bob_victim'; // TENTATIVE D'USURPATION IDOR

    const req = new NextRequest(
      'http://localhost:3000/api/syncrolum/marketplace/apps/whatsapp-automation/install',
      {
        method: 'POST',
        body: JSON.stringify({ config: { malicious: true } }),
      },
    );

    const res = await installApp(req, { params: Promise.resolve({ slug: 'whatsapp-automation' }) });
    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json.error).toBe('FORBIDDEN');
    expect(json.message).toContain('Accès non autorisé');
  });

  // 3. Utilisateur sans organisation active valide : résolution légitime ou rejet
  it('Scénario 3 : Utilisateur sans cookie actif -> Résolution automatique sur sa propre organisation légitime', async () => {
    mockUserId = 'user_alice';
    mockActiveOrgCookie = undefined; // Pas de cookie explicite

    const req = new NextRequest(
      'http://localhost:3000/api/syncrolum/marketplace/apps/whatsapp-automation/install',
      {
        method: 'POST',
        body: JSON.stringify({}),
      },
    );

    const res = await installApp(req, { params: Promise.resolve({ slug: 'whatsapp-automation' }) });
    // Alice possède org_alice, donc la résolution replie sur son organisation légitime
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.installation.organizationId).toBe('org_alice');
  });

  // 4. Utilisateur non membre de l'organisation cible : accès refusé (403)
  it('Scénario 4 : Vérification unitaire directe userHasOrgAccess -> Retourne false pour utilisateur non membre', async () => {
    const hasAccess = await userHasOrgAccess('user_alice', 'org_bob_victim');
    expect(hasAccess).toBe(false);
  });

  // 5. Utilisateur membre sans permission suffisante (MEMBER) : accès refusé (403)
  it('Scénario 5 : Utilisateur membre simple (rôle MEMBER) sans droits admin -> Rejeté (403)', async () => {
    mockUserId = 'user_alice';
    mockActiveOrgCookie = 'org_member_only'; // Alice est simple MEMBER ici

    const req = new NextRequest(
      'http://localhost:3000/api/syncrolum/marketplace/apps/whatsapp-automation/install',
      {
        method: 'POST',
        body: JSON.stringify({}),
      },
    );

    const res = await installApp(req, { params: Promise.resolve({ slug: 'whatsapp-automation' }) });
    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json.error).toBe('FORBIDDEN');
    expect(json.message).toContain('Permissions insuffisantes');
  });

  // 6. Propriétaire légitime de l'organisation : opération autorisée
  it('Scénario 6 : Propriétaire légitime de l organisation -> Installation et gestion autorisées', async () => {
    mockUserId = 'user_alice';
    mockActiveOrgCookie = 'org_alice';

    const canManage = await checkUserCanManageOrgApps('user_alice', 'org_alice');
    expect(canManage).toBe(true);
  });

  // 7. Agence accédant à un sous-compte autorisé : comportement légitime préservé
  it('Scénario 7 : Membre d agence avec sous-compte autorisé -> Opération autorisée (200)', async () => {
    mockUserId = 'user_alice';
    mockActiveOrgCookie = 'org_sub_authorized'; // Sous-compte autorisé pour Alice

    const req = new NextRequest(
      'http://localhost:3000/api/syncrolum/marketplace/apps/whatsapp-automation/install',
      {
        method: 'POST',
        body: JSON.stringify({}),
      },
    );

    const res = await installApp(req, { params: Promise.resolve({ slug: 'whatsapp-automation' }) });
    expect(res.status).toBe(200);
  });

  // 8. Agence accédant à un sous-compte non autorisé : accès refusé (403)
  it('Scénario 8 : Accès à un sous-compte non délégué -> Rejeté (403)', async () => {
    mockUserId = 'user_alice';
    mockActiveOrgCookie = 'org_sub_unauthorized'; // Sous-compte non rattaché à son agence

    const req = new NextRequest(
      'http://localhost:3000/api/syncrolum/marketplace/apps/whatsapp-automation/install',
      {
        method: 'POST',
        body: JSON.stringify({}),
      },
    );

    const res = await installApp(req, { params: Promise.resolve({ slug: 'whatsapp-automation' }) });
    expect(res.status).toBe(403);
  });

  // 9. Tentative de désinstallation d'une application appartenant à une autre organisation : accès refusé (403)
  it('Scénario 9 : Tentative de désinstallation avec cookie falsifié org_bob_victim -> Rejeté (403)', async () => {
    mockUserId = 'user_alice';
    mockActiveOrgCookie = 'org_bob_victim'; // Attaquant tente de désinstaller l'app de Bob

    const req = new NextRequest(
      'http://localhost:3000/api/syncrolum/marketplace/apps/whatsapp-automation/install',
      {
        method: 'DELETE',
      },
    );

    const res = await uninstallApp(req, {
      params: Promise.resolve({ slug: 'whatsapp-automation' }),
    });
    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json.error).toBe('FORBIDDEN');
  });

  // 10. Modification directe du payload ou paramètres : injection d'un fake organizationId ignorée
  it('Scénario 10 : Injection d un fake organizationId dans le body -> Ignoré, contexte serveur prévaut', async () => {
    mockUserId = 'user_alice';
    mockActiveOrgCookie = 'org_alice';

    const req = new NextRequest(
      'http://localhost:3000/api/syncrolum/marketplace/apps/whatsapp-automation/install',
      {
        method: 'POST',
        body: JSON.stringify({
          organizationId: 'org_bob_victim', // Tentative d'injection dans le payload
          config: { hack: 1 },
        }),
      },
    );

    const res = await installApp(req, { params: Promise.resolve({ slug: 'whatsapp-automation' }) });
    expect(res.status).toBe(200);
    const json = await res.json();
    // Le serveur a impérativement installé pour org_alice, ignorant totalement org_bob_victim
    expect(json.installation.organizationId).toBe('org_alice');
  });

  // 11. Consultation (GET) avec cookie falsifié -> Rejeté en 403
  it('Scénario 11 : Consultation catalogue /app avec cookie falsifié -> Rejeté (403)', async () => {
    mockUserId = 'user_alice';
    mockActiveOrgCookie = 'org_bob_victim';

    const req = new NextRequest(
      'http://localhost:3000/api/syncrolum/marketplace/apps?tab=INSTALLED',
    );
    const res = await listApps(req);
    expect(res.status).toBe(403);
  });
});
