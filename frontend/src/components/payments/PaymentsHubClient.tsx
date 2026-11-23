'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ArrowRight, ChevronDown } from 'lucide-react';
import { InvoicesView, type InvoiceRecord, type InvoicesKpi } from './InvoicesView';
import { ProductsView, type CatalogProductRecord } from './ProductsView';
import { SubscriptionsView, type SubscriptionRecord } from './SubscriptionsView';
import { PaymentLinksView, type PaymentLinkRecord } from './PaymentLinksView';
import { TransactionsView, type TransactionRecord } from './TransactionsView';
import { CouponsView, type CouponRecord } from './CouponsView';
import { IntegrationsView, type GatewayConfigItem } from './IntegrationsView';
import { DocumentsView } from './DocumentsView';
import { PaymentsSettingsView } from './PaymentsSettingsView';

export type PaymentTabKey =
  | 'invoices'
  | 'documents'
  | 'orders'
  | 'subscriptions'
  | 'payment_links'
  | 'transactions'
  | 'products'
  | 'coupons'
  | 'settings'
  | 'integrations';

interface PaymentsHubClientProps {
  initialInvoices: InvoiceRecord[];
  initialKpi: InvoicesKpi;
  initialProducts: CatalogProductRecord[];
  initialSubscriptions: SubscriptionRecord[];
  initialPaymentLinks: PaymentLinkRecord[];
  initialTransactions: TransactionRecord[];
  initialCoupons: CouponRecord[];
  initialGateways: GatewayConfigItem[];
  hasActiveGateway: boolean;
  contacts: Array<{
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    phone?: string | null;
    company?: string | null;
  }>;
  opportunities: Array<{ id: string; name: string; value: number }>;
  collections: Array<{ id: string; name: string }>;
  orgName?: string;
}

