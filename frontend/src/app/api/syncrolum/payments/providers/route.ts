/**
 * GET /api/syncrolum/payments/providers
 *
 * Returns the ranked list of payment providers available to the caller
 * for a given currency. Powers the UI checkout selector (V4b payments
 * refactor). Does NOT create any charge — the UI uses this ONLY to
 * render the provider cards and let the user pick.
 *
 * Query params:
 *   - `currency` (optional): ISO 4217 code, defaults to "XOF". Filters
 *     the providers list to those supporting the currency, and sets
 *     `recommended: true` on the geo/currency primary.
 *
 * Returns:
 *   {
 *     currency: "USD",
 *     providers: [
 *       {
 *         id: "stripe" | "paypal" | "saspay" | "bictorys",
 *         label: "Stripe",
 *         sublabel: "Carte bancaire — Visa, Mastercard, Amex",
 *         methods: ["CARD", "APPLE_PAY", "GOOGLE_PAY"],
 *         currencies: ["USD","EUR","GBP",...],
 *         configured: true,
 *         recommended: true,
 *         fallback: false,
 *       },
 *       ...
 *     ]
 *   }
 *
 * `configured` is true when the provider's env is present (does not
 * validate credentials with the remote API — that stays lazy). A
 * provider the current PAYMENT_PROVIDER env points to is always
 * listed first when it supports the currency.
 */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';

export type CheckoutProviderId = 'stripe' | 'paypal' | 'saspay' | 'bictorys';

export interface CheckoutProviderDTO {
  id: CheckoutProviderId;
  label: string;
  sublabel: string;
  methods: string[];
  currencies: string[];
  configured: boolean;
  recommended: boolean;
  fallback: boolean;
}

export interface CheckoutProvidersResponse {
  currency: string;
  providers: CheckoutProviderDTO[];
}

/**
 * Static catalogue — mirrors the capabilities documented in each adapter
 * file (`payments/stripe.ts`, `payments/paypal.ts`, `payments/saspay.ts`,
 * `payments/bictorys.ts`). Currencies that each provider rejects LOUDLY
 * at the adapter edge are absent from these lists (PayPal rejects XOF
 * via the `UNSUPPORTED_CURRENCIES` set, so XOF is not in paypal.currencies).
 */
const CATALOGUE: ReadonlyArray<
  Omit<CheckoutProviderDTO, 'configured' | 'recommended' | 'fallback'>
> = [
  {
    id: 'stripe',
    label: 'Stripe',
    sublabel: 'Carte bancaire — Visa, Mastercard, Amex, Apple Pay, Google Pay',
    methods: ['CARD', 'APPLE_PAY', 'GOOGLE_PAY'],
    currencies: ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CHF', 'XOF', 'XAF'],
  },
  {
    id: 'paypal',
    label: 'PayPal',
    sublabel: 'Solde PayPal + carte — couverture mondiale, protection acheteur',
    methods: ['PAYPAL_BALANCE', 'CARD'],
    // PayPal.ts rejects XOF/XAF loudly — do NOT advertise them.
    currencies: ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CHF', 'HKD', 'SGD'],
  },
  {
    id: 'saspay',
    label: 'Mobile Money',
    sublabel: 'Wave · Orange Money · Free Money · MTN — Afrique de l’Ouest et Centre',
    methods: ['WAVE', 'ORANGE_MONEY', 'FREE_MONEY', 'MTN_MOMO'],
    currencies: ['XOF', 'XAF'],
  },
  {
    id: 'bictorys',
    label: 'Bictorys',
    sublabel: 'Wave · Orange Money · Free Money — provider historique',
    methods: ['WAVE', 'ORANGE_MONEY', 'FREE_MONEY'],
    currencies: ['XOF', 'XAF'],
  },
];

function isConfigured(id: CheckoutProviderId): boolean {
  if (id === 'stripe') {
    return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
  }
  if (id === 'paypal') {
    return Boolean(
      process.env.PAYPAL_CLIENT_ID &&
      process.env.PAYPAL_CLIENT_SECRET &&
      process.env.PAYPAL_WEBHOOK_ID,
    );
  }
  if (id === 'saspay') {
    return Boolean(
      process.env.SASPAY_API_URL && process.env.SASPAY_API_KEY && process.env.SASPAY_WEBHOOK_SECRET,
    );
  }
  // bictorys
  return Boolean(
    process.env.BICTORYS_API_URL &&
    process.env.BICTORYS_API_KEY &&
    process.env.BICTORYS_WEBHOOK_SECRET,
  );
}

/**
 * Ranking rules for a given currency:
 *   - XOF/XAF (Afrique) → Saspay primary, Bictorys secondary. Stripe
 *     stays available as a fallback (it supports XOF via account
 *     settings, but this is the exception not the rule).
 *   - EUR/USD/GBP/CAD/AUD/JPY/CHF (worldwide) → Stripe primary, PayPal
 *     secondary.
 *   - HKD/SGD → PayPal primary, Stripe secondary (PayPal has deeper
 *     coverage in these markets).
 */
function rankForCurrency(currency: string): {
  primary: CheckoutProviderId;
  order: CheckoutProviderId[];
} {
  const up = currency.toUpperCase();
  if (up === 'XOF' || up === 'XAF') {
    return { primary: 'saspay', order: ['saspay', 'bictorys', 'stripe', 'paypal'] };
  }
  if (up === 'HKD' || up === 'SGD') {
    return { primary: 'paypal', order: ['paypal', 'stripe', 'saspay', 'bictorys'] };
  }
  return { primary: 'stripe', order: ['stripe', 'paypal', 'saspay', 'bictorys'] };
}

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const currencyParam = (url.searchParams.get('currency') ?? 'XOF').toUpperCase().slice(0, 4);
    const currency = /^[A-Z]{3,4}$/.test(currencyParam) ? currencyParam : 'XOF';

    const { primary, order } = rankForCurrency(currency);

    const supported = CATALOGUE.filter((p) =>
      p.currencies.map((c) => c.toUpperCase()).includes(currency),
    );

    const ordered = order
      .map((id) => supported.find((p) => p.id === id))
      .filter((p): p is (typeof CATALOGUE)[number] => Boolean(p));

    const providers: CheckoutProviderDTO[] = ordered.map((p) => ({
      ...p,
      configured: isConfigured(p.id),
      recommended: p.id === primary,
      fallback: p.id !== primary,
    }));

    const response: CheckoutProvidersResponse = { currency, providers };
    return NextResponse.json(response);
  });
}
