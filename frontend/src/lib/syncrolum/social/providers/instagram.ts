import type { SocialProvider } from '../types';
import { SocialPublishError } from '../types';

const GRAPH_VERSION = 'v21.0';
const GRAPH = `https://graph.facebook.com/${GRAPH_VERSION}`;

/**
 * Instagram publishing works through the SAME Meta Graph API as Facebook,
 * but requires an "IG Business account" linked to a Facebook Page. The
 * flow goes: list the user's Pages → read `instagram_business_account` on
 * each → produce one SocialConnection per IG Business account.
 *
 * Required scopes:
 *   - instagram_basic, instagram_content_publish
 *   - pages_show_list, pages_read_engagement, business_management
 *
 * Shares the same FB_APP_ID / FB_APP_SECRET as Facebook (it's one Meta app).
 */
export const InstagramProvider: SocialProvider = {
  descriptor: {
    key: 'instagram',
    name: 'Instagram',
    tagline: 'Publication Instagram Business via Meta Graph API (compte lié à une Page Facebook).',
    envVars: ['FB_APP_ID', 'FB_APP_SECRET'],
    publishHint:
      'Au moins une image/vidéo requise. Caption ≤ 2200 car. Compte IG Business ou Creator uniquement.',
    brandColor: '#E4405F',
  },

  isConfigured() {
    return !!process.env.FB_APP_ID && !!process.env.FB_APP_SECRET;
  },

  startOAuth({ state, redirectUri }) {
    const scopes = [
      'instagram_basic',
      'instagram_content_publish',
      'pages_show_list',
      'pages_read_engagement',
      'business_management',
    ];
    const url = new URL(`https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth`);
    url.searchParams.set('client_id', process.env.FB_APP_ID ?? '');
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state);
    url.searchParams.set('scope', scopes.join(','));
    url.searchParams.set('response_type', 'code');
    return { authorizeUrl: url.toString() };
  },

  async exchangeOAuth({ code, redirectUri }) {
    // Same user-token flow as Facebook.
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
        `Instagram OAuth exchange failed: HTTP ${tokRes.status}`,
        'instagram',
        false,
        tok,
      );
    }
    const shortToken = tok.access_token;

    // Long-lived user token.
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

    // Enumerate pages → read instagram_business_account on each.
    const pagesRes = await fetch(
      `${GRAPH}/me/accounts?access_token=${encodeURIComponent(userToken)}&fields=id,name,access_token,instagram_business_account{id,username}`,
    );
    const pages = (await pagesRes.json().catch(() => null)) as {
      data?: Array<{
        id: string;
        name: string;
        access_token: string;
        instagram_business_account?: { id: string; username?: string };
      }>;
    } | null;

    const igAccounts = (pages?.data ?? [])
      .filter((p) => p.instagram_business_account?.id)
      .map((p) => ({
        accountId: p.instagram_business_account!.id,
        accountName: p.instagram_business_account!.username
          ? `@${p.instagram_business_account!.username}`
          : p.name,
        pageId: p.id,
        tokens: { accessToken: userToken, pageAccessToken: p.access_token },
        ...(expiresAt && { expiresAt }),
      }));

    if (igAccounts.length === 0) {
      throw new SocialPublishError(
        "Aucun compte Instagram Business lié n'a été trouvé. Liez d'abord votre compte Instagram à une Page Facebook (Settings → Instagram).",
        'instagram',
        false,
      );
    }

    return { accounts: igAccounts };
  },

  async publish({ caption, mediaUrls, tokens, accountId }) {
    const token = tokens.pageAccessToken ?? tokens.accessToken;
    if (!token) {
      throw new SocialPublishError('Missing page access token.', 'instagram', false);
    }
    if (mediaUrls.length === 0) {
      throw new SocialPublishError(
        'Instagram exige au moins une image ou vidéo.',
        'instagram',
        false,
      );
    }

    // Instagram publish is a 2-step dance: create a media container, then
    // publish it. For a single-image post:
    const firstMedia = mediaUrls[0]!;
    const isVideo = /\.(mp4|mov|m4v)(\?|$)/i.test(firstMedia);

    // 1. Create container.
    const containerBody: Record<string, string> = {
      caption,
      access_token: token,
      ...(isVideo ? { media_type: 'VIDEO', video_url: firstMedia } : { image_url: firstMedia }),
    };
    const containerRes = await fetch(`${GRAPH}/${accountId}/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(containerBody),
    });
    const container = (await containerRes.json().catch(() => null)) as {
      id?: string;
      error?: { message?: string };
    } | null;
    if (!containerRes.ok || !container?.id) {
      throw new SocialPublishError(
        container?.error?.message ?? `Instagram container HTTP ${containerRes.status}`,
        'instagram',
        containerRes.status >= 500,
        container,
      );
    }

    // 2. Publish.
    const pubRes = await fetch(`${GRAPH}/${accountId}/media_publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ creation_id: container.id, access_token: token }),
    });
    const pub = (await pubRes.json().catch(() => null)) as {
      id?: string;
      error?: { message?: string };
    } | null;
    if (!pubRes.ok || !pub?.id) {
      throw new SocialPublishError(
        pub?.error?.message ?? `Instagram publish HTTP ${pubRes.status}`,
        'instagram',
        pubRes.status >= 500,
        pub,
      );
    }
    return { providerPostId: pub.id, rawResponse: pub };
  },
};
