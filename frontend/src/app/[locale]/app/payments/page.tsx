import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { PaymentsHubClient } from '@/components/payments/PaymentsHubClient';
import type { InvoiceRecord, InvoicesKpi } from '@/components/payments/InvoicesView';
import type { CatalogProductRecord } from '@/components/payments/ProductsView';
import type { SubscriptionRecord } from '@/components/payments/SubscriptionsView';
import type { PaymentLinkRecord } from '@/components/payments/PaymentLinksView';
import type { TransactionRecord } from '@/components/payments/TransactionsView';
import type { CouponRecord } from '@/components/payments/CouponsView';
import type { GatewayConfigItem } from '@/components/payments/IntegrationsView';

export default async function PaymentsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  // Parallel fetching of all required data scoped strictly to current organization
  const [
    rawInvoices,
    rawProducts,
    rawSubscriptions,
    rawPaymentLinks,
    rawTransactions,
    rawCoupons,
    rawGatewayConfigs,
    contacts,
    opportunities,
    collections,
  ] = await Promise.all([
    // 1. Invoices & Estimates
    prisma.invoice.findMany({
      where: { organizationId: org.id },
      include: {
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            company: true,
            email: true,
            phone: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),

    // 2. Catalog Products
    prisma.catalogProduct.findMany({
      where: { organizationId: org.id },
      include: {
        prices: { orderBy: { amount: 'asc' } },
        collection: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),

    // 3. Customer Subscriptions
    prisma.customerSubscription.findMany({
      where: { organizationId: org.id },
      include: {
        contact: {
          select: { id: true, firstName: true, lastName: true, email: true, company: true },
        },
        product: { select: { id: true, title: true } },
        price: { select: { id: true, name: true, billingPeriod: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),

    // 4. Payment Links
    prisma.paymentLink.findMany({
      where: { organizationId: org.id },
      include: {
        product: { select: { id: true, title: true } },
        price: { select: { id: true, name: true, amount: true, currency: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),

    // 5. Payment Transactions
    prisma.paymentTransaction.findMany({
      where: { organizationId: org.id },
      include: {
        contact: {
          select: { id: true, firstName: true, lastName: true, email: true, phone: true },
        },
        invoice: { select: { id: true, invoiceNumber: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),

    // 6. Coupons
    prisma.paymentCoupon.findMany({
      where: { organizationId: org.id },
      orderBy: { createdAt: 'desc' },
    }),

    // 7. Gateway Configs
    prisma.paymentProviderConfig.findMany({
      where: { organizationId: org.id },
      orderBy: { createdAt: 'asc' },
    }),

    // 8. CRM Contacts
    prisma.contact.findMany({
      where: { organizationId: org.id, deletedAt: null },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        company: true,
        email: true,
        phone: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),

    // 9. CRM Opportunities
    prisma.opportunity.findMany({
      where: { organizationId: org.id },
      select: { id: true, name: true, value: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),

    // 10. Collections
    prisma.productCollection.findMany({
      where: { organizationId: org.id },
      select: { id: true, name: true },
    }),
  ]);

  // Compute KPI metrics for invoices
  const now = new Date();
  const kpi: InvoicesKpi = {
    draft: { count: 0, amount: 0 },
    due: { count: 0, amount: 0 },
    received: { count: 0, amount: 0 },
    overdue: { count: 0, amount: 0 },
  };

  for (const inv of rawInvoices) {
    if (inv.status === 'DRAFT') {
      kpi.draft.count += 1;
      kpi.draft.amount += inv.totalAmount;
    } else if (inv.status === 'PAID') {
      kpi.received.count += 1;
      kpi.received.amount += inv.totalAmount;
    } else if (inv.status === 'OVERDUE' || (inv.dueDate && new Date(inv.dueDate) < now)) {
      kpi.overdue.count += 1;
      kpi.overdue.amount += inv.totalAmount;
    } else {
      kpi.due.count += 1;
      kpi.due.amount += inv.totalAmount;
    }
  }

  // Gateway items mapping
  const providersList = ['BICTORYS', 'SASPAY', 'STRIPE', 'PAYPAL', 'MANUAL'] as const;
  const initialGateways: GatewayConfigItem[] = providersList.map((p) => {
    const match = rawGatewayConfigs.find((c) => c.provider === p);
    const creds = (match?.credentialsEncrypted as Record<string, string> | null) || {};
    const maskedCreds: Record<string, string> = {};
    for (const [key, val] of Object.entries(creds)) {
      if (typeof val === 'string' && val.length > 6) {
        maskedCreds[key] = `${val.slice(0, 3)}••••••••${val.slice(-3)}`;
      } else {
        maskedCreds[key] = val ? '••••••••' : '';
      }
    }

    return {
      provider: p,
      id: match?.id ?? null,
      mode: (match?.mode as 'LIVE' | 'SANDBOX') ?? 'SANDBOX',
      isEnabled: match?.isEnabled ?? false,
      isDefault: match?.isDefault ?? false,
      credentials: maskedCreds,
      settings: (match?.settingsJson as Record<string, unknown>) ?? {},
      updatedAt: match?.updatedAt?.toISOString() ?? null,
    };
  });

  const hasActiveGateway = initialGateways.some((g) => g.isEnabled);

  // Serialized models for client hydration
  const initialInvoices: InvoiceRecord[] = rawInvoices.map((inv) => ({
    id: inv.id,
    invoiceNumber: inv.invoiceNumber,
    title: inv.title,
    type: inv.type,
    status: inv.status,
    dueDate: inv.dueDate.toISOString(),
    currency: inv.currency,
    subtotal: inv.subtotal,
    discountAmount: inv.discountAmount,
    taxAmount: inv.taxAmount,
    totalAmount: inv.totalAmount,
    publicToken: inv.publicToken,
    contact: inv.contact,
    itemsJson: inv.itemsJson,
    termsHtml: inv.termsHtml,
    lateFeesJson: inv.lateFeesJson,
    tippingJson: inv.tippingJson,
  }));

  const initialProducts: CatalogProductRecord[] = rawProducts.map((p) => ({
    id: p.id,
    title: p.title,
    descriptionHtml: p.descriptionHtml,
    productType: p.productType as 'PHYSICAL' | 'DIGITAL',
    includeInStore: p.includeInStore,
    collectionId: p.collectionId,
    collection: p.collection,
    mediaUrls: p.mediaUrls,
    sku: p.sku,
    trackInventory: p.trackInventory,
    availableQty: p.availableQty,
    digitalFilesJson: p.digitalFilesJson,
    variantsJson: p.variantsJson,
    prices: p.prices.map((pr) => ({
      id: pr.id,
      name: pr.name,
      pricingType: pr.pricingType as 'ONETIME' | 'RECURRING',
      amount: pr.amount,
      compareAtPrice: pr.compareAtPrice,
      currency: pr.currency,
      billingPeriod: pr.billingPeriod as 'MONTHLY' | 'YEARLY' | 'WEEKLY' | 'QUARTERLY' | null,
      trialDays: pr.trialDays,
    })),
    createdAt: p.createdAt.toISOString(),
  }));

  const initialSubscriptions: SubscriptionRecord[] = rawSubscriptions.map((s) => ({
    id: s.id,
    status: s.status as 'ACTIVE' | 'SCHEDULED' | 'PAST_DUE' | 'CANCELLED',
    startDate: s.startDate.toISOString(),
    nextBillingDate: s.nextBillingDate ? s.nextBillingDate.toISOString() : null,
    amount: s.amount,
    currency: s.currency,
    provider: s.provider,
    couponCode: s.couponCode,
    contact: s.contact,
    product: s.product,
    price: s.price,
  }));

  const initialPaymentLinks: PaymentLinkRecord[] = rawPaymentLinks.map((l) => ({
    id: l.id,
    title: l.title,
    slug: l.slug,
    amount: l.amount,
    currency: l.currency,
    active: l.active,
    product: l.product,
    price: l.price,
    createdAt: l.createdAt.toISOString(),
  }));

  const initialTransactions: TransactionRecord[] = rawTransactions.map((t) => ({
    id: t.id,
    orderNumber: t.invoice?.invoiceNumber || undefined,
    amount: t.amount,
    currency: t.currency,
    status: t.status,
    provider: t.provider,
    method: t.method,
    customerName: t.contact
      ? `${t.contact.firstName || ''} ${t.contact.lastName || ''}`.trim()
      : undefined,
    customerEmail: t.customerEmail,
    customerPhone: t.customerPhone,
    createdAt: t.createdAt.toISOString(),
    invoice: t.invoice
      ? { id: t.invoice.id, invoiceNumber: t.invoice.invoiceNumber, title: t.invoice.title }
      : null,
  }));

  const initialCoupons: CouponRecord[] = rawCoupons.map((c) => ({
    id: c.id,
    code: c.code,
    discountType: c.discountType as 'PERCENTAGE' | 'FIXED_AMOUNT',
    discountValue: c.discountValue,
    currency: c.currency,
    maxRedemptions: c.maxRedemptions,
    redeemedCount: c.redeemedCount,
    expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
    active: c.active,
    createdAt: c.createdAt.toISOString(),
  }));

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* En-tête de la page */}
      <div>
        <h1 className="text-2xl font-bold text-[#0E1512] tracking-tight">
          Paiements & Facturation
        </h1>
        <p className="text-sm text-[#6E7A74] mt-1">
          Gérez vos factures, devis, produits, abonnements et encaissements Mobile Money & Cartes
        </p>
      </div>

      <PaymentsHubClient
        initialInvoices={initialInvoices}
        initialKpi={kpi}
        initialProducts={initialProducts}
        initialSubscriptions={initialSubscriptions}
        initialPaymentLinks={initialPaymentLinks}
        initialTransactions={initialTransactions}
        initialCoupons={initialCoupons}
        initialGateways={initialGateways}
        hasActiveGateway={hasActiveGateway}
        contacts={contacts}
        opportunities={opportunities}
        collections={collections}
        orgName={org.name}
      />
    </div>
  );
}
