'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Send,
  Plus,
  Loader2,
  BarChart3,
  Download,
  Clock,
  Sparkles,
  Search,
  X,
  Play,
} from 'lucide-react';
import { BrandButton } from '@/components/brand/BrandButton';

interface CampaignStatsPayload {
  campaign?: { name?: string };
  stats: {
    deliveryRate: number;
    delivered: number;
    openRate: number;
    opened: number;
    clickRate: number;
    clicked: number;
    bounceRate: number;
    softBounces: number;
    hardBounces: number;
  };
  breakdown?: {
    total?: number;
    delivered?: number;
    opened?: number;
    clicked?: number;
    bounced?: number;
    openRate?: number;
    clickRate?: number;
  };
  recipients?: Array<{
    id: string;
    email: string;
    status: string;
    errorMessage?: string | null;
    openedAt: string | null;
    clickedAt: string | null;
  }>;
}

export interface CampaignListItem {
  id: string;
  name: string;
  subject: string;
  status: 'DRAFT' | 'SCHEDULED' | 'SENDING' | 'SENT' | 'PAUSED' | 'FAILED';
  fromName: string;
  fromEmail: string;
  deliveryMode: string;
  scheduledAt: string | null;
  sentAt: string | null;
  createdAt: string;
  stats: {
    total: number;
    delivered: number;
    opened: number;
    clicked: number;
    bounced: number;
    openRate: number;
    clickRate: number;
  };
}

