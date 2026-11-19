import { describe, it, expect, beforeEach, vi } from 'vitest';

const mockGetCurrentUserOrRedirect = vi.fn();
const mockEmailJobFindMany = vi.fn();
const mockRedirect = vi.fn();

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    mockRedirect(url);
    throw new Error(`NEXT_REDIRECT:${url}`);
  },
}));

vi.mock('@/lib/syncrolum/current-user', () => ({
  getCurrentUserOrRedirect: (...args: unknown[]) => mockGetCurrentUserOrRedirect(...args),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    emailJob: {
      findMany: (...args: unknown[]) => mockEmailJobFindMany(...args),
    },
  },
}));

vi.mock('./InboxClient', () => ({
  InboxClient: (props: unknown) => ({ type: 'InboxClient', props }),
}));

describe('InboxPage SSR (P0 T-02 Verrou Multi-Tenant)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects to onboarding if currentOrganizationId is missing', async () => {
    mockGetCurrentUserOrRedirect.mockResolvedValueOnce({
      id: 'user_1',
      email: 'user@test.ci',
      currentOrganizationId: null,
    });

    const { default: InboxPage } = await import('./page');
    await expect(InboxPage({ params: Promise.resolve({ locale: 'fr' }) })).rejects.toThrow(
      'NEXT_REDIRECT:/fr/app/onboarding',
    );
    expect(mockRedirect).toHaveBeenCalledWith('/fr/app/onboarding');
  });

  it('queries EmailJob strictly with where: { organizationId } (Le verrou Multi-Tenant P0 T-02)', async () => {
    mockGetCurrentUserOrRedirect.mockResolvedValueOnce({
      id: 'user_yeo',
      email: 'yeo@syncrolum.com',
      currentOrganizationId: 'org_elite_abidjan',
    });

    mockEmailJobFindMany.mockResolvedValueOnce([
      {
        id: 'email_1',
        to: 'prospect@orange.ci',
        subject: 'Présentation Syncrolum',
        status: 'SENT',
        createdAt: new Date('2026-11-18T06:00:00Z'),
      },
    ]);

    const { default: InboxPage } = await import('./page');
    const pageComponent = await InboxPage({ params: Promise.resolve({ locale: 'fr' }) });

    expect(mockEmailJobFindMany).toHaveBeenCalledWith({
      where: {
        organizationId: 'org_elite_abidjan', // Verrou strict : impossible de faire fuiter un autre client
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        to: true,
        subject: true,
        status: true,
        createdAt: true,
      },
    });

    expect(pageComponent).toBeDefined();
  });
});
