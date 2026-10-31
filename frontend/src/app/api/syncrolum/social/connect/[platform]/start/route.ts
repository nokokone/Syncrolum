// Begin an OAuth flow to connect a social platform to the current org.
// Issues an opaque state cookie bound to (orgId, platform) and redirects
// to the provider's consent screen.
export const runtime = 'nodejs';

import { randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';
import { getSocialProvider } from '@/lib/syncrolum/social/registry';

const COOKIE_PREFIX = process.env.COOKIE_PREFIX || 'syncrolum';
const STATE_COOKIE = `${COOKIE_PREFIX}-social-oauth`;

function buildRedirectUri(platform: string, req: NextRequest): string {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin;
  return `${base.replace(/\/+$/, '')}/api/syncrolum/social/connect/${platform}/callback`;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ platform: string }> }) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { platform } = await params;
    const provider = getSocialProvider(platform);
    if (!provider) return jsonError('UNKNOWN_PLATFORM', 400);
    if (!provider.isConfigured()) return jsonError('PLATFORM_NOT_CONFIGURED', 503);

    const state = randomBytes(24).toString('base64url');
    const redirectUri = buildRedirectUri(platform, req);
    const { authorizeUrl } = provider.startOAuth({ state, redirectUri });

    // Bind state → (orgId, platform) in a signed cookie, 10 min TTL.
    const cookieStore = await cookies();
    cookieStore.set(STATE_COOKIE, `${state}.${auth.organizationId}.${platform}`, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 10 * 60,
      path: '/api/syncrolum/social/connect',
    });
    return NextResponse.redirect(authorizeUrl);
  });
}
