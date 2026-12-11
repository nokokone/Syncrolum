import crypto from 'crypto';
import type {
  WebhookIntegrationConfig,
  GoogleAnalyticsConfig,
  GtmConfig,
  MetaPixelConfig,
  WhatsAppConfig,
} from './types';

/**
 * Validates that a target URL is a safe, public HTTP/HTTPS URL.
 * Strictly prevents SSRF by rejecting:
 * - non-http(s) protocols
 * - localhost, loopback (127.0.0.1, ::1)
 * - Private IPv4 ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16)
 * - Link-local / Cloud metadata (169.254.0.0/16, 169.254.169.254)
 */
export function assertSafePublicUrl(urlString: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(urlString);
  } catch {
    throw new Error('URL invalide.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Protocole non autorisé : seuls http:// et https:// sont acceptés.');
  }

  const hostname = parsed.hostname.toLowerCase();

  // Block localhost and standard loopback hostnames
  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname === '::1' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('URL privée ou locale interdite (anti-SSRF : localhost/loopback).');
  }

  // Check IPv4 octets for private & metadata ranges
  const ipv4Match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match && ipv4Match[1] && ipv4Match[2]) {
    const o1 = Number(ipv4Match[1]);
    const o2 = Number(ipv4Match[2]);
    if (o1 === 10) {
      throw new Error('URL privée interdite (anti-SSRF : 10.0.0.0/8).');
    }
    if (o1 === 172 && o2 >= 16 && o2 <= 31) {
      throw new Error('URL privée interdite (anti-SSRF : 172.16.0.0/12).');
    }
    if (o1 === 192 && o2 === 168) {
      throw new Error('URL privée interdite (anti-SSRF : 192.168.0.0/16).');
    }
    if (o1 === 169 && o2 === 254) {
      throw new Error('URL de métadonnées cloud interdite (anti-SSRF : 169.254.0.0/16).');
    }
    if (o1 === 127 || o1 === 0) {
      throw new Error('URL loopback interdite (anti-SSRF).');
    }
  }

  return parsed;
}

/**
 * Dispatches a real webhook payload to an external server.
 * Handles timeouts, safe headers, anti-SSRF, and HMAC signatures.
 */
