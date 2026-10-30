import type { SmsProvider } from '../types';
import { SmsProviderError } from '../types';

type ATCreds = { username: string; apiKey: string };

/** Africa's Talking — leader panafricain (KE, UG, NG, TZ, RW, CI, SN, …) avec sender IDs locaux. */
export const AfricasTalkingProvider: SmsProvider = {
  descriptor: {
    key: 'africastalking',
    name: "Africa's Talking",
    tagline:
      'Routes directes vers les opérateurs africains, bons tarifs CEDEAO/EAC, sender IDs locaux.',
    docsUrl: 'https://account.africastalking.com/apps/sandbox/settings/key',
    fromAddressLabel: 'Sender ID (shortcode ou alphanumérique approuvé)',
    coverageHint:
      "Kenya, Nigeria, Ouganda, Tanzanie, Rwanda, Côte d'Ivoire, Sénégal, Malawi, Zambie.",
    credentialFields: [
      {
        key: 'username',
        label: 'Username',
        type: 'text',
        required: true,
        placeholder: 'sandbox ou votre username live',
      },
      { key: 'apiKey', label: 'API Key', type: 'password', required: true },
    ],
  },
  validateCredentials(c) {
    const username = typeof c.username === 'string' ? c.username.trim() : '';
    const apiKey = typeof c.apiKey === 'string' ? c.apiKey.trim() : '';
    if (!username) return { ok: false, error: 'Username requis.' };
    if (apiKey.length < 20) return { ok: false, error: 'API Key invalide.' };
    return { ok: true, normalized: { username, apiKey } };
  },
  async send({ to, body, from, credentials }) {
    const creds = credentials as ATCreds;
    const sandbox = creds.username === 'sandbox';
    const url = sandbox
      ? 'https://api.sandbox.africastalking.com/version1/messaging'
      : 'https://api.africastalking.com/version1/messaging';
    const form = new URLSearchParams({ username: creds.username, to, message: body });
    if (from) form.set('from', from);

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        apiKey: creds.apiKey,
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: form.toString(),
    });

    const payload = (await res.json().catch(() => null)) as {
      SMSMessageData?: {
        Message?: string;
        Recipients?: Array<{
          statusCode?: number;
          status?: string;
          messageId?: string;
          cost?: string;
          number?: string;
        }>;
      };
    } | null;

    const recipient = payload?.SMSMessageData?.Recipients?.[0];
    if (!res.ok || !recipient) {
      throw new SmsProviderError(
        `Africa's Talking HTTP ${res.status}: ${payload?.SMSMessageData?.Message ?? 'unknown'}`,
        res.status >= 500,
        'africastalking',
        payload,
      );
    }
    // AT status codes: 100-102 success, 400+ failure
    const code = recipient.statusCode ?? 0;
    if (code < 100 || code >= 400) {
      throw new SmsProviderError(
        recipient.status ?? `AT status ${code}`,
        code >= 500,
        'africastalking',
        payload,
      );
    }

    const result: {
      providerMessageId: string;
      cost?: { amount: number; currency: string };
      rawResponse?: unknown;
    } = {
      providerMessageId: recipient.messageId ?? 'unknown',
      rawResponse: payload,
    };
    if (recipient.cost) {
      // Format "KES 0.8000" or "USD 0.0100"
      const match = /^(\w+)\s+([\d.]+)$/.exec(recipient.cost);
      if (match) result.cost = { amount: parseFloat(match[2]!), currency: match[1]! };
    }
    return result;
  },
};
