// OAuth callback — validate state, exchange code, upsert SocialConnection
// row(s), then redirect back to the admin UI with a success/error flag.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { getSocialProvider } from '@/lib/syncrolum/social/registry';
import { encryptTokens, encryptionConfigured } from '@/lib/syncrolum/social/crypto';

const COOKIE_PREFIX = process.env.COOKIE_PREFIX || 'syncrolum';
const STATE_COOKIE = `${COOKIE_PREFIX}-social-oauth`;

function buildRedirectUri(platform: string, req: NextRequest): string {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin;
  return `${base.replace(/\/+$/, '')}/api/syncrolum/social/connect/${platform}/callback`;
}

function toUi(req: NextRequest, qs: string): NextResponse {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin;
  return NextResponse.redirect(`${base.replace(/\/+$/, '')}/app/social-planner${qs}`);
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ platform: string }> }) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const { platform } = await params;
    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const providerError = url.searchParams.get('error');
    if (providerError)
      return toUi(req, `?connect=error&reason=${encodeURIComponent(providerError)}`);
    if (!code || !state) return toUi(req, `?connect=error&reason=missing_code`);

    const cookieStore = await cookies();
    const stored = cookieStore.get(STATE_COOKIE)?.value;
    cookieStore.delete(STATE_COOKIE);
    if (!stored) return toUi(req, `?connect=error&reason=state_missing`);
    const [storedState, orgId, storedPlatform] = stored.split('.');
    if (storedState !== state || storedPlatform !== platform || !orgId) {
      return toUi(req, `?connect=error&reason=state_mismatch`);
    }

    const provider = getSocialProvider(platform);
    if (!provider || !provider.isConfigured()) {
      return toUi(req, `?connect=error&reason=platform_not_configured`);
    }
    if (!encryptionConfigured()) {
      return toUi(req, `?connect=error&reason=encryption_not_configured`);
    }

    try {
      const { accounts } = await provider.exchangeOAuth({
        code,
        redirectUri: buildRedirectUri(platform, req),
      });
      // Upsert each account; the unique(orgId, platform, accountId) index
      // means a re-connect overwrites the token blob.
      for (const acc of accounts) {
        const dataForCreate = {
          organizationId: orgId,
          platform,
          accountId: acc.accountId,
          accountName: acc.accountName,
          pageId: acc.pageId ?? null,
          tokensEnc: encryptTokens(acc.tokens),
          expiresAt: acc.expiresAt ?? null,
          scopes: acc.scopes ?? [],
          isActive: true,
        };
        const dataForUpdate = {
          accountName: acc.accountName,
          pageId: acc.pageId ?? null,
          tokensEnc: encryptTokens(acc.tokens),
          expiresAt: acc.expiresAt ?? null,
          scopes: acc.scopes ?? [],
          isActive: true,
          lastErrorMessage: null,
        };
        await prisma.socialConnection.upsert({
          where: {
            organizationId_platform_accountId: {
              organizationId: orgId,
              platform,
              accountId: acc.accountId,
            },
          },
          create: dataForCreate,
          update: dataForUpdate,
        });
      }
      log.info('social.oauth.success', { platform, orgId, accounts: accounts.length });
      return toUi(
        req,
        `?connect=success&platform=${encodeURIComponent(platform)}&count=${accounts.length}`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      log.warn('social.oauth.failed', { platform, orgId, error: msg });
      return toUi(req, `?connect=error&reason=${encodeURIComponent(msg).slice(0, 200)}`);
    }
  });
}
