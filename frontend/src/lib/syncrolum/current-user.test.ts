import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mockNextCookies, __cookieStore } from '@/test-utils/mock-cookies';
import { getCurrentUser, getCurrentUserOrRedirect, getCurrentOrg } from './current-user';
import { createAccessToken, verifySessionSSR } from '@/lib/server/auth';
import { prisma } from '@/lib/server/prisma';

// Mock next/navigation redirect
const mockRedirect = vi.fn();
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    mockRedirect(url);
    throw new Error(`NEXT_REDIRECT:${url}`);
  },
}));

mockNextCookies();

describe('P0 (T-01) : Verrouillage de l\'Authentification SSR', () => {
  beforeEach(() => {
    __cookieStore.clear();
    vi.clearAllMocks();
  });

  it('returns null when no session cookie is present', async () => {
    const user = await getCurrentUser();
    expect(user).toBeNull();
  });

  it('rejects forged JWT tokens with invalid/tampered signatures (P0 Security Guard)', async () => {
    // Un attaquant génère un token avec le payload d'une victime mais sans la clé secrète
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const fakePayload = Buffer.from(
      JSON.stringify({ sub: 'victim-admin-id', email: 'admin@syncrolum.com' }),
    ).toString('base64url');
    const forgedToken = `${header}.${fakePayload}.fake_signature_1234567890`;

    // Injection dans le cookie de session
    const mockCookieJar = await (await import('next/headers')).cookies();
    mockCookieJar.set('syncrolum_session', forgedToken);

    // Tentative de vérification SSR
    const session = await verifySessionSSR();
    expect(session).toBeNull();

    // getCurrentUser doit impérativement rejeter le token falsifié
    const user = await getCurrentUser();
    expect(user).toBeNull();
  });

  it('accepts authentic JWT signed with server secret and returns active user', async () => {
    const validToken = await createAccessToken({
      sub: 'user_valid_123',
      email: 'yeo@syncrolum.com',
    });

    const mockCookieJar = await (await import('next/headers')).cookies();
    mockCookieJar.set('syncrolum_session', validToken);

    // Mock Prisma findFirst
    vi.spyOn(prisma.user, 'findFirst').mockResolvedValueOnce({
      id: 'user_valid_123',
      email: 'yeo@syncrolum.com',
      name: 'Yeo Mamadou',
      avatarUrl: null,
      role: 'ADMIN',
    } as any);

    const user = await getCurrentUser();
    expect(user).not.toBeNull();
    expect(user?.id).toBe('user_valid_123');
    expect(user?.email).toBe('yeo@syncrolum.com');
  });

  it('resolves primary organization correctly via getCurrentOrg', async () => {
    vi.spyOn(prisma.organization, 'findFirst').mockResolvedValueOnce({
      id: 'org_yeo_primary',
      name: 'Yeo Network SARL',
      ownerId: 'user_valid_123',
    } as any);

    const org = await getCurrentOrg('user_valid_123');
    expect(org).not.toBeNull();
    expect(org?.id).toBe('org_yeo_primary');
    expect(org?.name).toBe('Yeo Network SARL');
  });

  it('getCurrentUserOrRedirect: redirects to /login when unauthenticated or forged token', async () => {
    mockRedirect.mockClear();
    await expect(getCurrentUserOrRedirect()).rejects.toThrow('NEXT_REDIRECT:/login');
    expect(mockRedirect).toHaveBeenCalledWith('/login');
  });

  it('getCurrentUserOrRedirect: returns active user when valid', async () => {
    mockRedirect.mockClear();
    const validToken = await createAccessToken({
      sub: 'user_valid_456',
      email: 'awa@syncrolum.com',
    });

    const mockCookieJar = await (await import('next/headers')).cookies();
    mockCookieJar.set('syncrolum_session', validToken);

    vi.spyOn(prisma.user, 'findUnique').mockResolvedValueOnce({
      id: 'user_valid_456',
      email: 'awa@syncrolum.com',
      name: 'Awa Leader',
      avatarUrl: null,
      role: 'ADMIN',
    } as any);

    vi.spyOn(prisma.organization, 'findFirst').mockResolvedValueOnce({
      id: 'org_awa_123',
      name: 'Awa Network',
      ownerId: 'user_valid_456',
    } as any);

    const user = await getCurrentUserOrRedirect();
    expect(user).not.toBeNull();
    expect(user.id).toBe('user_valid_456');
    expect(user.currentOrganizationId).toBe('org_awa_123');
    expect(mockRedirect).not.toHaveBeenCalled();
  });
});