export function CampaignsTab() {
  const [campaigns, setCampaigns] = useState<CampaignListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modale création
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [fromName, setFromName] = useState('Syncrolum Team');
  const [fromEmail, setFromEmail] = useState('contact@syncrolum.com');
  const [deliveryMode, setDeliveryMode] = useState<'SEND_NOW' | 'SCHEDULE' | 'BATCH_DRIP' | 'RSS'>(
    'SEND_NOW',
  );
  const [scheduledAt, setScheduledAt] = useState('');
  const [creating, setCreating] = useState(false);

  // Modale Stats & Détails
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [statsData, setStatsData] = useState<CampaignStatsPayload | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [displayPercent, setDisplayPercent] = useState(true);

  // Évaluation des risques en direct
  const [riskAssessment, setRiskAssessment] = useState<{
    score: 'LOW' | 'MEDIUM' | 'HIGH';
    alerts: string[];
    suggestions: string[];
  } | null>(null);
  const [evaluatingRisk, setEvaluatingRisk] = useState(false);

  const loadCampaigns = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/syncrolum/emails/campaigns');
      if (res.ok) {
        const data = await res.json();
        setCampaigns(data.campaigns || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  // Évaluation du risque quand le sujet change
  const handleEvaluateRisk = async () => {
    if (!subject) return;
    setEvaluatingRisk(true);
    try {
      const res = await fetch('/api/syncrolum/emails/campaigns/temp/risk-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          fromEmail,
          htmlContent:
            '<h1>Votre campagne</h1><p>Contenu principal</p><p><a href="{{unsubscribe_link}}">Se désabonner</a></p>',
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setRiskAssessment(d.assessment);
      }
    } catch {
      // Mock de repli si pas encore sauvegardé
      setRiskAssessment({
        score: subject.toUpperCase() === subject && subject.length > 5 ? 'MEDIUM' : 'LOW',
        alerts:
          subject.toUpperCase() === subject && subject.length > 5
            ? ['Objet tout en majuscules']
            : [],
        suggestions: ['Assurez-vous d’inclure le tag de désabonnement.'],
      });
    } finally {
      setEvaluatingRisk(false);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !subject) return;
    setCreating(true);
    try {
      const res = await fetch('/api/syncrolum/emails/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          subject,
          fromName,
          fromEmail,
          deliveryMode,
          scheduledAt:
            deliveryMode === 'SCHEDULE' && scheduledAt
              ? new Date(scheduledAt).toISOString()
              : undefined,
          editorMode: 'DESIGN',
          htmlContent: `<h2>${subject}</h2><p>Bonjour {{contact.first_name}}, découvrez nos nouveautés.</p><hr><p><small><a href="{{unsubscribe_link}}">Se désabonner</a></small></p>`,
        }),
      });

      if (res.ok) {
        setIsCreateOpen(false);
        setName('');
        setSubject('');
        setScheduledAt('');
        void loadCampaigns();
      }
    } finally {
      setCreating(false);
    }
  };

  const handleOpenStats = async (id: string) => {
    setSelectedCampaignId(id);
    setLoadingStats(true);
    try {
      const res = await fetch(`/api/syncrolum/emails/campaigns/${id}/stats`);
      if (res.ok) {
        const d = await res.json();
        setStatsData(d);
      }
    } finally {
      setLoadingStats(false);
    }
  };

  const handleSendNow = async (id: string) => {
    if (
      !confirm(
        'Êtes-vous sûr de vouloir lancer l’envoi immédiat de cette campagne à votre audience ?',
      )
    )
      return;
    try {
      await fetch(`/api/syncrolum/emails/campaigns/${id}/send`, { method: 'POST' });
      alert('Envoi de la campagne initié avec succès !');
      void loadCampaigns();
    } catch {
      alert('Erreur lors du déclenchement de l’envoi');
    }
  };

  const filteredCampaigns = campaigns.filter((c) => {
    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    const matchesQuery =
      !searchQuery.trim() ||
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.subject.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="space-y-6">
      {/* En-tête de section avec filtres et bouton création */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {['ALL', 'DRAFT', 'SCHEDULED', 'SENDING', 'SENT'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-[10px] text-xs font-semibold transition cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#0E1512] text-[#1FD67A] border border-[#0E1512] shadow-xs'
                  : 'bg-white text-[#6E7A74] border border-[#E3DDD2] hover:text-[#0E1512] hover:bg-[#FAF8F4]'
              }`}
            >
              {st === 'ALL'
                ? 'Toutes les campagnes'
                : st === 'DRAFT'
                  ? 'Brouillons'
                  : st === 'SCHEDULED'
                    ? 'Planifiées'
                    : st === 'SENDING'
                      ? 'En cours'
                      : 'Envoyées'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6E7A74]" />
            <input
              type="text"
              placeholder="Rechercher une campagne..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 rounded-[10px] text-xs border border-[#E3DDD2] bg-[#FAF8F4] text-[#0E1512] focus:bg-white focus:outline-none focus:border-[#1FD67A] w-56 font-medium"
            />
          </div>

          <BrandButton
            variant="primary"
            size="sm"
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Créer une campagne</span>
          </BrandButton>
        </div>
      </div>

      {/* Liste des campagnes */}
      {loading ? (
        <div className="bg-white p-16 rounded-[16px] border border-[#E3DDD2] text-center text-[#6E7A74] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
          <Loader2 className="w-6 h-6 animate-spin text-[#0E1512] mx-auto mb-2" />
          Chargement de vos campagnes...
        </div>
      ) : filteredCampaigns.length === 0 ? (
        <div className="bg-white p-16 rounded-[16px] border border-[#E3DDD2] text-center shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
          <Send className="w-10 h-10 text-[#6E7A74]/50 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#0E1512]">Aucune campagne trouvée</h3>
          <p className="text-xs text-[#6E7A74] mt-1 max-w-sm mx-auto">
            Créez votre première campagne marketing pour envoyer des emails ciblés à vos contacts.
          </p>
          <div className="mt-4 flex justify-center">
            <BrandButton
              variant="primary"
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              className="flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> <span>Créer une campagne</span>
            </BrandButton>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-[16px] border border-[#E3DDD2] overflow-hidden shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] divide-y divide-[#E3DDD2]">
          {filteredCampaigns.map((camp) => (
            <div
              key={camp.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                      camp.status === 'SENT'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : camp.status === 'SENDING'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200 animate-pulse'
                          : camp.status === 'SCHEDULED'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {camp.status}
                  </span>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {camp.sentAt
                      ? `Envoyée le ${new Date(camp.sentAt).toLocaleDateString('fr-FR')}`
                      : camp.scheduledAt
                        ? `Prévue le ${new Date(camp.scheduledAt).toLocaleString('fr-FR')}`
                        : `Créée le ${new Date(camp.createdAt).toLocaleDateString('fr-FR')}`}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-slate-900 truncate">{camp.name}</h4>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  <span className="font-semibold text-slate-700">Objet :</span> {camp.subject}
                </p>
              </div>

              {/* Statistiques clés de la campagne */}
              <div className="flex items-center gap-6 text-xs text-slate-600 shrink-0">
                <div className="text-center">
                  <span className="block font-black text-slate-900 text-sm">
                    {camp.stats.total}
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">
                    Destinataires
                  </span>
                </div>
                <div className="text-center">
                  <span className="block font-black text-emerald-600 text-sm">
                    {camp.stats.openRate}%
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">
                    Ouvertures
                  </span>
                </div>
                <div className="text-center">
                  <span className="block font-black text-sky-600 text-sm">
                    {camp.stats.clickRate}%
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Clics</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleOpenStats(camp.id)}
                  className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition cursor-pointer"
                  title="Voir les statistiques & rapports"
                >
                  <BarChart3 className="w-4 h-4" />
                </button>

                {camp.status === 'DRAFT' && (
                  <button
                    onClick={() => handleSendNow(camp.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" /> Envoyer
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modale Création Campagne */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Send className="w-4 h-4 text-teal-600" /> + Nouvelle Campagne Email
              </h3>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Nom interne de la campagne *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex : Newsletter Mars 2026 — Offre Flash"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 block">
                    Objet de l&apos;email (Subject) *
                  </label>
                  <button
                    type="button"
                    onClick={handleEvaluateRisk}
                    disabled={evaluatingRisk || !subject}
                    className="text-[11px] font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    {evaluatingRisk ? 'Analyse...' : 'Évaluer le risque IA'}
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Ex : [Exclusif] Vos nouvelles opportunités de croissance"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
                />
              </div>

              {/* Résultat Évaluation des risques */}
              {riskAssessment && (
                <div
                  className={`p-3 rounded-xl border text-xs ${
                    riskAssessment.score === 'LOW'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : riskAssessment.score === 'MEDIUM'
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>Score de Risque Délivrabilité : {riskAssessment.score}</span>
                    <span className="text-[10px] uppercase">
                      {riskAssessment.score === 'LOW'
                        ? 'Délivrabilité Optimale'
                        : 'Risque de filtre Spam'}
                    </span>
                  </div>
                  {riskAssessment.alerts.length > 0 && (
                    <ul className="list-disc list-inside mt-1 space-y-0.5 text-[11px]">
                      {riskAssessment.alerts.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Nom d&apos;expéditeur
                  </label>
                  <input
                    type="text"
                    value={fromName}
                    onChange={(e) => setFromName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Email d&apos;expéditeur
                  </label>
                  <input
                    type="email"
                    value={fromEmail}
                    onChange={(e) => setFromEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Mode d&apos;envoi</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'SEND_NOW', label: 'Immédiat (Send Now)' },
                    { id: 'SCHEDULE', label: 'Planifié (Schedule)' },
                    { id: 'BATCH_DRIP', label: 'Goutte-à-goutte (Batch)' },
                    { id: 'RSS', label: 'Flux RSS Automatique' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setDeliveryMode(m.id as 'SEND_NOW' | 'SCHEDULE' | 'BATCH_DRIP' | 'RSS')
                      }
                      className={`p-2.5 rounded-xl border text-left font-semibold transition cursor-pointer ${
                        deliveryMode === m.id
                          ? 'border-teal-600 bg-teal-50 text-teal-700'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {deliveryMode === 'SCHEDULE' && (
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Date et heure d&apos;envoi *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Créer la campagne</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modale Statistiques & Export CSV */}
      {selectedCampaignId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Rapports & Statistiques : {statsData?.campaign?.name || 'Campagne'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Analyse en temps réel de la délivrabilité et des interactions.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`/api/syncrolum/emails/campaigns/${selectedCampaignId}/stats?export=csv`}
                  download
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 transition"
                >
                  <Download className="w-3.5 h-3.5" /> Exporter CSV
                </a>
                <button
                  onClick={() => {
                    setSelectedCampaignId(null);
                    setStatsData(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {loadingStats ? (
              <div className="py-12 text-center text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin text-teal-600 mx-auto mb-2" />
                Calcul des statistiques en direct...
              </div>
            ) : statsData ? (
              <div className="space-y-6">
                {/* 4 KPIs de campagne avec bascule % / Chiffres */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-400">
                    Performances Globales
                  </span>
                  <button
                    onClick={() => setDisplayPercent(!displayPercent)}
                    className="text-xs font-semibold text-teal-600 hover:underline cursor-pointer"
                  >
                    Bascule : {displayPercent ? 'Pourcentages (%)' : 'Chiffres absolus'}
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-3 text-center">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[11px] font-semibold text-slate-500 block">Délivrés</span>
                    <span className="text-xl font-black text-slate-900 mt-1 block">
                      {displayPercent
                        ? `${statsData.stats.deliveryRate}%`
                        : statsData.stats.delivered}
                    </span>
                  </div>
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                    <span className="text-[11px] font-semibold text-emerald-700 block">
                      Ouvertures
                    </span>
                    <span className="text-xl font-black text-emerald-800 mt-1 block">
                      {displayPercent ? `${statsData.stats.openRate}%` : statsData.stats.opened}
                    </span>
                  </div>
                  <div className="p-4 rounded-xl bg-sky-50 border border-sky-100">
                    <span className="text-[11px] font-semibold text-sky-700 block">Clics</span>
                    <span className="text-xl font-black text-sky-800 mt-1 block">
                      {displayPercent ? `${statsData.stats.clickRate}%` : statsData.stats.clicked}
                    </span>
                  </div>
                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-100">
                    <span className="text-[11px] font-semibold text-rose-700 block">Rebonds</span>
                    <span className="text-xl font-black text-rose-800 mt-1 block">
                      {displayPercent
                        ? `${statsData.stats.bounceRate}%`
                        : statsData.stats.softBounces + statsData.stats.hardBounces}
                    </span>
                  </div>
                </div>

                {/* Liste des destinataires récents avec erreurs éventuelles */}
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">
                    Journal des 100 derniers destinataires
                  </h4>
                  <div className="max-h-56 overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-100 text-xs">
                    {statsData.recipients?.map((r) => (
                      <div key={r.id} className="p-2.5 flex items-center justify-between">
                        <span className="font-medium text-slate-800 truncate">{r.email}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          {r.errorMessage && (
                            <span className="text-[10px] text-rose-600 bg-rose-50 px-2 py-0.5 rounded font-mono truncate max-w-xs">
                              {r.errorMessage}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              r.status === 'DELIVERED' ||
                              r.status === 'OPENED' ||
                              r.status === 'CLICKED'
                                ? 'bg-emerald-50 text-emerald-700'
                                : r.status === 'QUEUED'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {r.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
