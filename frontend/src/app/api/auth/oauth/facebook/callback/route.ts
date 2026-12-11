// OAUTH-F-02 + OAUTH-F-03 — GET /api/auth/oauth/facebook/callback
//
// Sequence (mirrors google/callback but with Graph API instead of an
// OIDC id_token and no PKCE):
//   1. Provider env check         → OAUTH_PROVIDER_DISABLED
//   2. Read state + next cookies (cleared on every exit branch)
//   3. State match strict equality → OAUTH_STATE_MISMATCH
//   4. validateAuthorizationCode(code)
//      - OAuth2RequestError       → OAUTH_CODE_EXCHANGE_FAILED
//      - other thrown errors      → OAUTH_GENERIC + log.error
//   5. fetchFacebookProfile(tokens.accessToken())
//   6. profile.email absent → FACEBOOK_EMAIL_MISSING
//      (Facebook does not expose an `email_verified` claim, but users
//      must confirm their email during account creation to receive it
//      in /me — so a present email is treated as verified.)
//   7. Find-or-create by (provider,providerAccountId), fallback email
//   8. setAuthCookies + setCsrfCookie
//   9. Welcome notification on isNewUser
//   10. Consume next cookie; 302 redirect
export const runtime = 'nodejs';

import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { OAuth2RequestError } from 'arctic';
import { cookies } from 'next/headers';
import { tryCreateFacebookProvider, fetchFacebookProfile } from '@/lib/server/oauth/facebook';
import { redirectToAuthError, isSameOriginNext } from '@/lib/server/oauth/error-redirect';
import {
  setAuthCookies,
  setCsrfCookie,
  createAccessToken,
  createRefreshToken,
} from '@/lib/server/auth';
import { prisma } from '@/lib/server/prisma';
import { createNotification } from '@/lib/server/notifications';
import { welcomeNotification } from '@/lib/server/notifications/templates';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';

const COOKIE_PREFIX = process.env.COOKIE_PREFIX || 'app';
const OAUTH_STATE_COOKIE = `${COOKIE_PREFIX}-oauth-fb-state`;
const OAUTH_NEXT_COOKIE = `${COOKIE_PREFIX}-oauth-fb-next`;

function isProd(): boolean {
  return process.env.NODE_ENV === 'production';
}

async function clearEphemeralCookies(): Promise<void> {
  const store = await cookies();
  const expireOpts = {
    httpOnly: true,
    secure: isProd(),
    sameSite: 'lax' as const,
    path: '/api/auth/oauth',
    maxAge: 0,
  };
  store.set(OAUTH_STATE_COOKIE, '', expireOpts);
  store.set(OAUTH_NEXT_COOKIE, '', expireOpts);
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const appUrl = process.env.APP_URL ?? '';
    const redirectOpts = appUrl ? { appUrl } : {};

    const provider = tryCreateFacebookProvider();
    if (!provider) {
      await clearEphemeralCookies();
      return redirectToAuthError('OAUTH_PROVIDER_DISABLED', redirectOpts);
    }

    const url = req.nextUrl;
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const store = await cookies();
    const stateCookie = store.get(OAUTH_STATE_COOKIE)?.value;
    const nextCookie = store.get(OAUTH_NEXT_COOKIE)?.value;

    if (!code || !state || !stateCookie || state !== stateCookie) {
      await clearEphemeralCookies();
      return redirectToAuthError('OAUTH_STATE_MISMATCH', redirectOpts);
    }

    let tokens: { accessToken: () => string };
    try {
      tokens = (await provider.client.validateAuthorizationCode(code)) as {
        accessToken: () => string;
      };
    } catch (err) {
      await clearEphemeralCookies();
      if (err instanceof OAuth2RequestError) {
        log.warn('oauth.fb.callback: code exchange failed', {
          code: err.code,
          description: err.description,
        });
        return redirectToAuthError('OAUTH_CODE_EXCHANGE_FAILED', redirectOpts);
      }
      log.error('oauth.fb.callback: unexpected error', { err: String(err) });
      return redirectToAuthError('OAUTH_GENERIC', redirectOpts);
    }

    let profile: Awaited<ReturnType<typeof fetchFacebookProfile>>;
    try {
      profile = await fetchFacebookProfile(tokens.accessToken());
    } catch (err) {
      await clearEphemeralCookies();
      log.error('oauth.fb.callback: graph fetch failed', { err: String(err) });
      return redirectToAuthError('OAUTH_GENERIC', redirectOpts);
    }

    if (!profile.email) {
      await clearEphemeralCookies();
      log.warn('oauth.fb.callback: email missing from Graph /me response', { fbId: profile.id });
      return redirectToAuthError('FACEBOOK_EMAIL_MISSING', redirectOpts);
    }

    // ───── Find-or-create ─────────────────────────────────────────────────
    let userId: string;
    let isNewUser = false;
    const existingByProvider = await prisma.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: { provider: 'facebook', providerAccountId: profile.id },
      },
      select: { userId: true },
    });
    if (existingByProvider) {
      userId = existingByProvider.userId;
    } else {
      const normalizedEmail = profile.email.toLowerCase();
      const existingByEmail = await prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });
      if (existingByEmail) {
        await prisma.oAuthAccount.create({
          data: {
            userId: existingByEmail.id,
            provider: 'facebook',
            providerAccountId: profile.id,
          },
        });
        userId = existingByEmail.id;
      } else {
        const picture = profile.picture?.data?.url ?? null;
        const created = await prisma.$transaction(async (tx) => {
          const newUser = await tx.user.create({
            data: {
              email: normalizedEmail,
              emailVerifiedAt: new Date(),
              name: profile.name ?? null,
              avatarUrl: picture,
              passwordHash: null,
            },
            select: { id: true },
          });
          await tx.oAuthAccount.create({
            data: {
              userId: newUser.id,
              provider: 'facebook',
              providerAccountId: profile.id,
            },
          });
          return newUser;
        });
        userId = created.id;
        isNewUser = true;
      }
    }

    const u = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, tokenVersion: true },
    });
    if (!u) {
      await clearEphemeralCookies();
      log.error('oauth.fb.callback: user disappeared after create', { userId });
      return redirectToAuthError('OAUTH_GENERIC', redirectOpts);
    }
    const access = await createAccessToken({
      sub: u.id,
      email: u.email,
      tokenVersion: u.tokenVersion,
    });
    const refresh = await createRefreshToken(u.id, u.tokenVersion);
    await setAuthCookies(access, refresh);
    await setCsrfCookie();

    if (isNewUser) {
      await createNotification(prisma, welcomeNotification(u.id, u.email));
    }

    let target: string;
    if (nextCookie && appUrl) {
      let pathOnly: string | null = null;
      try {
        if (nextCookie.startsWith('/')) {
          pathOnly = nextCookie;
        } else {
          const parsed = new URL(nextCookie);
          pathOnly = `${parsed.pathname}${parsed.search}`;
        }
      } catch {
        pathOnly = null;
      }
      const validated = pathOnly ? isSameOriginNext(pathOnly, appUrl) : null;
      target = validated ?? appUrl;
    } else {
      target = appUrl || '/';
    }

    await clearEphemeralCookies();
    log.info('oauth.fb.callback: success', { userId: u.id, isNewUser });
    return NextResponse.redirect(target, 302);
  });
}
