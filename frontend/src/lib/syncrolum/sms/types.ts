/**
 * SMS provider abstraction.
 *
 * A provider is a bundle of 2 things:
 *   - a user-facing descriptor (key, display name, docs url, credentials schema
 *     for the admin UI form)
 *   - a `send()` implementation taking already-decrypted credentials.
 *
 * New providers are added by writing a file under `providers/<key>.ts` that
 * exports a `SmsProvider` and registering it in `registry.ts`. No DB migration
 * is required; the DB only stores the provider's string key + encrypted blob
 * of credentials.
 */

export type CredentialField = {
  key: string;
  label: string;
  type: 'text' | 'password' | 'textarea';
  required: boolean;
  placeholder?: string;
  helpText?: string;
};

export type SmsProviderDescriptor = {
  /** Internal key stored in SmsProviderConfig.providerKey (lowercase, no spaces). */
  key: string;
  /** Short display name (e.g. "Twilio"). */
  name: string;
  /** One-sentence pitch shown in the "Add provider" dialog. */
  tagline: string;
  /** Docs URL for credential retrieval. */
  docsUrl: string;
  /** Credential form fields (also validated at write time). */
  credentialFields: CredentialField[];
  /** `From` label (e.g. "Numéro expéditeur", "Sender ID"). */
  fromAddressLabel: string;
  /** Optional known good coverage regions, for UI hints. */
  coverageHint?: string;
};

export type SendSmsInput = {
  to: string; // E.164
  body: string;
  from?: string | null;
  credentials: Record<string, unknown>;
};

export type SendSmsResult = {
  providerMessageId: string;
  cost?: { amount: number; currency: string };
  rawResponse?: unknown;
};

export type VerifyCredentialsResult = { ok: true } | { ok: false; error: string };

export interface SmsProvider {
  descriptor: SmsProviderDescriptor;
  /** Validate credentials shape before storing (cheap, synchronous). */
  validateCredentials(
    credentials: Record<string, unknown>,
  ): { ok: true; normalized: Record<string, unknown> } | { ok: false; error: string };
  /** Live check that credentials actually work (optional, network call). */
  verifyCredentials?(credentials: Record<string, unknown>): Promise<VerifyCredentialsResult>;
  /** Dispatch an SMS. Throws on any failure; the dispatcher catches and falls over. */
  send(input: SendSmsInput): Promise<SendSmsResult>;
}

export class SmsProviderError extends Error {
  public readonly retryable: boolean;
  public readonly providerKey: string;
  public readonly providerCause?: unknown;

  constructor(message: string, retryable: boolean, providerKey: string, cause?: unknown) {
    super(message);
    this.name = 'SmsProviderError';
    this.retryable = retryable;
    this.providerKey = providerKey;
    this.providerCause = cause;
  }
}
