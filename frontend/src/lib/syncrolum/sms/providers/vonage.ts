import type { SmsProvider } from '../types';
import { SmsProviderError } from '../types';

type VonageCreds = { apiKey: string; apiSecret: string };

export const VonageProvider: SmsProvider = {
  descriptor: {
    key: 'vonage',
    name: 'Vonage',
    tagline:
      'Ex-Nexmo. Bon rapport qualité/prix EU + bonne couverture Afrique via carriers directs.',
    docsUrl: 'https://dashboard.nexmo.com/getting-started/sms',
    fromAddressLabel: 'Expéditeur (numéro E.164 ou Sender ID alphanumérique 11 car max)',
    coverageHint: 'EU + MENA + Afrique francophone + Asie.',
    credentialFields: [
      {
        key: 'apiKey',
        label: 'API Key',
        type: 'text',
        required: true,
        placeholder: '8 caractères',
      },
      {
        key: 'apiSecret',
        label: 'API Secret',
        type: 'password',
        required: true,
      },
    ],
  },

  validateCredentials(c) {
    const key = typeof c.apiKey === 'string' ? c.apiKey.trim() : '';
    const secret = typeof c.apiSecret === 'string' ? c.apiSecret.trim() : '';
    if (!/^[a-zA-Z0-9]{6,}$/.test(key)) {
      return { ok: false, error: 'API Key invalide.' };
    }
    if (secret.length < 10) {
      return { ok: false, error: 'API Secret manquant ou trop court.' };
    }
    return { ok: true, normalized: { apiKey: key, apiSecret: secret } };
  },

  async verifyCredentials(c) {
    const creds = c as VonageCreds;
    try {
      const res = await fetch(
        `https://rest.nexmo.com/account/get-balance?api_key=${encodeURIComponent(
          creds.apiKey,
        )}&api_secret=${encodeURIComponent(creds.apiSecret)}`,
      );
      if (!res.ok) return { ok: false, error: `Vonage HTTP ${res.status}` };
      const data = (await res.json()) as { value?: number; autoReload?: boolean };
      if (typeof data.value !== 'number') {
        return { ok: false, error: 'Réponse Vonage inattendue.' };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: `Impossible de joindre Vonage: ${(err as Error).message}` };
    }
  },

  async send({ to, body, from, credentials }) {
    const creds = credentials as VonageCreds;
    if (!from) {
      throw new SmsProviderError(
        'Vonage exige un numéro expéditeur ou un Sender ID.',
        false,
        'vonage',
      );
    }
    const form = new URLSearchParams({
      api_key: creds.apiKey,
      api_secret: creds.apiSecret,
      from,
      to: to.replace(/^\+/, ''),
      text: body,
      // eslint-disable-next-line no-control-regex
      type: /[^\u0000-\u007F]/.test(body) ? 'unicode' : 'text',
    });

    const res = await fetch('https://rest.nexmo.com/sms/json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });

    const payload = (await res.json().catch(() => null)) as {
      messages?: Array<{
        status: string;
        'message-id'?: string;
        'error-text'?: string;
        'message-price'?: string;
        network?: string;
      }>;
      'message-count'?: string;
    } | null;

    if (!res.ok || !payload?.messages?.[0]) {
      throw new SmsProviderError(`Vonage HTTP ${res.status}`, res.status >= 500, 'vonage', payload);
    }
    const first = payload.messages[0];
    // Vonage returns status "0" on success, non-zero as string on failure
    if (first.status !== '0') {
      const retryable = ['5', '7', '8'].includes(first.status); // internal errors
      throw new SmsProviderError(
        first['error-text'] ?? `Vonage status ${first.status}`,
        retryable,
        'vonage',
        payload,
      );
    }
    const result: {
      providerMessageId: string;
      cost?: { amount: number; currency: string };
      rawResponse?: unknown;
    } = {
      providerMessageId: first['message-id'] ?? 'unknown',
      rawResponse: payload,
    };
    if (first['message-price']) {
      result.cost = { amount: parseFloat(first['message-price']), currency: 'EUR' };
    }
    return result;
  },
};
