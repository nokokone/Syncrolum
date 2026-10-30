import type { SmsProvider } from '../types';
import { SmsProviderError } from '../types';

type TermiiCreds = { apiKey: string };

/** Termii — leader Nigeria + CEDEAO, bons tarifs locaux. */
export const TermiiProvider: SmsProvider = {
  descriptor: {
    key: 'termii',
    name: 'Termii',
    tagline: 'Spécialiste Nigeria + CEDEAO. Bons tarifs locaux, OTP et promotional SMS.',
    docsUrl: 'https://accounts.termii.com/#/api-keys',
    fromAddressLabel: 'Sender ID (alphanumérique, à faire approuver chez Termii)',
    coverageHint: "Nigeria, Ghana, Côte d'Ivoire, Sénégal, Kenya, Afrique du Sud.",
    credentialFields: [{ key: 'apiKey', label: 'API Key', type: 'password', required: true }],
  },
  validateCredentials(c) {
    const apiKey = typeof c.apiKey === 'string' ? c.apiKey.trim() : '';
    if (apiKey.length < 30) return { ok: false, error: 'API Key invalide.' };
    return { ok: true, normalized: { apiKey } };
  },
  async send({ to, body, from, credentials }) {
    const creds = credentials as TermiiCreds;
    if (!from) throw new SmsProviderError('Termii exige un Sender ID.', false, 'termii');

    const res = await fetch('https://api.ng.termii.com/api/sms/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        to: to.replace(/^\+/, ''),
        from,
        sms: body,
        type: 'plain',
        channel: 'generic',
        api_key: creds.apiKey,
      }),
    });
    const payload = (await res.json().catch(() => null)) as {
      message_id?: string;
      message?: string;
      code?: string;
    } | null;

    if (!res.ok || !payload?.message_id) {
      throw new SmsProviderError(
        payload?.message ?? `Termii HTTP ${res.status}`,
        res.status >= 500,
        'termii',
        payload,
      );
    }
    return { providerMessageId: payload.message_id, rawResponse: payload };
  },
};
