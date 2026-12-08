/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState, useId } from 'react';
import Link from 'next/link';
import {
  Zap,
  Plus,
  Check,
  Copy,
  DollarSign,
  Shield,
  Layers,
  Sparkles,
  X,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Download,
  Settings,
  CreditCard,
  Building2,
  Sliders,
  AlertCircle,
  CheckCircle2,
  Phone,
  MessageSquare,
  Bot,
  QrCode,
  ArrowRight,
  BarChart3,
  Calendar,
  Lock,
  Globe,
  Radio,
  FileText,
} from 'lucide-react';

interface SaasPlan {
  id: string;
  name: string;
  badge?: string;
  isPopular?: boolean;
  category: string;
  monthlyPrice: number;
  costPrice: number;
  currency: string;
  stripePriceId: string;
  snapshot: string;
  features: string[];
  active: boolean;
  subCount: number;
}

const DEFAULT_PLANS: SaasPlan[] = [
  {
    id: 'starter',
    name: 'Standard Starter',
    category: 'Standard',
    monthlyPrice: 97000,
    costPrice: 29000,
    currency: 'XOF',
    stripePriceId: 'price_starter_standard_97k_abj',
    snapshot: 'Pack PME & Services v1.4',
    features: [
      '3 utilisateurs inclus (RBAC)',
      '2 500 contacts & CRM illimité',
      'Tunnels de vente & formulaires web',
      'Messagerie multicanale unifiée',
    ],
    active: true,
    subCount: 12,
  },
  {
    id: 'pro',
    name: 'Pro Élite (Croissance)',
    badge: 'Le plus populaire',
    isPopular: true,
    category: 'Professionnel',
    monthlyPrice: 297000,
    costPrice: 59000,
    currency: 'XOF',
    stripePriceId: 'price_pro_elite_297k_abj',
    snapshot: 'Pack SaaS B2B & Prestations v2.1',
    features: [
      '15 utilisateurs inclus (RBAC collaborateur)',
      '25 000 contacts & Pipeline multi-étapes',
      'Automatisations nodales illimitées',
      'WhatsApp Business Cloud API intégrée',
      'AI Studio & Générateur d’agents inclus',
    ],
    active: true,
    subCount: 11,
  },
  {
    id: 'enterprise',
    name: 'Enterprise Custom',
    badge: 'Sur-Mesure',
    category: 'Entreprise',
    monthlyPrice: 497000,
    costPrice: 99000,
    currency: 'XOF',
    stripePriceId: 'price_enterprise_custom_497k_abj',
    snapshot: 'Pack Clinique & BTP Multi v3.0',
    features: [
      'Utilisateurs & RBAC collaborateur illimités',
      'Contacts & Domaines White-Label illimités',
      'SLA Entreprise 99.98% & Support prioritaire',
      'Modèles LLM RAG Custom & Sandbox privés',
      'Moteur de Revente et Rebilling automatisé (x3.0)',
    ],
    active: true,
    subCount: 5,
  },
];

