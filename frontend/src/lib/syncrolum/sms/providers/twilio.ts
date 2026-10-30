import type { SmsProvider } from '../types';
import { SmsProviderError } from '../types';

type TwilioCreds = { accountSid: string; authToken: string };

export const TwilioProvider: SmsProvider = {
  descriptor: {
    key: 'twilio',
    name: 'Twilio',
    tagline: "Opérateur global, couverture mondiale premium. Idéal US/EU, OTP d'entreprise.",
    docsUrl: 'https://www.twilio.com/console',
    fromAddressLabel: 'Numéro Twilio (format E.164, ex: +15551234567)',
    coverageHint: 'US, EU, Asie, LATAM, Afrique (variable selon pays).',
    credentialFields: [
      {
        key: 'accountSid',
        label: 'Account SID',
        type: 'text',
        required: true,
        placeholder: 'ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
        helpText: 'Visible sur le dashboard Twilio.',
      },
      {
        key: 'authToken',
        label: 'Auth Token',
        type: 'password',
        required: true,
        helpText: 'À côté du SID. À régénérer en cas de fuite.',
      },
    ],
  },

  validateCredentials(c) {
    const sid = typeof c.accountSid === 'string' ? c.accountSid.trim() : '';
    const token = typeof c.authToken === 'string' ? c.authToken.trim() : '';
    if (!/^AC[a-zA-Z0-9]{32}$/.test(sid)) {
      return {
        ok: false,
        error: "Account SID invalide (doit commencer par 'AC' + 32 caractères).",
      };
    }
    if (token.length < 20) {
      return { ok: false, error: 'Auth Token manquant ou trop court.' };
    }
    return { ok: true, normalized: { accountSid: sid, authToken: token } };
  },

  async verifyCredentials(c) {
    const creds = c as TwilioCreds;
    const auth = Buffer.from(`${creds.accountSid}:${creds.authToken}`).toString('base64');
    try {
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${creds.accountSid}.json`,
        {
          headers: { Authorization: `Basic ${auth}` },
        },
      );
      if (res.status === 401) return { ok: false, error: 'Identifiants rejetés par Twilio (401).' };
      if (!res.ok) return { ok: false, error: `Twilio a répondu ${res.status}.` };
      return { ok: true };
    } catch (err) {
      return { ok: false, error: `Impossible de joindre Twilio: ${(err as Error).message}` };
    }
  },

  async send({ to, body, from, credentials }) {
    const creds = credentials as TwilioCreds;
    if (!from) {
      throw new SmsProviderError(
        'Twilio exige un numéro expéditeur (From) configuré.',
        false,
        'twilio',
      );
    }
    const auth = Buffer.from(`${creds.accountSid}:${creds.authToken}`).toString('base64');
    const url = `https://api.twilio.com/2010-04-01/Accounts/${creds.accountSid}/Messages.json`;
    const form = new URLSearchParams({ To: to, From: from, Body: body });

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });

    const payload = (await res.json().catch(() => null)) as {
      sid?: string;
      message?: string;
      code?: number;
      status?: string;
      price?: string;
      price_unit?: string;
    } | null;

    if (!res.ok) {
      const msg = payload?.message ?? `Twilio HTTP ${res.status}`;
      // 4xx = client error (bad creds, bad number) → not retryable; 5xx = retryable
      throw new SmsProviderError(msg, res.status >= 500, 'twilio', payload);
    }
    if (!payload?.sid) {
      throw new SmsProviderError('Réponse Twilio sans SID.', true, 'twilio', payload);
    }
    const result: {
      providerMessageId: string;
      cost?: { amount: number; currency: string };
      rawResponse?: unknown;
    } = {
      providerMessageId: payload.sid,
      rawResponse: payload,
    };
    if (payload.price && payload.price_unit) {
      result.cost = {
        amount: Math.abs(parseFloat(payload.price)),
        currency: payload.price_unit,
      };
    }
    return result;
  },
};
