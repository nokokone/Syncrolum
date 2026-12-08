// Volet 3 — E2E auth. Couvre le parcours signup → verify-email → me →
// logout, et les gardes de sécurité (signup enumeration-resistant,
// CSRF double-submit sur mutations).
//
// Deux modes :
//   - Sans DATABASE_URL : seules les assertions sans accès base tournent
//     (signup, 401, CSRF). Utile en CI contre une preview Vercel.
//   - Avec DATABASE_URL : le parcours complet tourne (peek code
//     verify-email via Prisma, puis logout). Mode `pnpm smoke:auth`.
import { expect, test } from '@playwright/test';
import { parseSetCookies, csrfName, accessName, cookieHeader } from './_utils/cookies';

const hasDb = Boolean(process.env.DATABASE_URL);

async function peekVerificationCode(email: string): Promise<string> {
  // Import dynamique : pas de dépendance Prisma si DATABASE_URL absent.
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new Error(`User not found for ${email}`);
    const row = await prisma.verificationCode.findFirst({
      where: { userId: user.id, type: 'EMAIL_VERIFY', usedAt: null },
      orderBy: { createdAt: 'desc' },
      select: { code: true },
    });
    if (!row) throw new Error(`No verification code for ${email}`);
    return row.code;
  } finally {
    await prisma.$disconnect();
  }
}

async function cleanupUser(email: string): Promise<void> {
  if (!hasDb) return;
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  try {
    await prisma.user.deleteMany({ where: { email } });
  } catch {
    // Best effort
  } finally {
    await prisma.$disconnect();
  }
}

test.describe('Auth — public surface', () => {
  test('POST /api/auth/signup renvoie 201 sans cookie (enumeration-resistant)', async ({
    request,
  }) => {
    const email = `e2e-${Date.now()}@example.test`;
    const res = await request.post('/api/auth/signup', {
      data: { email, password: 'E2eSuperPass!2026' },
    });
    expect(res.status()).toBe(201);
    // Le signup NE renvoie PAS les cookies de session (fix anti-enum).
    const setCookie = res.headersArray().filter((h) => h.name.toLowerCase() === 'set-cookie');
    expect(setCookie.filter((h) => h.value.startsWith(accessName() + '='))).toHaveLength(0);
    await cleanupUser(email);
  });

  test('POST /api/auth/signup avec email déjà pris renvoie quand même 201 (enumeration-resistant)', async ({
    request,
  }) => {
    test.skip(!hasDb, 'DATABASE_URL absent → cleanup impossible.');
    const email = `e2e-dup-${Date.now()}@example.test`;
    const payload = { email, password: 'E2eSuperPass!2026' };
    const first = await request.post('/api/auth/signup', { data: payload });
    expect(first.status()).toBe(201);
    const second = await request.post('/api/auth/signup', { data: payload });
    expect(second.status()).toBe(201);
    await cleanupUser(email);
  });
});

test.describe('Auth — CSRF double-submit (fix E-04)', () => {
  test('POST /api/auth/logout sans header CSRF → 403', async ({ request }) => {
    const res = await request.post('/api/auth/logout');
    expect(res.status()).toBe(403);
  });
});

test.describe('Auth — parcours complet (DB requise)', () => {
  test.skip(
    !hasDb,
    'DATABASE_URL absent : le parcours complet nécessite de lire le code de vérification en base.',
  );

  test('signup → peek code → verify-email → me → logout', async ({ request }) => {
    const email = `e2e-full-${Date.now()}@example.test`;
    const password = 'E2eSuperPass!2026';

    try {
      // 1. Signup
      const signup = await request.post('/api/auth/signup', { data: { email, password } });
      expect(signup.status()).toBe(201);

      // 2. Peek le code en base
      const code = await peekVerificationCode(email);
      expect(code).toHaveLength(8);

      // 3. Verify-email → émet les cookies d'auth
      const verify = await request.post('/api/auth/verify-email', { data: { email, code } });
      expect(verify.status()).toBe(200);
      const cookies = parseSetCookies(verify);
      const csrf = cookies[csrfName()];
      expect(csrf, 'verify-email doit poser le cookie CSRF').toBeTruthy();
      expect(cookies[accessName()], 'verify-email doit poser le cookie access').toBeTruthy();
      const cookieStr = cookieHeader(cookies);

      // 4. GET /me renvoie l'utilisateur
      const me = await request.get('/api/auth/me', { headers: { cookie: cookieStr } });
      expect(me.status()).toBe(200);
      const meBody = await me.json();
      expect(meBody.user?.email).toBe(email);

      // 5. Logout avec CSRF → 200
      const logout = await request.post('/api/auth/logout', {
        headers: { cookie: cookieStr, 'x-csrf-token': csrf! },
      });
      expect(logout.status()).toBe(200);
    } finally {
      await cleanupUser(email);
    }
  });
});
