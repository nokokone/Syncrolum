import type { SocialProvider } from '../types';
import { SocialPublishError } from '../types';

/**
 * LinkedIn — publish via the ugcPosts endpoint on behalf of a person or an
 * organization. We ship person-level posting here (w_member_social scope);
 * organization posting (w_organization_social) can be added by extending
 * the exchange step to list the user's admined companies.
 *
 * Required env:
 *   - LINKEDIN_CLIENT_ID
 *   - LINKEDIN_CLIENT_SECRET
 */
export const LinkedInProvider: SocialProvider = {
  descriptor: {
    key: 'linkedin',
    name: 'LinkedIn',
    tagline: "Publication sur votre profil LinkedIn via l'API v2.",
    envVars: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'],
    publishHint: 'Posts texte + image(s). Caption ≤ 3000 car.',
    brandColor: '#0A66C2',
  },

  isConfigured() {
    return !!process.env.LINKEDIN_CLIENT_ID && !!process.env.LINKEDIN_CLIENT_SECRET;
  },

  startOAuth({ state, redirectUri }) {
    const scopes = ['openid', 'profile', 'w_member_social'];
    const url = new URL('https://www.linkedin.com/oauth/v2/authorization');
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', process.env.LINKEDIN_CLIENT_ID ?? '');
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state);
    url.searchParams.set('scope', scopes.join(' '));
    return { authorizeUrl: url.toString() };
  },

  async exchangeOAuth({ code, redirectUri }) {
    const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: process.env.LINKEDIN_CLIENT_ID ?? '',
        client_secret: process.env.LINKEDIN_CLIENT_SECRET ?? '',
      }).toString(),
    });
    const tok = (await tokenRes.json().catch(() => null)) as {
      access_token?: string;
      expires_in?: number;
      scope?: string;
    } | null;
    if (!tokenRes.ok || !tok?.access_token) {
      throw new SocialPublishError(
        `LinkedIn OAuth exchange failed: HTTP ${tokenRes.status}`,
        'linkedin',
        false,
        tok,
      );
    }

    // Decode user id via /userinfo (OIDC).
    const uiRes = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${tok.access_token}` },
    });
    const ui = (await uiRes.json().catch(() => null)) as {
      sub?: string;
      name?: string;
      email?: string;
    } | null;
    if (!uiRes.ok || !ui?.sub) {
      throw new SocialPublishError(
        'LinkedIn userinfo failed.',
        'linkedin',
        uiRes.status >= 500,
        ui,
      );
    }

    const expiresAt = tok.expires_in ? new Date(Date.now() + tok.expires_in * 1000) : undefined;
    return {
      accounts: [
        {
          accountId: ui.sub,
          accountName: ui.name ?? ui.email ?? ui.sub,
          tokens: { accessToken: tok.access_token },
          ...(expiresAt && { expiresAt }),
          scopes: tok.scope?.split(' ') ?? [],
        },
      ],
    };
  },

  async publish({ caption, mediaUrls, tokens, accountId }) {
    const authorUrn = `urn:li:person:${accountId}`;
    // Keep it a text post for v1. Image upload on LinkedIn is a 3-step
    // register→upload→reference dance that merits its own hardening pass;
    // when mediaUrls is present we still include the link in the text so
    // nothing is silently dropped.
    const text = mediaUrls.length > 0 ? `${caption}\n\n${mediaUrls.join('\n')}` : caption;

    const body = {
      author: authorUrn,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: { text },
          shareMediaCategory: 'NONE',
        },
      },
      visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' },
    };

    const res = await fetch('https://api.linkedin.com/v2/ugcPosts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokens.accessToken}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => null)) as {
      id?: string;
      message?: string;
    } | null;
    const postUrn = res.headers.get('x-restli-id') ?? data?.id;
    if (!res.ok || !postUrn) {
      throw new SocialPublishError(
        data?.message ?? `LinkedIn ugcPosts HTTP ${res.status}`,
        'linkedin',
        res.status >= 500,
        data,
      );
    }
    return { providerPostId: postUrn, rawResponse: data };
  },
};
