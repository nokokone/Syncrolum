import type { SocialProvider } from '../types';
import { SocialPublishError } from '../types';

const GRAPH_VERSION = 'v21.0';
const GRAPH = `https://graph.facebook.com/${GRAPH_VERSION}`;

/**
 * Facebook Pages — publish to a Page feed through the Graph API.
 * Requires:
 *   - FB_APP_ID + FB_APP_SECRET (OAuth)
 *   - OAuth scopes: pages_show_list, pages_manage_posts, pages_read_engagement
 */
export const FacebookProvider: SocialProvider = {
  descriptor: {
    key: 'facebook',
    name: 'Facebook',
    tagline: 'Publication directe sur vos pages Facebook via Meta Graph API.',
    envVars: ['FB_APP_ID', 'FB_APP_SECRET'],
    publishHint: 'Caption illimitée; une image par post (lien aussi supporté).',
    brandColor: '#1877F2',
  },

  isConfigured() {
    return !!process.env.FB_APP_ID && !!process.env.FB_APP_SECRET;
  },

  startOAuth({ state, redirectUri }) {
    const scopes = ['pages_show_list', 'pages_manage_posts', 'pages_read_engagement'];
    const url = new URL(`https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth`);
    url.searchParams.set('client_id', process.env.FB_APP_ID ?? '');
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state);
    url.searchParams.set('scope', scopes.join(','));
    url.searchParams.set('response_type', 'code');
    return { authorizeUrl: url.toString() };
  },

  async exchangeOAuth({ code, redirectUri }) {
    // 1. Exchange code for short-lived user token.
    const tokenUrl = new URL(`${GRAPH}/oauth/access_token`);
    tokenUrl.searchParams.set('client_id', process.env.FB_APP_ID ?? '');
    tokenUrl.searchParams.set('client_secret', process.env.FB_APP_SECRET ?? '');
    tokenUrl.searchParams.set('redirect_uri', redirectUri);
    tokenUrl.searchParams.set('code', code);
    const tokRes = await fetch(tokenUrl);
    const tok = (await tokRes.json().catch(() => null)) as {
      access_token?: string;
      expires_in?: number;
    } | null;
    if (!tokRes.ok || !tok?.access_token) {
      throw new SocialPublishError(
        `Facebook OAuth exchange failed: HTTP ${tokRes.status}`,
        'facebook',
        false,
        tok,
      );
    }
    const shortToken = tok.access_token;

    // 2. Upgrade to long-lived user token (60-day).
    const longUrl = new URL(`${GRAPH}/oauth/access_token`);
    longUrl.searchParams.set('grant_type', 'fb_exchange_token');
    longUrl.searchParams.set('client_id', process.env.FB_APP_ID ?? '');
    longUrl.searchParams.set('client_secret', process.env.FB_APP_SECRET ?? '');
    longUrl.searchParams.set('fb_exchange_token', shortToken);
    const longRes = await fetch(longUrl);
    const long = (await longRes.json().catch(() => null)) as {
      access_token?: string;
      expires_in?: number;
    } | null;
    const userToken = long?.access_token ?? shortToken;
    const expiresAt = long?.expires_in ? new Date(Date.now() + long.expires_in * 1000) : undefined;

    // 3. List the user's pages — one SocialConnection per Page.
    const pagesRes = await fetch(
      `${GRAPH}/me/accounts?access_token=${encodeURIComponent(userToken)}&fields=id,name,access_token,category`,
    );
    const pages = (await pagesRes.json().catch(() => null)) as {
      data?: Array<{ id: string; name: string; access_token: string }>;
    } | null;

    if (!pagesRes.ok || !pages?.data || pages.data.length === 0) {
      throw new SocialPublishError(
        'Facebook: aucune page gérée trouvée pour ce compte.',
        'facebook',
        false,
        pages,
      );
    }

    return {
      accounts: pages.data.map((p) => ({
        accountId: p.id,
        accountName: p.name,
        pageId: p.id,
        tokens: {
          accessToken: userToken,
          pageAccessToken: p.access_token,
        },
        ...(expiresAt && { expiresAt }),
      })),
    };
  },

  async publish({ caption, mediaUrls, linkUrl, tokens, accountId }) {
    const pageToken = tokens.pageAccessToken ?? tokens.accessToken;
    if (!pageToken) {
      throw new SocialPublishError('Missing page access token.', 'facebook', false);
    }

    // Pick endpoint based on content: text post vs photo post vs link post.
    // Multi-image = a batch of unpublished photos + a feed post referencing them.
    // Keep MVP-grade: 1 photo if provided, else text/link only.
    const [firstMedia] = mediaUrls;

    if (firstMedia) {
      const res = await fetch(`${GRAPH}/${accountId}/photos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: firstMedia,
          caption,
          access_token: pageToken,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        id?: string;
        post_id?: string;
        error?: { message?: string };
      } | null;
      if (!res.ok || !data?.id) {
        throw new SocialPublishError(
          data?.error?.message ?? `Facebook photo HTTP ${res.status}`,
          'facebook',
          res.status >= 500,
          data,
        );
      }
      return { providerPostId: data.post_id ?? data.id, rawResponse: data };
    }

    // Text / link post.
    const body: Record<string, string> = { message: caption, access_token: pageToken };
    if (linkUrl) body.link = linkUrl;
    const res = await fetch(`${GRAPH}/${accountId}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => null)) as {
      id?: string;
      error?: { message?: string };
    } | null;
    if (!res.ok || !data?.id) {
      throw new SocialPublishError(
        data?.error?.message ?? `Facebook feed HTTP ${res.status}`,
        'facebook',
        res.status >= 500,
        data,
      );
    }
    return { providerPostId: data.id, rawResponse: data };
  },
};
