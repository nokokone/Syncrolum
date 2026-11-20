import crypto from 'node:crypto';

function getTrackingSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.ENCRYPTION_KEY ||
    'syncrolum-email-tracking-secret-key-32b'
  );
}

function getAppUrl(): string {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return 'http://localhost:3003';
}

/**
 * Calcule la signature HMAC-SHA256 pour sécuriser les URLs de clic et contrer les Open Redirects.
 */
export function generateClickSignature(logId: string, targetUrl: string): string {
  const secret = getTrackingSecret();
  return crypto
    .createHmac('sha256', secret)
    .update(`${logId}:${targetUrl}`)
    .digest('hex')
    .slice(0, 32); // Signature concise de 32 caractères
}

/**
 * Valide la signature HMAC d'une URL de redirection de clic (timing-safe).
 */
export function verifyClickSignature(logId: string, targetUrl: string, sig: string): boolean {
  if (!sig || !logId || !targetUrl) return false;
  const expectedSig = generateClickSignature(logId, targetUrl);

  try {
    const a = Buffer.from(sig, 'hex');
    const b = Buffer.from(expectedSig, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/**
 * Génère un token HMAC de désabonnement direct pour un contact.
 */
export function generateUnsubscribeToken(organizationId: string, email: string): string {
  const secret = getTrackingSecret();
  const payload = Buffer.from(`${organizationId}:${email.trim().toLowerCase()}`).toString(
    'base64url',
  );
  const hmac = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${hmac}`;
}

/**
 * Valide et décode un token de désabonnement.
 */
export function verifyUnsubscribeToken(
  token: string,
): { organizationId: string; email: string } | null {
  if (!token || !token.includes('.')) return null;
  const [payload, hmac] = token.split('.');
  if (!payload || !hmac) return null;

  const secret = getTrackingSecret();
  const expectedHmac = crypto.createHmac('sha256', secret).update(payload).digest('base64url');

  try {
    const a = Buffer.from(hmac);
    const b = Buffer.from(expectedHmac);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const decoded = Buffer.from(payload, 'base64url').toString('utf8');
    const parts = decoded.split(':');
    if (parts.length < 2) return null;

    return {
      organizationId: parts[0]!,
      email: parts.slice(1).join(':'),
    };
  } catch {
    return null;
  }
}

/**
 * Injecte le pixel d'ouverture invisible et réécrit les liens hypertextes avec signature HMAC.
 */
export function injectEmailTrackingAndUnsubscribe(params: {
  html: string;
  logId: string;
  organizationId: string;
  recipientEmail: string;
  trackOpens?: boolean;
  trackClicks?: boolean;
}): { html: string; unsubscribeUrl: string } {
  const {
    html,
    logId,
    organizationId,
    recipientEmail,
    trackOpens = true,
    trackClicks = true,
  } = params;
  const appUrl = getAppUrl();
  const unsubToken = generateUnsubscribeToken(organizationId, recipientEmail);
  const unsubscribeUrl = `${appUrl}/api/public/email-track/unsubscribe?t=${unsubToken}`;

  let modifiedHtml = html;

  // 1. Réécriture sécurisée des liens hypertextes avec signature HMAC
  if (trackClicks) {
    const linkRegex = /<a\s+(?:[^>]*?\s+)?href=(["'])(https?:\/\/[^"'>]+)\1/gi;
    modifiedHtml = modifiedHtml.replace(linkRegex, (match, quote, originalUrl) => {
      // Ignorer les liens internes de tracking ou de désabonnement
      if (originalUrl.includes('/api/public/email-track')) return match;

      const sig = generateClickSignature(logId, originalUrl);
      const trackingUrl = `${appUrl}/api/public/email-track/click/${logId}?u=${encodeURIComponent(originalUrl)}&sig=${sig}`;
      return match.replace(originalUrl, trackingUrl);
    });
  }

  // 2. Injection du pixel d'ouverture 1x1 invisible
  if (trackOpens) {
    const pixelTag = `<img src="${appUrl}/api/public/email-track/open/${logId}" width="1" height="1" alt="" style="display:none;width:1px;height:1px;border:none;" />`;
    if (modifiedHtml.includes('</body>')) {
      modifiedHtml = modifiedHtml.replace('</body>', `${pixelTag}</body>`);
    } else {
      modifiedHtml = `${modifiedHtml}${pixelTag}`;
    }
  }

  return { html: modifiedHtml, unsubscribeUrl };
}
