import type { SmsProvider } from '../types';
import { SmsProviderError } from '../types';

type HttpGenericCreds = {
  endpoint: string;
  method: 'GET' | 'POST';
  headers?: Record<string, string>;
  // Body template: can be form-urlencoded "key=val&..." or JSON "{...}" with
  // placeholders {{to}}, {{from}}, {{body}}, {{body_encoded}}.
  bodyTemplate?: string;
  contentType?: 'application/json' | 'application/x-www-form-urlencoded';
  // Path in the response JSON to extract the provider's message id,
  // e.g. "data.messageId" or "id".
  messageIdPath?: string;
  // Optional substring that must appear in the raw response for success.
  successIncludes?: string;
};

function interpolate(template: string, vars: Record<string, string>) {
  return template
    .replace(/{{\s*(\w+)\s*}}/g, (_m, k) => vars[k] ?? '')
    .replace(/{{\s*body_encoded\s*}}/g, encodeURIComponent(vars.body ?? ''));
}

function pick(obj: unknown, path: string): string | null {
  if (!path) return null;
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const p of parts) {
    if (typeof cur !== 'object' || cur === null) return null;
    cur = (cur as Record<string, unknown>)[p];
  }
  return typeof cur === 'string' || typeof cur === 'number' ? String(cur) : null;
}

/**
 * HTTP Generic provider — permet aux locataires de brancher N'IMPORTE QUEL
 * fournisseur SMS exposant une HTTP API, sans que nous ayons à écrire un
 * adaptateur dédié. Supporte GET + POST (JSON ou form), headers libres,
 * body template avec placeholders {{to}} {{from}} {{body}} {{body_encoded}}.
 */
export const HttpGenericProvider: SmsProvider = {
  descriptor: {
    key: 'http_generic',
    name: 'HTTP générique (fournisseur personnalisé)',
    tagline:
      "Branchez n'importe quelle API SMS (locale, opérateur, aggregator) sans adaptateur dédié.",
    docsUrl: 'https://syncrolum.com/docs/sms/http-generic',
    fromAddressLabel: 'Expéditeur par défaut (facultatif, utilisé dans {{from}})',
    coverageHint: 'Dépend de votre fournisseur — tous pays supportés par son endpoint.',
    credentialFields: [
      {
        key: 'endpoint',
        label: 'Endpoint URL',
        type: 'text',
        required: true,
        placeholder: 'https://api.monoperateur.com/sms/send',
      },
      {
        key: 'method',
        label: 'Méthode HTTP',
        type: 'text',
        required: true,
        placeholder: 'POST',
        helpText: 'GET ou POST.',
      },
      {
        key: 'contentType',
        label: 'Content-Type',
        type: 'text',
        required: false,
        placeholder: 'application/json',
        helpText: 'application/json ou application/x-www-form-urlencoded.',
      },
      {
        key: 'headers',
        label: 'Headers (JSON)',
        type: 'textarea',
        required: false,
        placeholder: '{"Authorization": "Bearer sk_live_..."}',
        helpText: 'Objet JSON. Ex: {"Authorization": "Bearer ...", "X-API-Key": "..."}',
      },
      {
        key: 'bodyTemplate',
        label: 'Body template',
        type: 'textarea',
        required: false,
        placeholder: '{"to":"{{to}}","from":"{{from}}","text":"{{body}}"}',
        helpText:
          'Placeholders disponibles : {{to}}, {{from}}, {{body}}, {{body_encoded}}. Vide = pas de body.',
      },
      {
        key: 'messageIdPath',
        label: 'Chemin JSON du message id',
        type: 'text',
        required: false,
        placeholder: 'data.messageId',
        helpText: "Point-notation pour extraire l'id dans la réponse JSON.",
      },
      {
        key: 'successIncludes',
        label: 'Texte de succès (facultatif)',
        type: 'text',
        required: false,
        placeholder: '"status":"sent"',
        helpText: 'Si défini, la réponse doit contenir ce texte pour être considérée OK.',
      },
    ],
  },
  validateCredentials(c) {
    const endpoint = typeof c.endpoint === 'string' ? c.endpoint.trim() : '';
    if (!/^https?:\/\//.test(endpoint)) return { ok: false, error: 'Endpoint URL invalide.' };
    const method = ((c.method as string) ?? 'POST').toUpperCase();
    if (method !== 'GET' && method !== 'POST') {
      return { ok: false, error: 'Méthode doit être GET ou POST.' };
    }
    let headers: Record<string, string> | undefined;
    if (c.headers) {
      try {
        headers =
          typeof c.headers === 'string'
            ? (JSON.parse(c.headers) as Record<string, string>)
            : (c.headers as Record<string, string>);
        if (typeof headers !== 'object' || Array.isArray(headers)) {
          return { ok: false, error: 'Headers doit être un objet JSON.' };
        }
      } catch {
        return { ok: false, error: "Headers n'est pas un JSON valide." };
      }
    }
    const normalized: HttpGenericCreds = {
      endpoint,
      method: method as 'GET' | 'POST',
    };
    if (headers) normalized.headers = headers;
    if (typeof c.bodyTemplate === 'string' && c.bodyTemplate.trim()) {
      normalized.bodyTemplate = c.bodyTemplate;
    }
    if (
      c.contentType === 'application/json' ||
      c.contentType === 'application/x-www-form-urlencoded'
    ) {
      normalized.contentType = c.contentType;
    }
    if (typeof c.messageIdPath === 'string' && c.messageIdPath.trim()) {
      normalized.messageIdPath = c.messageIdPath.trim();
    }
    if (typeof c.successIncludes === 'string' && c.successIncludes.trim()) {
      normalized.successIncludes = c.successIncludes;
    }
    return { ok: true, normalized: normalized as unknown as Record<string, unknown> };
  },
  async send({ to, body, from, credentials }) {
    const creds = credentials as HttpGenericCreds;
    const vars = { to, body, from: from ?? '' };

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(creds.headers ?? {}),
    };
    let url = creds.endpoint;
    let reqBody: string | undefined;

    if (creds.method === 'GET' && creds.bodyTemplate) {
      const qs = interpolate(creds.bodyTemplate, vars);
      url += (url.includes('?') ? '&' : '?') + qs;
    } else if (creds.method === 'POST' && creds.bodyTemplate) {
      reqBody = interpolate(creds.bodyTemplate, vars);
      if (!headers['Content-Type']) {
        headers['Content-Type'] = creds.contentType ?? 'application/json';
      }
    }

    const init: RequestInit = { method: creds.method, headers };
    if (reqBody !== undefined) init.body = reqBody;
    const res = await fetch(url, init);
    const text = await res.text();

    if (!res.ok) {
      throw new SmsProviderError(
        `HTTP ${res.status}: ${text.slice(0, 200)}`,
        res.status >= 500,
        'http_generic',
      );
    }
    if (creds.successIncludes && !text.includes(creds.successIncludes)) {
      throw new SmsProviderError(
        `Réponse n'indique pas le succès (attendu "${creds.successIncludes}").`,
        false,
        'http_generic',
      );
    }

    let providerMessageId = `generic-${Date.now()}`;
    if (creds.messageIdPath) {
      try {
        const parsed = JSON.parse(text) as unknown;
        const found = pick(parsed, creds.messageIdPath);
        if (found) providerMessageId = found;
      } catch {
        // Non-JSON response, keep the generated id
      }
    }
    return { providerMessageId, rawResponse: text.slice(0, 2000) };
  },
};
