'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Handshake,
  Plus,
  Trash2,
  Copy,
  Check,
  Loader2,
  DollarSign,
  Users as UsersIcon,
  Power,
  CreditCard,
  Smartphone,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Megaphone,
  CheckCircle2,
  AlertCircle,
  FileText,
  Search,
  ExternalLink,
  X,
  Share2,
} from 'lucide-react';

interface CampaignItem {
  id: string;
  name: string;
  gateway: 'BICTORYS' | 'STRIPE';
  commissionType: 'PERCENT' | 'FIXED_XOF';
  commissionValue: number;
  cookieDays: number;
  payoutDelayDays: number;
  status: 'ACTIVE' | 'PAUSED';
  _count?: { affiliates: number };
  createdAt: string;
}

interface AffiliateItem {
  id: string;
  campaignId: string;
  name: string;
  email: string;
  referralCode: string;
  status: 'ACTIVE' | 'PENDING' | 'SUSPENDED';
  campaign?: {
    id: string;
    name: string;
    commissionType: 'PERCENT' | 'FIXED_XOF';
    commissionValue: number;
    gateway: string;
  };
  _count?: { payouts: number };
  createdAt: string;
}

interface PayoutItem {
  id: string;
  affiliateId: string;
  amountXof: number;
  status: 'PENDING' | 'PAID' | 'CANCELLED';
  paidAt?: string | null;
  affiliate: {
    id: string;
    name: string;
    email: string;
    referralCode: string;
  };
  createdAt: string;
}

type TabKey = 'DASHBOARD' | 'CAMPAIGNS' | 'AFFILIATES' | 'PAYOUTS' | 'MEDIA' | 'SETTINGS';