export function PaymentsHubClient({
  initialInvoices,
  initialKpi,
  initialProducts,
  initialSubscriptions,
  initialPaymentLinks,
  initialTransactions,
  initialCoupons,
  initialGateways,
  hasActiveGateway,
  contacts,
  opportunities,
  collections,
  orgName = 'Syncrolum',
}: PaymentsHubClientProps) {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<PaymentTabKey>('invoices');
  const [invoicesSubView, setInvoicesSubView] = useState<
    'ALL_INVOICES' | 'RECURRING' | 'TEMPLATES' | 'ESTIMATES'
  >('ALL_INVOICES');
  const [invoicesDropdownOpen, setInvoicesDropdownOpen] = useState(false);
  const [productsDropdownOpen, setProductsDropdownOpen] = useState(false);

  const refreshData = () => {
    router.refresh();
  };

  const tabs = [
    { id: 'invoices', label: 'Factures & Devis', hasDropdown: true },
    { id: 'documents', label: 'Documents & Contrats' },
    { id: 'orders', label: 'Commandes' },
    { id: 'subscriptions', label: 'Abonnements' },
    { id: 'payment_links', label: 'Liens de paiement' },
    { id: 'transactions', label: 'Transactions' },
    { id: 'products', label: 'Produits', hasDropdown: true },
    { id: 'coupons', label: 'Coupons' },
    { id: 'settings', label: 'Paramètres' },
    { id: 'integrations', label: 'Intégrations' },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Bannière Incitative si aucune passerelle de paiement n'est active */}
      {!hasActiveGateway && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-amber-900">
                Connectez au moins une passerelle de paiement pour commencer à encaisser
              </h3>
              <p className="text-xs text-amber-700 mt-0.5">
                Acceptez Wave, Orange Money, MTN MoMo, Stripe ou PayPal pour que vos clients
                puissent régler leurs factures en ligne.
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('integrations')}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            Intégrer une passerelle
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Barre de navigation supérieure (10 Onglets) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-sm">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.id;

            if (tab.id === 'invoices') {
              return (
                <div key={tab.id} className="relative">
                  <button
                    onClick={() => {
                      setActiveTab('invoices');
                      setInvoicesDropdownOpen(!invoicesDropdownOpen);
                      setProductsDropdownOpen(false);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-teal-50 text-teal-800 border border-teal-200'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <span>Factures & Devis</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {invoicesDropdownOpen && (
                    <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-slate-200 rounded-xl shadow-lg z-30 py-1 text-xs">
                      {[
                        { id: 'ALL_INVOICES', label: 'Toutes les factures' },
                        { id: 'RECURRING', label: 'Factures récurrentes' },
                        { id: 'TEMPLATES', label: 'Modèles' },
                        { id: 'ESTIMATES', label: 'Devis' },
                      ].map((sub) => (
                        <button
                          key={sub.id}
                          onClick={() => {
                            setActiveTab('invoices');
                            setInvoicesSubView(
                              sub.id as 'ALL_INVOICES' | 'RECURRING' | 'TEMPLATES' | 'ESTIMATES',
                            );
                            setInvoicesDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 hover:bg-teal-50 transition-colors ${
                            invoicesSubView === sub.id
                              ? 'font-bold text-teal-800 bg-teal-50/50'
                              : 'text-slate-700'
                          }`}
                        >
                          {sub.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            if (tab.id === 'products') {
              return (
                <div key={tab.id} className="relative">
                  <button
                    onClick={() => {
                      setActiveTab('products');
                      setProductsDropdownOpen(!productsDropdownOpen);
                      setInvoicesDropdownOpen(false);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-teal-50 text-teal-800 border border-teal-200'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <span>Produits</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {productsDropdownOpen && (
                    <div className="absolute top-full left-0 mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-lg z-30 py-1 text-xs">
                      {['Produits', 'Collections', 'Inventaire', 'Avis'].map((item) => (
                        <button
                          key={item}
                          onClick={() => {
                            setActiveTab('products');
                            setProductsDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-teal-50 text-slate-700 transition-colors"
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as PaymentTabKey);
                  setInvoicesDropdownOpen(false);
                  setProductsDropdownOpen(false);
                }}
                className={`px-3 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-teal-50 text-teal-800 border border-teal-200'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Contenu de l'onglet actif */}
      <div>
        {activeTab === 'invoices' && (
          <InvoicesView
            initialInvoices={initialInvoices}
            initialKpi={initialKpi}
            subView={invoicesSubView}
            contacts={contacts}
            opportunities={opportunities}
            orgName={orgName}
            onRefresh={refreshData}
          />
        )}

        {activeTab === 'documents' && <DocumentsView />}

        {activeTab === 'orders' && (
          <TransactionsView
            initialTransactions={initialTransactions}
            contacts={contacts}
            invoices={initialInvoices.map((i) => ({
              id: i.id,
              invoiceNumber: i.invoiceNumber,
              totalAmount: i.totalAmount,
              currency: i.currency,
              status: i.status,
            }))}
            onRefresh={refreshData}
          />
        )}

        {activeTab === 'subscriptions' && (
          <SubscriptionsView
            initialSubscriptions={initialSubscriptions}
            contacts={contacts}
            products={initialProducts.map((p) => ({
              id: p.id,
              title: p.title,
              prices: p.prices.map((pr) => ({
                id: pr.id,
                name: pr.name,
                amount: pr.amount,
                currency: pr.currency,
                pricingType: pr.pricingType,
              })),
            }))}
            onRefresh={refreshData}
          />
        )}

        {activeTab === 'payment_links' && (
          <PaymentLinksView
            initialLinks={initialPaymentLinks}
            products={initialProducts.map((p) => ({
              id: p.id,
              title: p.title,
              prices: p.prices.map((pr) => ({
                id: pr.id,
                name: pr.name,
                amount: pr.amount,
                currency: pr.currency,
              })),
            }))}
            onRefresh={refreshData}
          />
        )}

        {activeTab === 'transactions' && (
          <TransactionsView
            initialTransactions={initialTransactions}
            contacts={contacts}
            invoices={initialInvoices.map((i) => ({
              id: i.id,
              invoiceNumber: i.invoiceNumber,
              totalAmount: i.totalAmount,
              currency: i.currency,
              status: i.status,
            }))}
            onRefresh={refreshData}
          />
        )}

        {activeTab === 'products' && (
          <ProductsView
            initialProducts={initialProducts}
            collections={collections}
            onRefresh={refreshData}
          />
        )}

        {activeTab === 'coupons' && (
          <CouponsView initialCoupons={initialCoupons} onRefresh={refreshData} />
        )}

        {activeTab === 'settings' && <PaymentsSettingsView orgName={orgName} />}

        {activeTab === 'integrations' && (
          <IntegrationsView configs={initialGateways} onRefresh={refreshData} />
        )}
      </div>
    </div>
  );
}
