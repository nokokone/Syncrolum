import type { SmsProvider } from '../types';
import { SmsProviderError } from '../types';

type InfobipCreds = { baseUrl: string; apiKey: string };

/** Infobip — mondial, forte couverture MENA + Afrique + Europe. */
export const InfobipProvider: SmsProvider = {
  descriptor: {
    key: 'infobip',
    name: 'Infobip',
    tagline: 'Hub mondial, forte en MENA + Afrique + Europe. OTP, routes directes carriers.',
    docsUrl: 'https://portal.infobip.com/settings/accounts/api-keys',
    fromAddressLabel: 'Expéditeur (numéro ou Sender ID alpha 11 car max)',
    coverageHint: 'MENA, Afrique francophone/anglophone, Europe, Asie.',
    credentialFields: [
      {
        key: 'baseUrl',
        label: 'Base URL',
        type: 'text',
        required: true,
        placeholder: 'https://XXXXX.api.infobip.com',
        helpText: 'Base URL propre à votre compte (visible dans le dashboard, en haut à droite).',
      },
      { key: 'apiKey', label: 'API Key', type: 'password', required: true },
    ],
  },
  validateCredentials(c) {
    const baseUrl = typeof c.baseUrl === 'string' ? c.baseUrl.trim().replace(/\/+$/, '') : '';
    const apiKey = typeof c.apiKey === 'string' ? c.apiKey.trim() : '';
    if (!/^https:\/\/[a-z0-9]+\.api\.infobip\.com$/i.test(baseUrl)) {
      return { ok: false, error: 'Base URL invalide (ex: https://xxxxx.api.infobip.com).' };
    }
    if (apiKey.length < 30) return { ok: false, error: 'API Key invalide ou trop courte.' };
    return { ok: true, normalized: { baseUrl, apiKey } };
  },
  async send({ to, body, from, credentials }) {
    const creds = credentials as InfobipCreds;
    if (!from) {
      throw new SmsProviderError('Infobip exige un expéditeur.', false, 'infobip');
    }
    const res = await fetch(`${creds.baseUrl}/sms/2/text/advanced`, {
      method: 'POST',
      headers: {
        Authorization: `App ${creds.apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        messages: [{ from, destinations: [{ to: to.replace(/^\+/, '') }], text: body }],
      }),
    });
    const payload = (await res.json().catch(() => null)) as {
      messages?: Array<{
        messageId?: string;
        status?: { groupId?: number; name?: string; description?: string };
      }>;
      requestError?: { serviceException?: { text?: string } };
    } | null;

    if (!res.ok || !payload?.messages?.[0]) {
      const err = payload?.requestError?.serviceException?.text ?? `Infobip HTTP ${res.status}`;
      throw new SmsProviderError(err, res.status >= 500, 'infobip', payload);
    }
    const first = payload.messages[0];
    // groupId 5 = REJECTED, 4 = UNDELIVERABLE, 2 = DELIVERED, 1 = PENDING/accepted, 0 = ACCEPTED
    const gid = first.status?.groupId ?? 0;
    if (gid === 4 || gid === 5) {
      throw new SmsProviderError(
        first.status?.description ?? `Infobip rejected (group ${gid})`,
        false,
        'infobip',
        payload,
      );
    }
    return { providerMessageId: first.messageId ?? 'unknown', rawResponse: payload };
  },
};