export function AffiliatesView() {
  const [activeTab, setActiveTab] = useState<TabKey>('DASHBOARD');
  const [loading, setLoading] = useState(true);

  // Data
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [affiliates, setAffiliates] = useState<AffiliateItem[]>([]);
  const [payouts, setPayouts] = useState<PayoutItem[]>([]);

  // Modales
  const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
  const [campName, setCampName] = useState('');
  const [campGateway, setCampGateway] = useState<'BICTORYS' | 'STRIPE'>('BICTORYS');
  const [campCommType, setCampCommType] = useState<'PERCENT' | 'FIXED_XOF'>('PERCENT');
  const [campCommValue, setCampCommValue] = useState(20);
  const [campCookieDays, setCampCookieDays] = useState(30);
  const [savingCampaign, setSavingCampaign] = useState(false);

  const [isAffiliateModalOpen, setIsAffiliateModalOpen] = useState(false);
  const [affName, setAffName] = useState('');
  const [affEmail, setAffEmail] = useState('');
  const [affCampaignId, setAffCampaignId] = useState('');
  const [affCode, setAffCode] = useState('');
  const [savingAffiliate, setSavingAffiliate] = useState(false);

  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
  const [payoutAffId, setPayoutAffId] = useState('');
  const [payoutAmount, setPayoutAmount] = useState(10000);
  const [savingPayout, setSavingPayout] = useState(false);

  // FAQ Drawer
  const [isFaqOpen, setIsFaqOpen] = useState(false);

  // Copied indicator
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [cRes, aRes, pRes] = await Promise.all([
        fetch('/api/syncrolum/marketing/affiliates/campaigns'),
        fetch('/api/syncrolum/marketing/affiliates/members'),
        fetch('/api/syncrolum/marketing/affiliates/payouts'),
      ]);
      if (cRes.ok) {
        const cData = await cRes.json();
        setCampaigns(cData.items || []);
      }
      if (aRes.ok) {
        const aData = await aRes.json();
        setAffiliates(aData.items || []);
      }
      if (pRes.ok) {
        const pData = await pRes.json();
        setPayouts(pData.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      /* ignore */
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campName.trim()) return;
    setSavingCampaign(true);
    try {
      const res = await fetch('/api/syncrolum/marketing/affiliates/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: campName,
          gateway: campGateway,
          commissionType: campCommType,
          commissionValue: Number(campCommValue),
          cookieDays: Number(campCookieDays),
        }),
      });
      if (res.ok) {
        setIsCampaignModalOpen(false);
        setCampName('');
        void loadData();
      }
    } finally {
      setSavingCampaign(false);
    }
  };

  const handleCreateAffiliate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!affName.trim() || !affEmail.trim() || !affCampaignId) return;
    setSavingAffiliate(true);
    try {
      const res = await fetch('/api/syncrolum/marketing/affiliates/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: affName,
          email: affEmail,
          campaignId: affCampaignId,
          referralCode: affCode.trim() || undefined,
        }),
      });
      if (res.ok) {
        setIsAffiliateModalOpen(false);
        setAffName('');
        setAffEmail('');
        setAffCode('');
        void loadData();
      }
    } finally {
      setSavingAffiliate(false);
    }
  };

  const handleCreatePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutAffId || payoutAmount <= 0) return;
    setSavingPayout(true);
    try {
      const res = await fetch('/api/syncrolum/marketing/affiliates/payouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          affiliateId: payoutAffId,
          amountXof: Number(payoutAmount),
        }),
      });
      if (res.ok) {
        setIsPayoutModalOpen(false);
        void loadData();
      }
    } finally {
      setSavingPayout(false);
    }
  };

  const handleMarkPayoutPaid = async (payoutId: string) => {
    try {
      const res = await fetch(`/api/syncrolum/marketing/affiliates/payouts/${payoutId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'PAID' }),
      });
      if (res.ok) {
        setPayouts((prev) =>
          prev.map((p) =>
            p.id === payoutId ? { ...p, status: 'PAID', paidAt: new Date().toISOString() } : p,
          ),
        );
      }
    } catch {
      alert('Erreur lors de la mise à jour du versement');
    }
  };

  // Metrics
  const totalPaidXof = payouts
    .filter((p) => p.status === 'PAID')
    .reduce((sum, p) => sum + p.amountXof, 0);

  const totalPendingXof = payouts
    .filter((p) => p.status === 'PENDING')
    .reduce((sum, p) => sum + p.amountXof, 0);

  return (
    <div className="space-y-6">
      {/* En-tête avec Badges Passerelles */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
              <Handshake className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">
              Programme d&apos;Affiliation & Partenaires
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Transformez vos clients et ambassadeurs en force de vente. Suivi multi-canaux,
            commissions automatisées et paiements instantanés.
          </p>
        </div>

        {/* Badges Bictorys & Stripe */}
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shadow-xs">
            <Smartphone className="w-4 h-4 text-emerald-600" />
            <span>Bictorys Mobile Money</span>
            <span className="text-[10px] bg-emerald-200/70 px-1.5 py-0.2 rounded font-mono">
              Orange / Wave / MTN
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold shadow-xs">
            <CreditCard className="w-4 h-4 text-sky-600" />
            <span>Stripe Connect</span>
          </div>
        </div>
      </div>

      {/* Navigation 6 Onglets */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 pb-2">
        {(
          [
            { key: 'DASHBOARD', label: "Vue d'ensemble" },
            { key: 'CAMPAIGNS', label: `Campagnes (${campaigns.length})` },
            { key: 'AFFILIATES', label: `Affiliés (${affiliates.length})` },
            { key: 'PAYOUTS', label: `Versements (${payouts.length})` },
            { key: 'MEDIA', label: 'Kit Média & Bannières' },
            { key: 'SETTINGS', label: 'Paramètres' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === tab.key
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* CONTENU ONGLETS */}

      {/* 1. DASHBOARD */}
      {activeTab === 'DASHBOARD' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Cartes Métriques */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-xs font-medium text-slate-500 mb-1">Affiliés inscrits</div>
              <div className="text-2xl font-bold text-slate-900">{affiliates.length}</div>
              <div className="text-[11px] text-teal-700 font-medium mt-1">
                {campaigns.length} campagne(s) active(s)
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-xs font-medium text-slate-500 mb-1">Commissions en attente</div>
              <div className="text-2xl font-bold text-amber-600">
                {totalPendingXof.toLocaleString('fr-FR')} XOF
              </div>
              <div className="text-[11px] text-slate-400 mt-1">À valider sous 14 jours</div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-xs font-medium text-slate-500 mb-1">Commissions payées</div>
              <div className="text-2xl font-bold text-emerald-600">
                {totalPaidXof.toLocaleString('fr-FR')} XOF
              </div>
              <div className="text-[11px] text-emerald-700 font-medium mt-1">Mobile Money & CB</div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-xs font-medium text-slate-500 mb-1">
                Durée Cookie Attribution
              </div>
              <div className="text-2xl font-bold text-teal-700">30 jours</div>
              <div className="text-[11px] text-slate-400 mt-1">Dernier clic prioritaire</div>
            </div>
          </div>

          {/* Tiroir FAQ Rétractable */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <button
              onClick={() => setIsFaqOpen((v) => !v)}
              className="w-full p-4 text-left font-bold text-sm text-slate-800 flex items-center justify-between hover:bg-slate-50 transition cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-teal-600" />
                <span>Guide & Fonctionnement du Programme d&apos;Affiliation Syncrolum</span>
              </div>
              {isFaqOpen ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {isFaqOpen && (
              <div className="p-5 pt-0 border-t border-slate-100 text-xs text-slate-600 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3">
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1">
                    <h4 className="font-bold text-slate-900">1. Suivi & Cookie 30 Jours</h4>
                    <p className="text-slate-500 text-[11px]">
                      Chaque affilié dispose d&apos;un lien personnalisé (ex:{' '}
                      <code className="text-teal-700">/ref/ambassadeur</code>). Le cookie reste
                      actif 30 jours pour garantir l&apos;attribution de la vente même si
                      l&apos;achat intervient plus tard.
                    </p>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1">
                    <h4 className="font-bold text-slate-900">2. Rétention de Sécurité (14j)</h4>
                    <p className="text-slate-500 text-[11px]">
                      Pour couvrir d&apos;éventuelles annulations ou demandes de remboursement, les
                      gains sont placés en attente pendant 14 jours avant d&apos;être éligibles au
                      versement automatique.
                    </p>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1">
                    <h4 className="font-bold text-slate-900">3. Paiements Mobile Money Bictorys</h4>
                    <p className="text-slate-500 text-[11px]">
                      Vos affiliés en Afrique de l&apos;Ouest peuvent renseigner leur numéro Orange
                      Money, MTN MoMo ou Wave. Les versements s&apos;effectuent directement en XOF
                      sans frais de conversion bancaire.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. CAMPAGNES */}
      {activeTab === 'CAMPAIGNS' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Définissez les règles de rémunération, les pourcentages et les canaux de paiement par
              offre.
            </p>
            <button
              onClick={() => setIsCampaignModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Nouvelle campagne</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Campagne</th>
                  <th className="py-3 px-4">Passerelle</th>
                  <th className="py-3 px-4">Rémunération</th>
                  <th className="py-3 px-4">Cookie</th>
                  <th className="py-3 px-4">Affiliés</th>
                  <th className="py-3 px-4 text-right">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Aucune campagne d&apos;affiliation. Cliquez sur &quot;Nouvelle campagne&quot;
                      pour démarrer.
                    </td>
                  </tr>
                ) : (
                  campaigns.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4 font-bold text-slate-900">{c.name}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            c.gateway === 'BICTORYS'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-sky-50 text-sky-700 border border-sky-200'
                          }`}
                        >
                          {c.gateway === 'BICTORYS' ? 'Mobile Money (Bictorys)' : 'Stripe Connect'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-teal-700">
                        {c.commissionType === 'PERCENT'
                          ? `${c.commissionValue}% sur chaque vente`
                          : `${c.commissionValue.toLocaleString('fr-FR')} XOF fixe`}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{c.cookieDays} jours</td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {c._count?.affiliates || 0} membres
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. AFFILIÉS */}
      {activeTab === 'AFFILIATES' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Liste de vos partenaires, ambassadeurs et apporteurs d&apos;affaires.
            </p>
            <button
              onClick={() => {
                if (campaigns.length === 0 || !campaigns[0]) {
                  alert('Veuillez créer d’abord une campagne d’affiliation.');
                  return;
                }
                setAffCampaignId(campaigns[0].id);
                setIsAffiliateModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Inscrire un affilié</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Affilié & Email</th>
                  <th className="py-3 px-4">Campagne</th>
                  <th className="py-3 px-4">Lien de Parrainage</th>
                  <th className="py-3 px-4 text-center">Versements</th>
                  <th className="py-3 px-4 text-right">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {affiliates.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Aucun affilié inscrit. Partagez votre programme ou invitez vos premiers
                      partenaires.
                    </td>
                  </tr>
                ) : (
                  affiliates.map((a) => {
                    const refLink = `${origin}/ref/${a.referralCode}`;
                    return (
                      <tr key={a.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{a.name}</div>
                          <div className="text-[11px] text-slate-400">{a.email}</div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {a.campaign?.name || 'Standard'}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 text-[11px]">
                              {refLink}
                            </span>
                            <button
                              onClick={() => copyToClipboard(refLink, `aff-${a.id}`)}
                              className="text-slate-400 hover:text-teal-700 p-0.5 transition cursor-pointer"
                              title="Copier le lien"
                            >
                              {copiedId === `aff-${a.id}` ? (
                                <Check className="w-3.5 h-3.5 text-teal-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center text-slate-600">
                          {a._count?.payouts || 0}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {a.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. PAYOUTS */}
      {activeTab === 'PAYOUTS' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Historique des demandes de versements et paiements Mobile Money / Cartes.
            </p>
            <button
              onClick={() => {
                if (affiliates.length === 0 || !affiliates[0]) {
                  alert('Veuillez inscrire un affilié d’abord.');
                  return;
                }
                setPayoutAffId(affiliates[0].id);
                setIsPayoutModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Nouveau versement</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Affilié</th>
                  <th className="py-3 px-4">Montant</th>
                  <th className="py-3 px-4">Date de demande</th>
                  <th className="py-3 px-4 text-center">Statut</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {payouts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Aucun versement enregistré.
                    </td>
                  </tr>
                ) : (
                  payouts.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{p.affiliate?.name}</div>
                        <div className="text-[11px] text-slate-400">{p.affiliate?.email}</div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {p.amountXof.toLocaleString('fr-FR')} XOF
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {new Date(p.createdAt).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.status === 'PAID'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {p.status === 'PAID' ? 'Payé' : 'En attente'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {p.status === 'PENDING' ? (
                          <button
                            onClick={() => handleMarkPayoutPaid(p.id)}
                            className="px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                          >
                            Marquer comme payé
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            Payé le{' '}
                            {p.paidAt ? new Date(p.paidAt).toLocaleDateString('fr-FR') : '-'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. MEDIA & BANNIÈRES */}
      {activeTab === 'MEDIA' && (
        <div className="space-y-4 animate-in fade-in">
          <p className="text-xs text-slate-500">
            Mettez à disposition de vos partenaires des visuels promotionnels et des textes prêts à
            être partagés.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Share2 className="w-4 h-4 text-teal-600" />
                <span>Textes types pour WhatsApp & Réseaux Sociaux</span>
              </h3>
              <p className="text-xs text-slate-600">
                Message recommandé pour inviter ses contacts professionnels :
              </p>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 font-mono text-xs text-slate-700 whitespace-pre-wrap">
                {`Salut ! Si tu cherches un outil complet pour automatiser tes ventes, tes emails et tes rendez-vous avec Mobile Money, j'utilise Syncrolum : {{referral_url}}. Teste-le gratuitement !`}
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-teal-600" />
                <span>Bannières & Visuels Promotionnels</span>
              </h3>
              <p className="text-xs text-slate-600">
                Formats téléchargeables pour blogs et newsletters :
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-center font-bold text-slate-700">
                  Format Carré 1080x1080 (Instagram / WhatsApp)
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-center font-bold text-slate-700">
                  Bannière Horizontale 728x90 (Site Web / Blog)
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. SETTINGS */}
      {activeTab === 'SETTINGS' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 max-w-xl animate-in fade-in">
          <h3 className="text-sm font-bold text-slate-900">
            Paramètres du programme d&apos;affiliation
          </h3>
          <div className="space-y-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Seuil minimum de versement
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  defaultValue={10000}
                  className="px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-bold"
                />
                <span className="text-slate-500 font-bold">XOF</span>
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Passerelle de versement par défaut
              </label>
              <select className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white">
                <option value="BICTORYS">Bictorys (Orange Money / Wave / MTN MoMo)</option>
                <option value="STRIPE">Stripe Connect (Virement Bancaire International)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Modale Création Campagne */}
      {isCampaignModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Nouvelle Campagne d&apos;Affiliation
              </h3>
              <button
                onClick={() => setIsCampaignModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nom de la campagne *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Lancement Formation E-commerce"
                  value={campName}
                  onChange={(e) => setCampName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Passerelle de paiement
                  </label>
                  <select
                    value={campGateway}
                    onChange={(e) => setCampGateway(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                  >
                    <option value="BICTORYS">Bictorys (Mobile Money)</option>
                    <option value="STRIPE">Stripe Connect</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Durée Cookie (jours)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={campCookieDays}
                    onChange={(e) => setCampCookieDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Type de commission</label>
                  <select
                    value={campCommType}
                    onChange={(e) => setCampCommType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                  >
                    <option value="PERCENT">Pourcentage (%)</option>
                    <option value="FIXED_XOF">Montant fixe (XOF)</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {campCommType === 'PERCENT' ? 'Pourcentage (%)' : 'Montant (XOF)'} *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={campCommValue}
                    onChange={(e) => setCampCommValue(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-bold"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCampaignModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingCampaign}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {savingCampaign && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Créer la campagne</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modale Inscription Affilié */}
      {isAffiliateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Inscrire un partenaire affilié</h3>
              <button
                onClick={() => setIsAffiliateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAffiliate} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Campagne de rattachement *
                </label>
                <select
                  value={affCampaignId}
                  onChange={(e) => setAffCampaignId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                >
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.commissionValue}
                      {c.commissionType === 'PERCENT' ? '%' : ' XOF'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Nom complet du partenaire *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Jean Kouassi"
                  value={affName}
                  onChange={(e) => setAffName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Email *</label>
                <input
                  type="email"
                  required
                  placeholder="jean@example.com"
                  value={affEmail}
                  onChange={(e) => setAffEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Code de parrainage personnalisé (optionnel)
                </label>
                <input
                  type="text"
                  placeholder="Ex: jeank20"
                  value={affCode}
                  onChange={(e) =>
                    setAffCode(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono text-xs"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Si vide, un code sécurisé unique de 8 caractères sera généré.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAffiliateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingAffiliate}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {savingAffiliate && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Inscrire l&apos;affilié</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modale Nouveau Versement */}
      {isPayoutModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Enregistrer un versement</h3>
              <button
                onClick={() => setIsPayoutModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePayout} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Affilié bénéficiaire *
                </label>
                <select
                  value={payoutAffId}
                  onChange={(e) => setPayoutAffId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                >
                  {affiliates.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Montant à verser (XOF) *
                </label>
                <input
                  type="number"
                  min="500"
                  step="500"
                  required
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-bold"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsPayoutModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingPayout}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {savingPayout && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Créer le versement</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
