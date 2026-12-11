// OAUTH-F-01 — GET /api/auth/oauth/facebook/start
//
// Mirrors /api/auth/oauth/google/start but WITHOUT PKCE (Facebook OAuth
// 2.0 does not support PKCE — passing a code_verifier makes the token
// exchange fail). We still issue a random state cookie for CSRF and an
// optional `?next=` cookie (same-origin only).
//
// Inert (404) when FACEBOOK_CLIENT_ID / SECRET / REDIRECT_URI is missing
// — same env-gating pattern as Google.
export const runtime = 'nodejs';

import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { generateState } from 'arctic';
import { cookies } from 'next/headers';
import { tryCreateFacebookProvider } from '@/lib/server/oauth/facebook';
import { isSameOriginNext } from '@/lib/server/oauth/error-redirect';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';

const COOKIE_PREFIX = process.env.COOKIE_PREFIX || 'app';
const OAUTH_STATE_COOKIE = `${COOKIE_PREFIX}-oauth-fb-state`;
const OAUTH_NEXT_COOKIE = `${COOKIE_PREFIX}-oauth-fb-next`;
const OAUTH_COOKIE_MAX_AGE = 5 * 60;

function isProd(): boolean {
  return process.env.NODE_ENV === 'production';
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const provider = tryCreateFacebookProvider();
    if (!provider) {
      return NextResponse.json(
        { error: 'Not found' },
        { status: 404, headers: { 'x-request-id': ctx.requestId } },
      );
    }

    const state = generateState();
    const url = provider.client.createAuthorizationURL(state, [...provider.scopes]);

    const store = await cookies();
    const cookieOpts = {
      httpOnly: true,
      secure: isProd(),
      sameSite: 'lax' as const,
      path: '/api/auth/oauth',
      maxAge: OAUTH_COOKIE_MAX_AGE,
    };
    store.set(OAUTH_STATE_COOKIE, state, cookieOpts);

    const nextParam = req.nextUrl.searchParams.get('next');
    const appUrl = process.env.APP_URL ?? '';
    if (nextParam && appUrl) {
      const validated = isSameOriginNext(nextParam, appUrl);
      if (validated) {
        store.set(OAUTH_NEXT_COOKIE, validated, cookieOpts);
      } else {
        log.warn('oauth.fb.start: rejected cross-origin ?next=', { next: nextParam });
      }
    }

    return NextResponse.redirect(url.toString(), 302);
  });
}
