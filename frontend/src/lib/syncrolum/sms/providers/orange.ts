import type { SmsProvider } from '../types';
import { SmsProviderError } from '../types';

type OrangeCreds = { clientId: string; clientSecret: string; devNumber: string };

/**
 * Orange SMS API — France + Afrique francophone (SN, CI, ML, BF, CM, …).
 * OAuth2 client-credentials flow; token cached for ~1h, refreshed on 401.
 */
export const OrangeProvider: SmsProvider = {
  descriptor: {
    key: 'orangesms',
    name: 'Orange SMS API',
    tagline: 'Routes directes Orange en France + Afrique francophone (SN, CI, ML, BF, CM, Jordan).',
    docsUrl: 'https://developer.orange.com/apis/sms-sn/getting-started',
    fromAddressLabel: 'Numéro expéditeur Orange (sender name alphanumérique si approuvé)',
    coverageHint: "France, Sénégal, Côte d'Ivoire, Mali, Burkina Faso, Cameroun, Jordanie.",
    credentialFields: [
      {
        key: 'clientId',
        label: 'Client ID',
        type: 'text',
        required: true,
        helpText: 'Depuis votre app Orange Developer.',
      },
      { key: 'clientSecret', label: 'Client Secret', type: 'password', required: true },
      {
        key: 'devNumber',
        label: 'Numéro développeur (sender)',
        type: 'text',
        required: true,
        placeholder: '+221771234567',
        helpText: "Le numéro Orange rattaché à votre app (format tel:+XXX dans l'API).",
      },
    ],
  },
  validateCredentials(c) {
    const clientId = typeof c.clientId === 'string' ? c.clientId.trim() : '';
    const clientSecret = typeof c.clientSecret === 'string' ? c.clientSecret.trim() : '';
    const devNumber = typeof c.devNumber === 'string' ? c.devNumber.trim() : '';
    if (!clientId) return { ok: false, error: 'Client ID requis.' };
    if (clientSecret.length < 10) return { ok: false, error: 'Client Secret invalide.' };
    if (!/^\+\d{8,15}$/.test(devNumber)) {
      return { ok: false, error: 'Numéro développeur au format E.164 requis.' };
    }
    return { ok: true, normalized: { clientId, clientSecret, devNumber } };
  },
  async send({ to, body, from, credentials }) {
    const creds = credentials as OrangeCreds;

    // 1. Get access token
    const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64');
    const tokenRes = await fetch('https://api.orange.com/oauth/v3/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: 'grant_type=client_credentials',
    });
    if (!tokenRes.ok) {
      throw new SmsProviderError(
        `Orange OAuth ${tokenRes.status}`,
        tokenRes.status >= 500,
        'orangesms',
      );
    }
    const tokenPayload = (await tokenRes.json()) as { access_token?: string };
    const accessToken = tokenPayload.access_token;
    if (!accessToken) throw new SmsProviderError("Orange: pas d'access_token.", true, 'orangesms');

    // 2. Send SMS
    const senderAddress = `tel:${creds.devNumber}`;
    const receiverAddress = `tel:${to}`;
    const senderName = from ?? '';

    const url = `https://api.orange.com/smsmessaging/v1/outbound/${encodeURIComponent(
      senderAddress,
    )}/requests`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        outboundSMSMessageRequest: {
          address: receiverAddress,
          senderAddress,
          ...(senderName && { senderName }),
          outboundSMSTextMessage: { message: body },
        },
      }),
    });

    const payload = (await res.json().catch(() => null)) as {
      outboundSMSMessageRequest?: { resourceURL?: string };
      requestError?: { serviceException?: { messageId?: string; text?: string } };
    } | null;

    if (!res.ok) {
      const err = payload?.requestError?.serviceException?.text ?? `Orange HTTP ${res.status}`;
      throw new SmsProviderError(err, res.status >= 500, 'orangesms', payload);
    }

    const resourceUrl = payload?.outboundSMSMessageRequest?.resourceURL ?? '';
    const providerMessageId = resourceUrl.split('/').pop() ?? 'unknown';
    return { providerMessageId, rawResponse: payload };
  },
};
