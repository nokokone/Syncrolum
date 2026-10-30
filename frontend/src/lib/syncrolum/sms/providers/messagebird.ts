import type { SmsProvider } from '../types';
import { SmsProviderError } from '../types';

type MessageBirdCreds = { accessKey: string };

export const MessageBirdProvider: SmsProvider = {
  descriptor: {
    key: 'messagebird',
    name: 'MessageBird (Bird)',
    tagline: 'Fort en Europe + Afrique. Bons tarifs en zone CEDEAO, Sender ID alphanumérique.',
    docsUrl: 'https://dashboard.bird.com/developers/access-keys',
    fromAddressLabel: 'Expéditeur (numéro ou Sender ID alphanumérique 11 car)',
    coverageHint: "Europe, Afrique de l'Ouest, Afrique du Nord, Moyen-Orient.",
    credentialFields: [
      {
        key: 'accessKey',
        label: 'Live API Access Key',
        type: 'password',
        required: true,
        placeholder: '25 caractères',
        helpText: 'Depuis Developers → API access (REST). Jamais la clé "test".',
      },
    ],
  },

  validateCredentials(c) {
    const key = typeof c.accessKey === 'string' ? c.accessKey.trim() : '';
    if (key.length < 20) return { ok: false, error: 'Access Key manquante ou trop courte.' };
    return { ok: true, normalized: { accessKey: key } };
  },

  async verifyCredentials(c) {
    const creds = c as MessageBirdCreds;
    try {
      const res = await fetch('https://rest.messagebird.com/balance', {
        headers: { Authorization: `AccessKey ${creds.accessKey}` },
      });
      if (res.status === 401) return { ok: false, error: 'Access Key refusée par MessageBird.' };
      if (!res.ok) return { ok: false, error: `MessageBird HTTP ${res.status}` };
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: `Impossible de joindre MessageBird: ${(err as Error).message}`,
      };
    }
  },

  async send({ to, body, from, credentials }) {
    const creds = credentials as MessageBirdCreds;
    if (!from) {
      throw new SmsProviderError(
        'MessageBird exige un expéditeur (originator).',
        false,
        'messagebird',
      );
    }

    const res = await fetch('https://rest.messagebird.com/messages', {
      method: 'POST',
      headers: {
        Authorization: `AccessKey ${creds.accessKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        originator: from,
        recipients: [to.replace(/^\+/, '')],
        body,
        // eslint-disable-next-line no-control-regex
        datacoding: /[^\u0000-\u007F]/.test(body) ? 'unicode' : 'auto',
      }),
    });

    const payload = (await res.json().catch(() => null)) as {
      id?: string;
      errors?: Array<{ description?: string; code?: number }>;
      recipients?: { totalCount?: number; totalSentCount?: number };
    } | null;

    if (!res.ok || payload?.errors) {
      const err = payload?.errors?.[0]?.description ?? `MessageBird HTTP ${res.status}`;
      throw new SmsProviderError(err, res.status >= 500, 'messagebird', payload);
    }
    if (!payload?.id) {
      throw new SmsProviderError('Réponse MessageBird sans id.', true, 'messagebird', payload);
    }
    return { providerMessageId: payload.id, rawResponse: payload };
  },
};