export default function AgencySaasConfiguratorPage() {
  const [activeTab, setActiveTab] = useState<'PLANS' | 'REBILLING' | 'TRIALS' | 'STRIPE_HISTORY'>(
    'PLANS',
  );

  const [plans, setPlans] = useState<SaasPlan[]>(DEFAULT_PLANS);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  // Modales d'édition
  const [editingPlan, setEditingPlan] = useState<SaasPlan | null>(null);
  const [showSimulationModal, setShowSimulationModal] = useState(false);
  const [simulationScenario, setSimulationScenario] = useState<
    'REALISTIC' | 'OPTIMISTIC' | 'PRUDENT'
  >('REALISTIC');
  const [showQrModal, setShowQrModal] = useState<string | null>(null);

  // Sliders de refacturation (Rebilling)
  const [rebillingSms, setRebillingSms] = useState(2.2);
  const [rebillingVoice, setRebillingVoice] = useState(2.0);
  const [rebillingWa, setRebillingWa] = useState(1.8);
  const [rebillingAi, setRebillingAi] = useState(3.0);
  const [autoRebillingActive, setAutoRebillingActive] = useState(true);
  const [walletThreshold, setWalletThreshold] = useState(25000);

  // Calcul direct de la marge du plan en édition
  const editPrice = editingPlan?.monthlyPrice || 0;
  const editCost = editingPlan?.costPrice || 0;
  const editNetMargin = editPrice - editCost;
  const editMarginPercent = editPrice > 0 ? ((editNetMargin / editPrice) * 100).toFixed(1) : '0';

  const formatCurrency = (val: number) => {
    return val.toLocaleString('fr-FR') + ' XOF';
  };

  function handleCopy(text: string, id: string) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setCopiedId(id);
    setNotification(`Lien copié dans le presse-papiers !`);
    setTimeout(() => {
      setCopiedId(null);
      setNotification(null);
    }, 2500);
  }

  function handleExportPdf() {
    setNotification('Génération de la grille tarifaire officielle en cours (PDF)...');
    setTimeout(() => setNotification(null), 3000);
  }

  function handleSavePlanEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPlan) return;
    setPlans((prev) => prev.map((p) => (p.id === editingPlan.id ? editingPlan : p)));
    setNotification(`Forfait ${editingPlan.name} mis à jour avec succès.`);
    setEditingPlan(null);
    setTimeout(() => setNotification(null), 3000);
  }

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-800 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
            <span>{notification}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-teal-700 hover:text-teal-900 text-xs"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Badge Moteur de Revente */}
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-slate-900 px-3 py-1 text-[10px] font-bold text-teal-400 border border-slate-700 tracking-wider uppercase">
          SAAS RE-SELLING ENGINE • V1 • Multi-Tenant Syncrolum™ V1 PROVISIONING AUTO ACTIF
        </span>
      </div>

      {/* En-Tête & Actions Principales */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Configurateur de Revente SaaS &amp; Abonnements
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Personnalisez vos forfaits logiciels, vos marges de refacturation (Télécoms, SMS, IA) et
            automatisez le provisioning de sous-comptes via Stripe Connect Billing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportPdf}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-xs transition"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Exporter la grille (.pdf)</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSimulationModal(true)}
            className="flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 shadow-xs transition"
          >
            <BarChart3 className="h-3.5 w-3.5 text-teal-600" />
            <span>Simulation d&apos;Impact MRR/ARR</span>
          </button>

          <Link
            href="/fr/agency/checkout"
            className="flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3.5 py-2 text-xs font-bold shadow-xs transition"
          >
            <CreditCard className="h-4 w-4" />
            <span>Tester le Checkout Stripe</span>
          </Link>
        </div>
      </div>

      {/* Bannière Stripe Connect Agence */}
      <div className="rounded-xl border border-teal-200 bg-gradient-to-r from-teal-50/90 to-emerald-50/70 p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
            <DollarSign className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-teal-950">
                Stripe Connect Agence : Vérifié &amp; Actif
              </span>
              <span className="rounded bg-teal-100 text-teal-800 px-2 py-0.5 text-[10px] font-mono font-bold">
                Connect Express acct_1Nx48B2Z90
              </span>
            </div>
            <p className="text-xs text-teal-800 mt-1 max-w-2xl leading-normal">
              Paiements automatiques multidevises : XOF (Wave Mobile Money, Orange Money, Cartes
              Bancaires UEMOA) et EUR/USD avec déversement T+2 vers compte agence.
            </p>
          </div>
        </div>

        {/* Toggle Rebilling & Seuil */}
        <div className="flex items-center gap-4 bg-white/80 border border-teal-200 rounded-lg p-2.5 shrink-0">
          <div className="flex flex-col">
            <span className="text-[11px] font-bold text-slate-800">
              Rebilling auto Télécoms &amp; IA
            </span>
            <span className="text-[10px] text-slate-500 font-mono">
              Seuil de prélèvement : {formatCurrency(walletThreshold)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setAutoRebillingActive(!autoRebillingActive)}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
              autoRebillingActive ? 'bg-teal-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                autoRebillingActive ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 : MRR Abonnements */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>MRR Abonnements Forfaits</span>
            <Zap className="h-4 w-4 text-teal-600" />
          </div>
          <div className="my-3">
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
              10 966 000 XOF
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <span className="text-emerald-600 font-bold flex items-center gap-0.5">
              <TrendingUp className="h-3 w-3" /> +13.6% ce mois
            </span>
            <span>· 28 sous-comptes</span>
          </div>
        </div>

        {/* KPI 2 : Marge Nette Revente */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Marge Nette Revente SaaS</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="my-3">
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">80.1 %</div>
          </div>
          <p className="text-xs text-slate-500 font-mono">+8 780 000 XOF net récurrent/m</p>
        </div>

        {/* KPI 3 : Télécoms & IA Rebillés */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Télécoms &amp; IA Rebillés</span>
            <Phone className="h-4 w-4 text-slate-400" />
          </div>
          <div className="my-3">
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">1 420 500 XOF</div>
          </div>
          <p className="text-xs text-slate-500 font-mono">Marge refacturation : +568 200 XOF</p>
        </div>

        {/* KPI 4 : Taux de Churn */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Taux de Churn SaaS Flotte</span>
            <Shield className="h-4 w-4 text-slate-400" />
          </div>
          <div className="my-3">
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">1.2 %</div>
          </div>
          <p className="text-xs text-slate-500">Attrition contrôlée · LTV moy. : 38 mois</p>
        </div>
      </div>

      {/* 4 Onglets Horizontaux Soulignés */}
      <div className="border-b border-slate-200">
        <nav className="flex items-center gap-8 -mb-px text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('PLANS')}
            className={`pb-3 border-b-2 transition ${
              activeTab === 'PLANS'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Forfaits SaaS
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('REBILLING')}
            className={`pb-3 border-b-2 transition ${
              activeTab === 'REBILLING'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Marges &amp; Revente Voix/SMS/IA
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('TRIALS')}
            className={`pb-3 border-b-2 transition ${
              activeTab === 'TRIALS'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Essais &amp; Crédits de démarrage
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('STRIPE_HISTORY')}
            className={`pb-3 border-b-2 transition ${
              activeTab === 'STRIPE_HISTORY'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Historique &amp; Factures Stripe
          </button>
        </nav>
      </div>

      {/* CONTENU ONGLET 1 : FORFAITS SAAS */}
      {activeTab === 'PLANS' && (
        <div className="space-y-6">
          {/* Grille des 3 Plans */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => {
              const netMargin = plan.monthlyPrice - plan.costPrice;
              const marginPercent = ((netMargin / plan.monthlyPrice) * 100).toFixed(0);

              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl bg-white p-6 shadow-xs flex flex-col justify-between transition relative ${
                    plan.isPopular
                      ? 'border-2 border-teal-600 shadow-md ring-4 ring-teal-500/10'
                      : 'border border-slate-200'
                  }`}
                >
                  {/* Badge Star / Populaire */}
                  {plan.badge && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="rounded-full bg-teal-600 text-white px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider shadow-xs flex items-center gap-1">
                        <Sparkles className="h-3 w-3" />
                        {plan.badge}
                      </span>
                    </div>
                  )}

                  <div>
                    {/* Nom & Catégorie */}
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        {plan.category}
                      </span>
                      <span className="rounded bg-slate-100 text-slate-700 px-2 py-0.5 text-[10px] font-mono">
                        {plan.subCount} sous-comptes
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 mt-1">{plan.name}</h3>

                    {/* Prix Mensuel */}
                    <div className="mt-4 pb-4 border-b border-slate-100">
                      <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
                        {formatCurrency(plan.monthlyPrice)}
                        <span className="text-xs font-normal text-slate-500"> / mois</span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mt-2 font-mono">
                        <span>Coût plateforme : {formatCurrency(plan.costPrice)}</span>
                        <span className="font-bold text-teal-700">+{marginPercent}% marge</span>
                      </div>
                    </div>

                    {/* Snapshot lié */}
                    <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3 flex items-center gap-2.5 text-xs text-slate-700">
                      <Layers className="h-4 w-4 text-teal-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Snapshot injecté
                        </div>
                        <div className="font-semibold text-slate-900 truncate">{plan.snapshot}</div>
                      </div>
                    </div>

                    {/* Liste des Fonctionnalités */}
                    <div className="mt-4 space-y-2.5">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Inclusions &amp; Quotas
                      </div>
                      {plan.features.map((feat, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs text-slate-700">
                          <Check className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actions du Forfait */}
                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingPlan(plan)}
                      className="flex-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 py-2 text-xs font-bold text-center transition"
                    >
                      Modifier
                    </button>
                    <Link
                      href={`/fr/agency/checkout?plan=${plan.id}`}
                      className="flex-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white py-2 text-xs font-bold text-center transition"
                    >
                      Tester checkout
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tableau des Liens de Souscription Directe / White-Label Checkout */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Liens de Souscription Directe &amp; Checkout Marque Blanche
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Partagez ces URL chiffrées à vos prospects ou intégrez-les à vos tunnels de vente.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-5">PLAN SAAS</th>
                    <th className="py-3 px-4">URL CHECKOUT WHITE-LABEL</th>
                    <th className="py-3 px-4">ESSAI GRATUIT</th>
                    <th className="py-3 px-4">STRIPE PRICE ID</th>
                    <th className="py-3 px-5 text-right">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {plans.map((p) => {
                    const checkoutUrl = `https://nexusagency.syncrolum.app/checkout/${p.id}`;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 px-5 font-bold text-slate-900">{p.name}</td>
                        <td className="py-3.5 px-4 font-mono text-slate-600">
                          <div className="flex items-center gap-2 max-w-xs truncate">
                            <span className="truncate">{checkoutUrl}</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(checkoutUrl, `url-${p.id}`)}
                              title="Copier l'URL"
                              className="text-slate-400 hover:text-teal-600 transition"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          <span className="rounded bg-teal-50 text-teal-800 px-2 py-0.5 text-[11px] font-semibold">
                            14 jours offerts
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-500 text-[11px]">
                          {p.stripePriceId}
                        </td>
                        <td className="py-3.5 px-5 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => setShowQrModal(checkoutUrl)}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <QrCode className="h-3.5 w-3.5 text-slate-500" />
                            <span>QR</span>
                          </button>
                          <Link
                            href={`/fr/agency/checkout?plan=${p.id}`}
                            className="inline-flex items-center gap-1 rounded bg-teal-50 px-2 py-1 text-[11px] font-bold text-teal-700 hover:bg-teal-100"
                          >
                            <span>Tester</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CONTENU ONGLET 2 : MARGES & REVENTE VOIX/SMS/IA */}
      {activeTab === 'REBILLING' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sliders de Refacturation (8 cols) */}
          <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Barèmes de Refacturation Automatique (Rebilling Direct)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Multiplicateurs appliqués sur les coûts d&apos;infrastructure wholesale décomptés du
                portefeuille des sous-comptes.
              </p>
            </div>

            <div className="space-y-6 pt-2">
              {/* Slider 1 : SMS */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-teal-600" />
                    <span className="font-bold text-slate-900">
                      SMS Sortants (Passerelle Locale &amp; Hub)
                    </span>
                  </div>
                  <span className="font-mono font-bold text-teal-700 text-sm">
                    {rebillingSms.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="3.0"
                  step="0.1"
                  value={rebillingSms}
                  onChange={(e) => setRebillingSms(parseFloat(e.target.value))}
                  className="w-full accent-teal-600 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                  <span>Coût wholesale Syncrolum : 12 XOF / SMS</span>
                  <span className="font-semibold text-slate-800">
                    Facturé client : {(12 * rebillingSms).toFixed(0)} XOF / SMS
                  </span>
                </div>
              </div>

              {/* Slider 2 : Voix */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-teal-600" />
                    <span className="font-bold text-slate-900">Voix WebRTC &amp; SIP Trunking</span>
                  </div>
                  <span className="font-mono font-bold text-teal-700 text-sm">
                    {rebillingVoice.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="3.0"
                  step="0.1"
                  value={rebillingVoice}
                  onChange={(e) => setRebillingVoice(parseFloat(e.target.value))}
                  className="w-full accent-teal-600 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                  <span>Coût wholesale Syncrolum : 18 XOF / min</span>
                  <span className="font-semibold text-slate-800">
                    Facturé client : {(18 * rebillingVoice).toFixed(0)} XOF / min
                  </span>
                </div>
              </div>

              {/* Slider 3 : WhatsApp Cloud API */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-emerald-600" />
                    <span className="font-bold text-slate-900">WhatsApp Business Cloud API</span>
                  </div>
                  <span className="font-mono font-bold text-emerald-700 text-sm">
                    {rebillingWa.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="3.0"
                  step="0.1"
                  value={rebillingWa}
                  onChange={(e) => setRebillingWa(parseFloat(e.target.value))}
                  className="w-full accent-teal-600 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                  <span>Coût Meta wholesale : 28 XOF / conversation</span>
                  <span className="font-semibold text-slate-800">
                    Facturé client : {(28 * rebillingWa).toFixed(0)} XOF / conversation
                  </span>
                </div>
              </div>

              {/* Slider 4 : Jetons IA */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Bot className="h-4 w-4 text-teal-600" />
                    <span className="font-bold text-slate-900">
                      Jetons IA, Embeddings &amp; RAG
                    </span>
                  </div>
                  <span className="font-mono font-bold text-teal-700 text-sm">
                    {rebillingAi.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="1.5"
                  max="4.0"
                  step="0.1"
                  value={rebillingAi}
                  onChange={(e) => setRebillingAi(parseFloat(e.target.value))}
                  className="w-full accent-teal-600 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                  <span>Coût LLM wholesale : 2 XOF / 1k tokens</span>
                  <span className="font-semibold text-slate-800">
                    Facturé client : {(2 * rebillingAi).toFixed(1)} XOF / 1k tokens
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Synthèse Financière & Seuil (4 cols) */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Gains Mensuels Estimés Flotte</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Calculé sur la moyenne de consommation des 28 sous-comptes
              </p>

              <div className="mt-6 space-y-4">
                <div className="rounded-xl border border-teal-100 bg-teal-50/70 p-4">
                  <div className="text-[11px] font-bold text-teal-800 uppercase tracking-wider">
                    Marge Nette Consommation
                  </div>
                  <div className="text-2xl font-extrabold text-teal-950 font-mono mt-1">
                    +720 000 XOF
                  </div>
                  <div className="text-xs text-teal-700 mt-1">
                    Encaissé directement sur Stripe Connect
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>SMS estimés (15 000 envois)</span>
                    <span className="font-mono font-bold text-slate-900">+198 000 XOF</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>WhatsApp (8 000 convs)</span>
                    <span className="font-mono font-bold text-slate-900">+179 200 XOF</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Jetons IA &amp; Agents (45M tokens)</span>
                    <span className="font-mono font-bold text-slate-900">+342 800 XOF</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-100 mt-6">
              <button
                type="button"
                onClick={() => {
                  setNotification('Barèmes de refacturation synchronisés sur Stripe Connect.');
                  setTimeout(() => setNotification(null), 3000);
                }}
                className="w-full rounded-lg bg-teal-600 hover:bg-teal-700 text-white py-2 text-xs font-bold transition text-center shadow-xs"
              >
                Appliquer les multiplicateurs
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONTENU ONGLET 3 : ESSAIS & CRÉDITS */}
      {activeTab === 'TRIALS' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs max-w-2xl space-y-6">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Essais Gratuits &amp; Crédits de Bienvenue
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Accélérez l&apos;activation des sous-comptes avec des périodes d&apos;évaluation sans
              friction.
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-800">Période d&apos;essai par défaut</label>
              <select className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-900">
                <option>14 jours sans carte requise (Activation maximale)</option>
                <option>30 jours avec empreinte bancaire Stripe</option>
                <option>Facturation immédiate au déploiement (Zéro essai)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-800">
                Crédits Télécoms &amp; IA offerts à la création
              </label>
              <input
                type="number"
                defaultValue={5000}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-900 font-mono"
              />
              <p className="text-[11px] text-slate-500">
                Montant injecté dans le portefeuille du sous-compte à la validation de
                l&apos;onboarding.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setNotification('Paramètres d’essais enregistrés.');
                setTimeout(() => setNotification(null), 3000);
              }}
              className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold transition"
            >
              Enregistrer
            </button>
          </div>
        </div>
      )}

      {/* CONTENU ONGLET 4 : HISTORIQUE & FACTURES STRIPE */}
      {activeTab === 'STRIPE_HISTORY' && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">
              Historique des Transactions &amp; Déversements Stripe Connect
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Versements automatiques T+2 sur le compte bancaire / mobile money de l&apos;agence.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-5">DATE</th>
                  <th className="py-3 px-4">SOUS-COMPTE</th>
                  <th className="py-3 px-4">MONTANT BRUT</th>
                  <th className="py-3 px-4">MARGE NETTE AGENCE</th>
                  <th className="py-3 px-4">STATUT STRIPE</th>
                  <th className="py-3 px-5 text-right">REÇU</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                <tr className="hover:bg-slate-50">
                  <td className="py-3 px-5 text-slate-600">18 Nov 2026</td>
                  <td className="py-3 px-4 font-sans font-bold text-slate-900">Synergie Agro CI</td>
                  <td className="py-3 px-4 text-slate-900">264 000 XOF</td>
                  <td className="py-3 px-4 font-bold text-teal-700">+211 200 XOF (80%)</td>
                  <td className="py-3 px-4 font-sans">
                    <span className="rounded bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-bold">
                      Versé T+2
                    </span>
                  </td>
                  <td className="py-3 px-5 text-right font-sans">
                    <span className="text-slate-400 hover:text-slate-800 cursor-pointer">
                      PDF ↗
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-slate-50">
                  <td className="py-3 px-5 text-slate-600">14 Nov 2026</td>
                  <td className="py-3 px-4 font-sans font-bold text-slate-900">
                    Banque de Logistique SN
                  </td>
                  <td className="py-3 px-4 text-slate-900">190 000 XOF</td>
                  <td className="py-3 px-4 font-bold text-teal-700">+152 000 XOF (80%)</td>
                  <td className="py-3 px-4 font-sans">
                    <span className="rounded bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-bold">
                      Versé T+2
                    </span>
                  </td>
                  <td className="py-3 px-5 text-right font-sans">
                    <span className="text-slate-400 hover:text-slate-800 cursor-pointer">
                      PDF ↗
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODALE 1 : TIROIR / MODAL D'ÉDITION DU FORFAIT (PRO ÉLITE / ENTERPRISE)     */}
      {/* ========================================================================= */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header de la Modale */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white font-bold text-sm">
                  <Sliders className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Modifier le forfait : {editingPlan.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Configuration financière, marges de refacturation et synchronisation Stripe
                    Connect.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Corps du Formulaire */}
            <form onSubmit={handleSavePlanEdit} className="p-6 space-y-5 overflow-y-auto flex-1">
              {/* Nom & Price ID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 text-xs">
                  <label className="font-bold text-slate-800">Nom commercial</label>
                  <input
                    type="text"
                    value={editingPlan.name}
                    onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-900 font-semibold"
                  />
                </div>
                <div className="space-y-1.5 text-xs">
                  <label className="font-bold text-slate-800">Code Stripe Price ID</label>
                  <input
                    type="text"
                    value={editingPlan.stripePriceId}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, stripePriceId: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-900 font-mono"
                  />
                </div>
              </div>

              {/* Prix Client & Coût Brut */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 text-xs">
                  <label className="font-bold text-slate-800">
                    Tarif mensuel facturé au sous-compte
                  </label>
                  <input
                    type="number"
                    value={editingPlan.monthlyPrice}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        monthlyPrice: parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-900 font-mono font-bold"
                  />
                  <p className="text-[10px] text-slate-400">En devises locales XOF</p>
                </div>

                <div className="space-y-1.5 text-xs">
                  <label className="font-bold text-slate-800">Coût brut wholesale Syncrolum</label>
                  <input
                    type="number"
                    value={editingPlan.costPrice}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        costPrice: parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-900 font-mono"
                  />
                  <p className="text-[10px] text-slate-400">Débité au 1er de chaque mois</p>
                </div>
              </div>

              {/* Calculateur de Marge en Direct */}
              <div className="rounded-xl border border-teal-200 bg-teal-50/80 p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold text-teal-800 uppercase tracking-wider">
                    Calculateur de marge nette agence en direct
                  </div>
                  <p className="text-xs text-teal-700 mt-0.5">
                    Bénéfice récurrent encaissé instantanément via Stripe Connect
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-lg font-extrabold text-teal-950 font-mono">
                    +{formatCurrency(editNetMargin)}/m
                  </div>
                  <div className="text-xs font-bold text-teal-700">
                    {editMarginPercent}% de marge nette
                  </div>
                </div>
              </div>

              {/* Snapshot injecté */}
              <div className="space-y-1.5 text-xs">
                <label className="font-bold text-slate-800">
                  Snapshot modèle injecté au déploiement
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-900 font-medium">
                    {editingPlan.snapshot}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingPlan({
                        ...editingPlan,
                        snapshot: 'Pack Clinique & BTP Multi v3.0',
                      })
                    }
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Changer
                  </button>
                </div>
              </div>

              {/* Périodicité */}
              <div className="space-y-1.5 text-xs">
                <label className="font-bold text-slate-800">
                  Périodicité de facturation autorisée
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                    <input type="radio" name="billingPeriod" defaultChecked />
                    <span>Mensuel</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                    <input type="radio" name="billingPeriod" />
                    <span>Annuel (-17% remise)</span>
                  </label>
                </div>
              </div>

              {/* Bouton de Soumission */}
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingPlan(null)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-5 py-2 text-xs font-bold transition shadow-xs"
                >
                  Enregistrer les modifications
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODALE 2 : ANALYSE D'IMPACT & SIMULATION DE RENTABILITÉ MRR/ARR            */}
      {/* ========================================================================= */}
      {showSimulationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white font-bold text-sm">
                  <BarChart3 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Analyse d&apos;Impact &amp; Simulation de Rentabilité MRR/ARR
                  </h3>
                  <p className="text-xs text-slate-500">
                    Projection dynamique basée sur les 28 sous-comptes abonnés et l&apos;élasticité
                    de conversion.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSimulationModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto">
              {/* Sélecteur de Scénario */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-700">Scénario :</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSimulationScenario('REALISTIC')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      simulationScenario === 'REALISTIC'
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Réaliste (Rétention 96.4%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimulationScenario('OPTIMISTIC')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      simulationScenario === 'OPTIMISTIC'
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Optimiste (+5 comptes/m)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimulationScenario('PRUDENT')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      simulationScenario === 'PRUDENT'
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Prudent (-1 churn)
                  </button>
                </div>
              </div>

              {/* 3 Cartes de Projection */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4">
                  <div className="text-[11px] font-bold text-teal-800 uppercase tracking-wider">
                    MRR Projeté Revente
                  </div>
                  <div className="text-xl font-extrabold text-teal-950 font-mono mt-1">
                    {simulationScenario === 'OPTIMISTIC'
                      ? '14 850 000 XOF'
                      : simulationScenario === 'PRUDENT'
                        ? '9 850 000 XOF'
                        : '10 966 000 XOF'}
                  </div>
                  <div className="text-xs text-emerald-700 font-bold mt-1">
                    +13.6% de croissance
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    ARR Global Agence
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 font-mono mt-1">
                    {simulationScenario === 'OPTIMISTIC'
                      ? '178 200 000 XOF'
                      : simulationScenario === 'PRUDENT'
                        ? '118 200 000 XOF'
                        : '131 592 000 XOF'}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Marge brute : 78.4 %</div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Marge Nette Moyenne / Compte
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 font-mono mt-1">
                    +313 000 XOF
                  </div>
                  <div className="text-xs text-teal-700 font-bold mt-1">
                    80,1% net par sous-compte
                  </div>
                </div>
              </div>

              {/* Graphique SVG 12 Mois */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs font-bold text-slate-800 mb-2">
                  Trajectoire MRR sur 12 Mois &amp; Gain de Marge Cumulée
                </div>
                <div className="h-44 w-full">
                  <svg viewBox="0 0 600 180" className="h-full w-full overflow-visible">
                    <line x1="20" y1="30" x2="580" y2="30" stroke="#E2E8F0" strokeWidth="1" />
                    <line x1="20" y1="80" x2="580" y2="80" stroke="#E2E8F0" strokeWidth="1" />
                    <line x1="20" y1="130" x2="580" y2="130" stroke="#E2E8F0" strokeWidth="1" />

                    <path
                      d="M 30 150 Q 150 140, 270 100 T 450 60 T 570 25"
                      fill="none"
                      stroke="#0D9488"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="570"
                      cy="25"
                      r="5"
                      fill="#0D9488"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />

                    <text x="30" y="165" fontSize="10" fill="#64748B" textAnchor="middle">
                      Mois 1
                    </text>
                    <text x="150" y="165" fontSize="10" fill="#64748B" textAnchor="middle">
                      Mois 3
                    </text>
                    <text x="270" y="165" fontSize="10" fill="#64748B" textAnchor="middle">
                      Mois 6
                    </text>
                    <text x="420" y="165" fontSize="10" fill="#64748B" textAnchor="middle">
                      Mois 9
                    </text>
                    <text
                      x="570"
                      y="165"
                      fontSize="10"
                      fill="#0F172A"
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      Mois 12
                    </text>
                  </svg>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setShowSimulationModal(false)}
                className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold transition shadow-xs"
              >
                Fermer la simulation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODALE 3 : QR CODE DE CHECKOUT DIRECT                                     */}
      {/* ========================================================================= */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-center space-y-4">
            <h3 className="text-sm font-bold text-slate-900">QR Code de Souscription Directe</h3>
            <p className="text-xs text-slate-500">
              Scannez ce code pour tester la page de paiement sur mobile.
            </p>
            <div className="h-44 w-44 mx-auto rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center p-3">
              {/* QR Code SVG simulé propre */}
              <svg viewBox="0 0 100 100" className="h-full w-full text-slate-900 fill-current">
                <rect x="10" y="10" width="25" height="25" fill="#0F172A" />
                <rect x="15" y="15" width="15" height="15" fill="#FFFFFF" />
                <rect x="18" y="18" width="9" height="9" fill="#0F172A" />

                <rect x="65" y="10" width="25" height="25" fill="#0F172A" />
                <rect x="70" y="15" width="15" height="15" fill="#FFFFFF" />
                <rect x="73" y="18" width="9" height="9" fill="#0F172A" />

                <rect x="10" y="65" width="25" height="25" fill="#0F172A" />
                <rect x="15" y="70" width="15" height="15" fill="#FFFFFF" />
                <rect x="18" y="73" width="9" height="9" fill="#0F172A" />

                <rect x="42" y="15" width="8" height="8" fill="#0D9488" />
                <rect x="45" y="35" width="12" height="12" fill="#0F172A" />
                <rect x="65" y="45" width="10" height="10" fill="#0D9488" />
                <rect x="40" y="65" width="15" height="8" fill="#0F172A" />
                <rect x="65" y="75" width="12" height="12" fill="#0F172A" />
              </svg>
            </div>
            <div className="text-[11px] font-mono text-slate-500 truncate">{showQrModal}</div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowQrModal(null)}
                className="w-full rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 text-xs font-semibold"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
