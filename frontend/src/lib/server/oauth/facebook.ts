/**
 * Facebook OAuth 2.0 client, backed by `arctic`.
 *
 * Modeled on `./google.ts` with the same env-gated boot pattern :
 * `tryCreateFacebookProvider()` returns `undefined` when
 * FACEBOOK_CLIENT_ID / FACEBOOK_CLIENT_SECRET / FACEBOOK_REDIRECT_URI
 * is absent, so the /api/auth/oauth/facebook/* routes 404 silently.
 *
 * Key differences from Google :
 *   - Facebook does NOT issue a signed OIDC id_token by default. After
 *     `validateAuthorizationCode`, we fetch the user profile from Graph
 *     API at `/me?fields=id,email,name,picture` using the access token.
 *   - Facebook requires users to verify their email during account
 *     creation to receive the `email` field in the profile response.
 *     If `email` is absent we refuse the sign-in — same safety stance
 *     as Google's `email_verified !== true` check.
 *   - Requested scopes stay on the auto-approved pair `email,
 *     public_profile`. Anything else (e.g. `user_birthday`) would need
 *     a Facebook App Review.
 */
import { Facebook } from 'arctic';
import { createLogger } from '../logger';

const logger = createLogger();

export interface FacebookProviderHandle {
  client: Facebook;
  scopes: readonly string[];
  redirectUri: string;
}

export function tryCreateFacebookProvider(): FacebookProviderHandle | undefined {
  const clientId = process.env.FACEBOOK_CLIENT_ID;
  const clientSecret = process.env.FACEBOOK_CLIENT_SECRET;
  const redirectUri = process.env.FACEBOOK_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    logger.warn('oauth: Facebook env missing — /api/auth/oauth/facebook/* routes are inert', {
      haveClientId: !!clientId,
      haveClientSecret: !!clientSecret,
      haveRedirectUri: !!redirectUri,
    });
    return undefined;
  }

  return {
    client: new Facebook(clientId, clientSecret, redirectUri),
    scopes: ['email', 'public_profile'],
    redirectUri,
  };
}

export interface FacebookProfile {
  /** Facebook's stable user id (app-scoped). */
  id: string;
  email: string;
  name?: string;
  picture?: {
    data?: {
      url?: string;
    };
  };
}

/**
 * Fetch the authenticated user's profile from Graph API v19.0.
 *
 * Throws when :
 *   - the HTTP call fails,
 *   - the response is not JSON,
 *   - Graph returns an error envelope,
 *   - the response is missing `id`.
 *
 * Email is intentionally NOT required here — the callback route decides
 * whether to refuse when `profile.email` is undefined, mirroring the
 * `email_verified !== true` branch in the Google callback.
 */
export async function fetchFacebookProfile(accessToken: string): Promise<FacebookProfile> {
  const url = new URL('https://graph.facebook.com/v19.0/me');
  url.searchParams.set('fields', 'id,email,name,picture');
  url.searchParams.set('access_token', accessToken);

  const res = await fetch(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => '');
    throw new Error(
      `Graph /me returned HTTP ${res.status}${bodyText ? ' — ' + bodyText.slice(0, 200) : ''}`,
    );
  }

  const parsed = (await res.json()) as unknown;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Graph /me returned a non-object response');
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.error) {
    throw new Error(`Graph /me error envelope: ${JSON.stringify(obj.error)}`);
  }
  if (typeof obj.id !== 'string' || !obj.id) {
    throw new Error('Graph /me response missing id');
  }

  const profile: FacebookProfile = {
    id: obj.id,
    email: typeof obj.email === 'string' ? obj.email : '',
  };
  if (typeof obj.name === 'string') profile.name = obj.name;
  if (obj.picture && typeof obj.picture === 'object') {
    profile.picture = obj.picture as { data?: { url?: string } };
  }
  return profile;
}