export async function dispatchExternalWebhook(
  config: WebhookIntegrationConfig,
  payload: Record<string, unknown>,
  secret?: string | null,
): Promise<{
  success: boolean;
  statusCode?: number | undefined;
  responseTimeMs: number;
  error?: string | undefined;
}> {
  const t0 = Date.now();
  try {
    const validatedUrl = assertSafePublicUrl(config.url);
    const bodyStr = JSON.stringify(payload);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'Syncrolum-AIStudio-Webhook/1.0',
      ...(config.customHeaders || {}),
    };

    // Attach optional HMAC signature
    if (secret) {
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = crypto
        .createHmac('sha256', secret)
        .update(`${timestamp}.${bodyStr}`)
        .digest('hex');

      headers['x-syncrolum-timestamp'] = String(timestamp);
      headers['x-syncrolum-signature'] = `t=${timestamp},v1=${signature}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config.timeoutMs || 5000);

    const res = await fetch(validatedUrl.toString(), {
      method: config.method || 'POST',
      headers,
      body: bodyStr,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const responseTimeMs = Date.now() - t0;
    return {
      success: res.ok,
      statusCode: res.status,
      responseTimeMs,
      error: res.ok ? undefined : `Le serveur distant a répondu avec le statut HTTP ${res.status}`,
    };
  } catch (err: unknown) {
    const responseTimeMs = Date.now() - t0;
    const message = err instanceof Error ? err.message : 'Échec de connexion au webhook';
    return {
      success: false,
      statusCode: undefined,
      responseTimeMs,
      error: message,
    };
  }
}

/**
 * Injects Google Analytics, GTM, Meta Pixel, and WhatsApp tracking/widget snippets
 * into an HTML document cleanly before </head> or </body>.
 */
export function injectTrackingSnippets(
  html: string,
  integrations: Array<{
    provider: string;
    enabled: boolean;
    configJson: unknown;
  }>,
): string {
  let headInjections = '';
  let bodyStartInjections = '';
  let bodyEndInjections = '';

  for (const integration of integrations) {
    if (!integration.enabled) continue;

    const config = (integration.configJson || {}) as Record<string, unknown>;

    // 1. Google Analytics
    if (integration.provider === 'GOOGLE_ANALYTICS') {
      const gaConfig = config as unknown as GoogleAnalyticsConfig;
      const measurementId = gaConfig.measurementId?.trim();
      // Strict regex validation for Google Analytics ID (e.g. G-XXXXXXX or UA-XXXXX-Y)
      if (measurementId && /^G-[A-Z0-9]{4,15}$/i.test(measurementId)) {
        headInjections += `
<!-- Syncrolum AI Studio - Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=${measurementId}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', '${measurementId}', { 'anonymize_ip': ${gaConfig.anonymizeIp !== false} });
</script>`;
      }
    }

    // 2. Google Tag Manager
    if (integration.provider === 'GTM') {
      const gtmConfig = config as unknown as GtmConfig;
      const containerId = gtmConfig.containerId?.trim();
      // Strict regex validation for GTM container ID (e.g. GTM-XXXXXXX)
      if (containerId && /^GTM-[A-Z0-9]{4,12}$/i.test(containerId)) {
        headInjections += `
<!-- Syncrolum AI Studio - Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${containerId}');</script>`;

        bodyStartInjections += `
<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${containerId}"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`;
      }
    }

    // 3. Meta Pixel
    if (integration.provider === 'META_PIXEL') {
      const metaConfig = config as unknown as MetaPixelConfig;
      const pixelId = metaConfig.pixelId?.trim();
      // Strict regex validation for Meta Pixel ID (numeric string)
      if (pixelId && /^\d{9,20}$/.test(pixelId)) {
        headInjections += `
<!-- Syncrolum AI Studio - Meta Pixel -->
<script>
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${pixelId}');
${metaConfig.trackPageView !== false ? "fbq('track', 'PageView');" : ''}
</script>
<noscript><img height="1" width="1" style="display:none"
src="https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1"
/></noscript>`;
      }
    }

    // 4. WhatsApp Floating Widget
    if (integration.provider === 'WHATSAPP') {
      const waConfig = config as unknown as WhatsAppConfig;
      const rawPhone = waConfig.phoneNumber?.replace(/[^0-9]/g, '');
      if (rawPhone && rawPhone.length >= 8) {
        const defaultMsg = encodeURIComponent(
          waConfig.defaultMessage || 'Bonjour, je vous contacte depuis votre site web.',
        );
        const label = waConfig.buttonLabel || 'Discuter sur WhatsApp';
        const position = waConfig.position === 'bottom-left' ? 'left: 20px;' : 'right: 20px;';

        bodyEndInjections += `
<!-- Syncrolum AI Studio - WhatsApp Widget -->
<a href="https://wa.me/${rawPhone}?text=${defaultMsg}" target="_blank" rel="noopener noreferrer"
   style="position: fixed; bottom: 20px; ${position} z-index: 9999; display: flex; align-items: center; gap: 8px; background-color: #25D366; color: white; padding: 10px 16px; border-radius: 9999px; font-family: system-ui, sans-serif; font-size: 14px; font-weight: 600; text-decoration: none; box-shadow: 0 4px 12px rgba(0,0,0,0.15); transition: transform 0.2s;"
   onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.58 1.961.948 3.125.948 3.18 0 5.766-2.586 5.767-5.766.001-3.182-2.585-5.769-5.767-5.769zm3.392 8.244c-.144.405-.837.774-1.17.824-.312.045-.634.09-1.892-.435-1.579-.658-2.6-2.28-2.679-2.385-.078-.105-.643-.854-.643-1.63 0-.776.408-1.157.553-1.314.145-.157.316-.197.421-.197.106 0 .211.002.303.007.098.005.228-.037.357.273.132.316.45 1.096.489 1.176.039.079.066.172.013.277-.052.106-.079.172-.157.264-.079.092-.166.205-.237.276-.08.08-.163.167-.07.327.093.159.412.679.883 1.099.607.541 1.119.708 1.278.788.158.079.251.066.343-.04.093-.105.395-.461.501-.619.106-.158.211-.132.356-.079.145.053.921.434 1.079.513.158.079.264.119.303.185.039.066.039.382-.105.787z"/>
  </svg>
  <span>${label}</span>
</a>`;
      }
    }
  }

  let result = html;

  // Insert head injections before </head>
  if (headInjections && result.includes('</head>')) {
    result = result.replace('</head>', `${headInjections}\n</head>`);
  } else if (headInjections) {
    result = `${headInjections}\n${result}`;
  }

  // Insert bodyStart injections after <body...>
  if (bodyStartInjections && /<body[^>]*>/i.test(result)) {
    result = result.replace(/(<body[^>]*>)/i, `$1\n${bodyStartInjections}`);
  }

  // Insert bodyEnd injections before </body>
  if (bodyEndInjections && result.includes('</body>')) {
    result = result.replace('</body>', `${bodyEndInjections}\n</body>`);
  } else if (bodyEndInjections) {
    result = `${result}\n${bodyEndInjections}`;
  }

  return result;
}
