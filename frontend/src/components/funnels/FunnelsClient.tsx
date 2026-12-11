'use client';

import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { api } from '@/lib/api';
import {
  GitBranch,
  Plus,
  Search,
  Eye,
  ShoppingBag,
  DollarSign,
  Layers,
  Sparkles,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  X,
  ArrowRight,
} from 'lucide-react';
import type { FunnelType, FunnelTemplate } from '@/lib/syncrolum/funnels/funnel-templates';

export interface FunnelListItem {
  id: string;
  name: string;
  slug: string;
  type: string;
  status: string;
  stepsCount: number;
  totalViews: number;
  totalPurchases: number;
  totalRevenueXof: number;
  conversionRate: number;
  createdAt: string;
  updatedAt: string;
}

export interface FunnelGlobalKpis {
  totalFunnels: number;
  totalViews: number;
  totalPurchases: number;
  totalRevenueXof: number;
  avgConversionRate: number;
}

interface FunnelsClientProps {
  initialFunnels: FunnelListItem[];
  orgSlug: string;
  orgName: string;
  kpis: FunnelGlobalKpis;
  templates: Record<FunnelType, FunnelTemplate>;
}

export function FunnelsClient({
  initialFunnels,
  orgSlug,
  orgName: _orgName,
  kpis,
  templates,
}: FunnelsClientProps) {
  const router = useRouter();
  const [funnels, setFunnels] = useState<FunnelListItem[]>(
    Array.isArray(initialFunnels) ? initialFunnels : [],
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createMode, setCreateMode] = useState<'TEMPLATE' | 'BLANK'>('TEMPLATE');
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<FunnelType>('UPSELL_DOWNSELL');
  const [blankName, setBlankName] = useState('');
  const [blankSlug, setBlankSlug] = useState('');
  const [blankType, setBlankType] = useState<FunnelType>('LEAD_GEN');
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Link copy toast
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyLink = (funnelSlug: string, funnelId: string) => {
    const url = `${window.location.origin}/f/${orgSlug}/${funnelSlug}`;
    navigator.clipboard.writeText(url);
    setCopiedId(funnelId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCreateFunnel = async () => {
    setCreating(true);
    setErrorMsg(null);

    try {
      const payload =
        createMode === 'TEMPLATE'
          ? {
              templateKey: selectedTemplateKey,
              name: templates[selectedTemplateKey]?.name || 'Nouveau Tunnel de Vente',
              type: selectedTemplateKey,
              useTemplate: true,
            }
          : {
              name: blankName.trim(),
              slug: blankSlug
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9-]/g, '-'),
              type: blankType,
              useTemplate: false,
            };

      const data = await api<{ ok: boolean; funnel: { id: string } }>('/api/syncrolum/funnels', {
        method: 'POST',
        body: payload,
      });

      setIsCreateModalOpen(false);
      router.push(`/app/funnels/${data.funnel.id}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Une erreur est survenue');
      setCreating(false);
    }
  };

  const handleDeleteFunnel = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Êtes-vous sûr de vouloir supprimer définitivement ce tunnel ?')) return;

    try {
      await api(`/api/syncrolum/funnels/${id}`, {
        method: 'DELETE',
      });
      setFunnels((prev) => prev.filter((f) => f.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur de suppression');
    }
  };

  // Filtered funnels
  const filteredFunnels = (Array.isArray(funnels) ? funnels : []).filter((f) => {
    if (!f) return false;
    const matchesSearch =
      (f.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.slug || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === 'ALL' || f.type === typeFilter;
    const matchesStatus = statusFilter === 'ALL' || f.status === statusFilter;
    return matchesSearch && matchesType && matchesStatus;
  });

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-teal-50 text-teal-700">
              <GitBranch className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Tunnels de vente</h1>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Orchestrez vos parcours de conversion MLM & digitaux : Capture, Vente, Order Bumps et
            Upsells Mobile Money.
          </p>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-lg shadow-teal-600/25 transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nouveau tunnel</span>
        </button>
      </div>

      {/* Global KPIs Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Tunnels Actifs</span>
            <Layers className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{kpis.totalFunnels}</div>
          <span className="text-xs text-slate-500 mt-1 block">Séquences déployées</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Trafic Total</span>
            <Eye className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {kpis.totalViews.toLocaleString('fr-FR')}
          </div>
          <span className="text-xs text-sky-600 font-semibold mt-1 block">Visiteurs uniques</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Conversions</span>
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {kpis.totalPurchases.toLocaleString('fr-FR')}
          </div>
          <span className="text-xs text-emerald-600 font-semibold mt-1 block">
            {kpis.avgConversionRate.toFixed(1)}% taux moyen
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Revenu Généré</span>
            <DollarSign className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {kpis.totalRevenueXof.toLocaleString('fr-FR')}{' '}
            <span className="text-sm font-bold text-slate-500">XOF</span>
          </div>
          <span className="text-xs text-amber-600 font-semibold mt-1 block">
            Mobile Money & Cartes
          </span>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Rechercher par nom ou slug..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-900"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="ALL">Tous les types de tunnels</option>
            <option value="UPSELL_DOWNSELL">Upsell / Downsell (Mobile Money)</option>
            <option value="SALES">Vente Directe</option>
            <option value="LEAD_GEN">Capture de Leads</option>
            <option value="LEAD_MAGNET">Lead Magnet (PDF)</option>
            <option value="WEBINAR">Webinaire & Masterclass</option>
            <option value="COURSE_LAUNCH">Lancement de Formation</option>
            <option value="BOOKING">Prise de RDV / Appel</option>
            <option value="AFFILIATE">Tunnel Affiliation</option>
            <option value="SUBSCRIPTION">Abonnement Récurrent</option>
            <option value="RETENTION">Fidélisation VIP</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="PUBLISHED">Publiés</option>
            <option value="DRAFT">Brouillons</option>
          </select>
        </div>
      </div>

      {/* Funnels Grid */}
      {filteredFunnels.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center max-w-lg mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-4">
            <GitBranch className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Aucun tunnel de vente trouvé</h3>
          <p className="text-sm text-slate-500 mt-1 mb-6">
            Démarrez avec l&apos;un des 10 templates pré-configurés pour capturer des prospects ou
            vendre en Mobile Money.
          </p>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Choisir un template (1 clic)</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredFunnels.map((funnel) => {
            const publicUrl = `/f/${orgSlug}/${funnel.slug}`;
            return (
              <div
                key={funnel.id}
                onClick={() => router.push(`/app/funnels/${funnel.id}`)}
                className="group bg-white rounded-2xl border border-slate-200/90 hover:border-teal-400 p-5 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        funnel.status === 'PUBLISHED'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {funnel.status === 'PUBLISHED' ? 'Publié' : 'Brouillon'}
                    </span>

                    <span className="text-xs text-slate-500 font-medium">
                      {funnel.stepsCount} {funnel.stepsCount > 1 ? 'étapes' : 'étape'}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 group-hover:text-teal-600 transition-colors line-clamp-1">
                    {funnel.name}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">/{funnel.slug}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <div className="grid grid-cols-3 gap-2 text-center mb-4">
                    <div className="bg-slate-50 p-2 rounded-xl">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">
                        Vues
                      </span>
                      <span className="text-sm font-extrabold text-slate-800">
                        {funnel.totalViews.toLocaleString('fr-FR')}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-2 rounded-xl">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">
                        Conv.
                      </span>
                      <span className="text-sm font-extrabold text-emerald-600">
                        {funnel.conversionRate.toFixed(1)}%
                      </span>
                    </div>

                    <div className="bg-slate-50 p-2 rounded-xl">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">
                        Revenu
                      </span>
                      <span className="text-xs font-extrabold text-amber-600 line-clamp-1">
                        {funnel.totalRevenueXof > 0
                          ? `${funnel.totalRevenueXof.toLocaleString('fr-FR')} F`
                          : '0 F'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyLink(funnel.slug, funnel.id);
                        }}
                        title="Copier le lien public"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-teal-600 hover:bg-teal-50 transition-colors"
                      >
                        {copiedId === funnel.id ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>

                      <a
                        href={publicUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title="Voir la page publique"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-teal-600 hover:bg-teal-50 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => handleDeleteFunnel(funnel.id, e)}
                        title="Supprimer ce tunnel"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE FUNNEL MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black text-slate-900">
                  Créer un nouveau tunnel de vente
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Choisissez un template éprouvé ou configurez votre propre parcours.
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Toggle */}
            <div className="px-6 pt-4 pb-2 flex gap-3">
              <button
                type="button"
                onClick={() => setCreateMode('TEMPLATE')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  createMode === 'TEMPLATE'
                    ? 'bg-teal-600 text-white shadow'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                10 Templates Pré-Câblés (1 Clic)
              </button>
              <button
                type="button"
                onClick={() => setCreateMode('BLANK')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  createMode === 'BLANK'
                    ? 'bg-teal-600 text-white shadow'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Tunnel Personnalisé
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {errorMsg}
                </div>
              )}

              {createMode === 'TEMPLATE' ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {(Object.keys(templates) as FunnelType[]).map((key) => {
                    const tmpl = templates[key];
                    const isSelected = selectedTemplateKey === key;
                    return (
                      <div
                        key={key}
                        onClick={() => setSelectedTemplateKey(key)}
                        className={`p-4 rounded-2xl border-2 text-left cursor-pointer transition-all ${
                          isSelected
                            ? 'border-teal-600 bg-teal-50/50 shadow-sm'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <h4 className="font-bold text-slate-900 text-sm">{tmpl.name}</h4>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {tmpl.steps.length} étapes
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3">
                          {tmpl.description}
                        </p>

                        <div className="flex flex-wrap gap-1">
                          {tmpl.steps.map((st, i) => (
                            <span
                              key={i}
                              className="text-[10px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded"
                            >
                              {st.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-4 max-w-lg mx-auto py-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Nom du tunnel *
                    </label>
                    <input
                      type="text"
                      placeholder="ex: Campagne Recrutement Diamant"
                      value={blankName}
                      onChange={(e) => {
                        setBlankName(e.target.value);
                        if (!blankSlug) {
                          setBlankSlug(
                            e.target.value
                              .toLowerCase()
                              .trim()
                              .replace(/[^a-z0-9]+/g, '-'),
                          );
                        }
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Slug public URL *
                    </label>
                    <input
                      type="text"
                      placeholder="recrutement-diamant"
                      value={blankSlug}
                      onChange={(e) => setBlankSlug(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Objectif / Type de tunnel *
                    </label>
                    <select
                      value={blankType}
                      onChange={(e) => setBlankType(e.target.value as FunnelType)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                    >
                      <option value="UPSELL_DOWNSELL">Upsell / Downsell avec Order Bump</option>
                      <option value="SALES">Vente Directe</option>
                      <option value="LEAD_GEN">Capture de Leads (Optin)</option>
                      <option value="LEAD_MAGNET">Lead Magnet (PDF gratuit)</option>
                      <option value="WEBINAR">Webinaire & Masterclass</option>
                      <option value="COURSE_LAUNCH">Lancement de Formation</option>
                      <option value="BOOKING">Prise de Rendez-vous</option>
                      <option value="AFFILIATE">Tunnel d&apos;Affiliation</option>
                      <option value="SUBSCRIPTION">Abonnement Récurrent</option>
                      <option value="RETENTION">Fidélisation VIP</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-slate-100 flex items-center justify-end gap-3 bg-slate-50">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:text-slate-800 text-sm font-semibold"
              >
                Annuler
              </button>

              <button
                type="button"
                onClick={handleCreateFunnel}
                disabled={creating || (createMode === 'BLANK' && !blankName)}
                className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {creating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Création du tunnel...</span>
                  </>
                ) : (
                  <>
                    <span>Instancier le tunnel</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
