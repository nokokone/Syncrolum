'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Check,
  FileText,
  FileSignature,
  ShoppingBag,
  Repeat,
  Link2,
  Receipt,
  Package,
  Tag,
  Settings,
  ShieldCheck,
  Landmark,
} from 'lucide-react';
import { BrandButton } from '@/components/brand/BrandButton';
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
    { id: 'invoices', label: 'Factures & Devis', icon: FileText, hasDropdown: true },
    { id: 'documents', label: 'Documents & Contrats', icon: FileSignature },
    { id: 'orders', label: 'Commandes', icon: ShoppingBag },
    { id: 'subscriptions', label: 'Abonnements', icon: Repeat },
    { id: 'payment_links', label: 'Liens de paiement', icon: Link2 },
    { id: 'transactions', label: 'Transactions', icon: Receipt },
    { id: 'products', label: 'Produits', icon: Package, hasDropdown: true },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'settings', label: 'Paramètres', icon: Settings },
    { id: 'integrations', label: 'Intégrations', icon: ShieldCheck },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Bannière Incitative si aucune passerelle de paiement n'est active */}
      {!hasActiveGateway && (
        <div className="bg-amber-50 border border-amber-200 rounded-[16px] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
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
          <BrandButton
            variant="primary"
            size="sm"
            onClick={() => setActiveTab('integrations')}
            className="flex items-center gap-1.5 shrink-0"
          >
            <span>Intégrer une passerelle</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </BrandButton>
        </div>
      )}

      {/* Barre de navigation supérieure (10 Onglets) - Format Standard Contacts "Super" */}
      <div className="bg-white rounded-[16px] border border-[#E3DDD2] px-4 pt-1 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] relative z-30">
        <div className="flex flex-wrap items-center gap-1 sm:gap-2 relative">
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.id;
            const Icon = tab.icon;

            if (tab.id === 'invoices') {
              return (
                <div key={tab.id} className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('invoices');
                      setInvoicesDropdownOpen(!invoicesDropdownOpen);
                      setProductsDropdownOpen(false);
                    }}
                    className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                        : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${isSelected ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
                    />
                    <span>Factures & Devis</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        invoicesDropdownOpen ? 'rotate-180 text-[#0E1512]' : 'text-[#6E7A74]'
                      }`}
                    />
                  </button>

                  {invoicesDropdownOpen && (
                    <>
                      {/* Clic externe invisible pour fermer le menu */}
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setInvoicesDropdownOpen(false)}
                      />
                      {/* Menu déroulant non rogné */}
                      <div className="absolute top-full left-0 mt-2 w-64 rounded-[14px] bg-white border border-[#E3DDD2] shadow-2xl py-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                        <div className="px-3.5 py-1.5 text-[10px] font-bold text-[#6E7A74] uppercase tracking-wider border-b border-[#E3DDD2]/60 mb-1">
                          Facturation & Devis
                        </div>
                        {[
                          {
                            id: 'ALL_INVOICES',
                            label: 'Toutes les factures',
                            desc: 'Factures standard émises et dues',
                          },
                          {
                            id: 'RECURRING',
                            label: 'Factures récurrentes',
                            desc: 'Abonnements et relances automatiques',
                          },
                          {
                            id: 'TEMPLATES',
                            label: 'Modèles de factures',
                            desc: 'Gabarits réutilisables personnalisés',
                          },
                          {
                            id: 'ESTIMATES',
                            label: 'Devis & Estimations',
                            desc: 'Propositions commerciales à valider',
                          },
                        ].map((sub) => {
                          const isSubActive = isSelected && invoicesSubView === sub.id;
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => {
                                setActiveTab('invoices');
                                setInvoicesSubView(
                                  sub.id as
                                    | 'ALL_INVOICES'
                                    | 'RECURRING'
                                    | 'TEMPLATES'
                                    | 'ESTIMATES',
                                );
                                setInvoicesDropdownOpen(false);
                              }}
                              className={`w-full text-left px-3.5 py-2.5 transition-colors flex items-center justify-between cursor-pointer ${
                                isSubActive
                                  ? 'bg-[#1FD67A]/15 text-[#0E1512] font-semibold'
                                  : 'text-[#0E1512] hover:bg-[#FAF8F4]'
                              }`}
                            >
                              <div>
                                <p className="font-semibold">{sub.label}</p>
                                <p className="text-[11px] text-[#6E7A74] mt-0.5">{sub.desc}</p>
                              </div>
                              {isSubActive && <Check className="w-4 h-4 text-[#0B5D35] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              );
            }

            if (tab.id === 'products') {
              return (
                <div key={tab.id} className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('products');
                      setProductsDropdownOpen(!productsDropdownOpen);
                      setInvoicesDropdownOpen(false);
                    }}
                    className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                        : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${isSelected ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
                    />
                    <span>Produits</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        productsDropdownOpen ? 'rotate-180 text-[#0E1512]' : 'text-[#6E7A74]'
                      }`}
                    />
                  </button>

                  {productsDropdownOpen && (
                    <>
                      {/* Clic externe invisible pour fermer le menu */}
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setProductsDropdownOpen(false)}
                      />
                      {/* Menu déroulant non rogné */}
                      <div className="absolute top-full left-0 mt-2 w-60 rounded-[14px] bg-white border border-[#E3DDD2] shadow-2xl py-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                        <div className="px-3.5 py-1.5 text-[10px] font-bold text-[#6E7A74] uppercase tracking-wider border-b border-[#E3DDD2]/60 mb-1">
                          Catalogue Produits
                        </div>
                        {[
                          {
                            id: 'ALL_PRODUCTS',
                            label: 'Tous les produits',
                            desc: 'Articles physiques et numériques',
                          },
                          {
                            id: 'COLLECTIONS',
                            label: 'Collections',
                            desc: 'Organisation par catégories',
                          },
                          {
                            id: 'INVENTORY',
                            label: 'Inventaire & Stocks',
                            desc: 'Gestion des quantités disponibles',
                          },
                          {
                            id: 'REVIEWS',
                            label: 'Avis & Évaluations',
                            desc: 'Retours d’expérience clients',
                          },
                        ].map((sub) => (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              setActiveTab('products');
                              setProductsDropdownOpen(false);
                            }}
                            className="w-full text-left px-3.5 py-2.5 transition-colors flex items-center justify-between text-[#0E1512] hover:bg-[#FAF8F4] cursor-pointer"
                          >
                            <div>
                              <p className="font-semibold">{sub.label}</p>
                              <p className="text-[11px] text-[#6E7A74] mt-0.5">{sub.desc}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            }

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id as PaymentTabKey);
                  setInvoicesDropdownOpen(false);
                  setProductsDropdownOpen(false);
                }}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                    : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
                }`}
              >
                <Icon className={`w-4 h-4 ${isSelected ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}

          <div className="ml-auto py-2">
            <Link
              href="/fr/app/payments/rtgs"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[10px] bg-[#0E1512] text-[#1FD67A] hover:bg-[#151F1B] border border-[#0E1512] transition shadow-2xs whitespace-nowrap"
            >
              <Landmark className="w-3.5 h-3.5 text-[#1FD67A]" />
              <span>Virements RTGS SICA</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#1FD67A]" />
            </Link>
          </div>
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
