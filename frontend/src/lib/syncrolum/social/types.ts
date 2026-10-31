/**
 * Social publishing abstraction.
 *
 * Each platform (Facebook, Instagram, LinkedIn, …) is a `SocialProvider`
 * implementing OAuth exchange + content publishing. The DB stores the
 * provider's string key + encrypted tokens; adding a new platform means
 * writing a file under `providers/<key>.ts` and registering it.
 */

export type Tokens = {
  accessToken: string;
  refreshToken?: string | undefined;
  // For Facebook/Instagram: the long-lived Page access token (separate
  // from the user access token). Required to post to the Page/IG account.
  pageAccessToken?: string | undefined;
};

export type OAuthStartInput = {
  state: string;
  redirectUri: string;
};

export type OAuthStartOutput = {
  authorizeUrl: string;
};

export type OAuthExchangeInput = {
  code: string;
  redirectUri: string;
};

export type OAuthAccount = {
  // Provider-native account identifier (page id, IG user id, LinkedIn urn).
  accountId: string;
  accountName: string;
  // The parent Page id for IG (same as accountId for FB).
  pageId?: string | undefined;
  tokens: Tokens;
  expiresAt?: Date | undefined;
  scopes?: string[] | undefined;
};

export type OAuthExchangeOutput = {
  accounts: OAuthAccount[];
};

export type PublishInput = {
  caption: string;
  mediaUrls: string[];
  linkUrl?: string | null | undefined;
  tokens: Tokens;
  accountId: string;
  pageId?: string | null | undefined;
};

export type PublishResult = {
  providerPostId: string;
  rawResponse?: unknown;
};

export type SocialProviderDescriptor = {
  /** Internal key = SocialConnection.platform ("facebook" | "instagram" | "linkedin"). */
  key: string;
  /** User-facing name. */
  name: string;
  /** Pitch shown on the connect-account card. */
  tagline: string;
  /** Short list of required env vars (used by the admin UI to render warnings). */
  envVars: string[];
  /** Hint about posting rules (character limit, media rules, …). */
  publishHint?: string;
  // Branding color for the admin UI chip (Tailwind token name).
  brandColor: string;
};

export interface SocialProvider {
  descriptor: SocialProviderDescriptor;
  /** Return true when every required env var is set — else the UI greys out the connect button. */
  isConfigured(): boolean;
  /** Build the OAuth consent URL (step 1 of OAuth). */
  startOAuth(input: OAuthStartInput): OAuthStartOutput;
  /** Exchange the auth code for tokens + enumerate the accounts the user granted. */
  exchangeOAuth(input: OAuthExchangeInput): Promise<OAuthExchangeOutput>;
  /** Publish a post through this platform. Throws on error. */
  publish(input: PublishInput): Promise<PublishResult>;
}

export class SocialPublishError extends Error {
  public readonly platform: string;
  public readonly retryable: boolean;
  public readonly providerCause?: unknown;
  constructor(message: string, platform: string, retryable: boolean, cause?: unknown) {
    super(message);
    this.name = 'SocialPublishError';
    this.platform = platform;
    this.retryable = retryable;
    this.providerCause = cause;
  }
}
