'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  GitBranch,
  Layers,
  Plus,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  BarChart3,
  Settings,
  Tag,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  Sliders,
} from 'lucide-react';
import type { FunnelStepType, FunnelOfferType } from '@/lib/syncrolum/funnels/funnel-templates';

interface StepMetricDto {
  stepId: string;
  name: string;
  slug: string;
  stepType?: string;
  type?: string;
  position?: number;
  views: number;
  optins: number;
  purchases: number;
  revenueXof: number;
  conversionRate: number;
  abTest?: {
    enabled: boolean;
    variantA?: { views: number; conversions?: number; actions?: number; conversionRate: number };
    variantB?: { views: number; conversions?: number; actions?: number; conversionRate: number };
  } | null;
}

interface AnalyticsDto {
  period?: string;
  summary: {
    totalViews: number;
    totalPurchases: number;
    totalRevenueXof: number;
    uniqueBuyers?: number;
    aovXof: number;
    epcXof: number;
    overallConversionRate: number;
  };
  steps?: StepMetricDto[];
  stepMetrics?: StepMetricDto[];
}

export interface StepOfferDto {
  id: string;
  name: string;
  headline: string | null;
  description: string | null;
  type: string;
  priceXof: number;
  compareAtXof: number | null;
  courseId: string | null;
  applyTag: string | null;
}

export interface FunnelStepDetailDto {
  id: string;
  name: string;
  slug: string;
  type: string;
  orderIndex: number;
  abTrafficSplit: number;
  nextStepId: string | null;
  altStepId: string | null;
  offers: StepOfferDto[];
}

export interface FunnelDetailDto {
  id: string;
  name: string;
  slug: string;
  type: string;
  status: string;
  customDomain: string | null;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
  steps: FunnelStepDetailDto[];
}

export interface AvailableCourseDto {
  id: string;
  title: string;
  slug: string;
  priceXof: number;
}

interface FunnelBuilderClientProps {
  initialFunnel: FunnelDetailDto;
  orgSlug: string;
  orgName: string;
  availableCourses: AvailableCourseDto[];
}

export function FunnelBuilderClient({
  initialFunnel,
  orgSlug,
  availableCourses,
}: FunnelBuilderClientProps) {
  const router = useRouter();
  const [funnel, setFunnel] = useState<FunnelDetailDto>(initialFunnel);
  const [activeTab, setActiveTab] = useState<'STEPS' | 'OFFERS' | 'ANALYTICS' | 'SETTINGS'>(
    'STEPS',
  );

  // Step modal state
  const [isAddStepOpen, setIsAddStepOpen] = useState(false);
  const [stepName, setStepName] = useState('');
  const [stepSlug, setStepSlug] = useState('');
  const [stepType, setStepType] = useState<FunnelStepType>('OPTIN');
  const [savingStep, setSavingStep] = useState(false);

  // Offer modal state
  const [isAddOfferOpen, setIsAddOfferOpen] = useState(false);
  const [offerStepId, setOfferStepId] = useState<string>(funnel.steps[0]?.id || '');
  const [offerName, setOfferName] = useState('');
  const [offerHeadline, setOfferHeadline] = useState('');
  const [offerDescription, setOfferDescription] = useState('');
  const [offerType, setOfferType] = useState<FunnelOfferType>('MAIN');
  const [offerPriceXof, setOfferPriceXof] = useState<number>(10000);
  const [offerCompareAtXof, setOfferCompareAtXof] = useState<number>(25000);
  const [offerCourseId, setOfferCourseId] = useState<string>('');
  const [offerApplyTag, setOfferApplyTag] = useState<string>('');
  const [savingOffer, setSavingOffer] = useState(false);

  // Analytics state
  const [analyticsPeriod, setAnalyticsPeriod] = useState<'7d' | '30d' | 'all'>('30d');
  const [analyticsData, setAnalyticsData] = useState<AnalyticsDto | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // Settings state
  const [funnelName, setFunnelName] = useState(funnel.name);
  const [funnelSlug, setFunnelSlug] = useState(funnel.slug);
  const [funnelStatus, setFunnelStatus] = useState(funnel.status);
  const [customDomain, setCustomDomain] = useState(funnel.customDomain || '');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedSuccess, setSettingsSavedSuccess] = useState(false);

  // Copied toast
  const [copiedLink, setCopiedLink] = useState(false);

  // Fetch Analytics on tab switch or period change
  useEffect(() => {
    if (activeTab === 'ANALYTICS') {
      setLoadingAnalytics(true);
      fetch(`/api/syncrolum/funnels/${funnel.id}/analytics?period=${analyticsPeriod}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.ok) setAnalyticsData(data.analytics);
        })
        .catch(() => {})
        .finally(() => setLoadingAnalytics(false));
    }
  }, [activeTab, analyticsPeriod, funnel.id]);

  const handleCopyPublicUrl = () => {
    const url = `${window.location.origin}/f/${orgSlug}/${funnel.slug}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Add Step
  const handleAddStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stepName || !stepSlug) return;
    setSavingStep(true);

    try {
      const res = await fetch(`/api/syncrolum/funnels/${funnel.id}/steps`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: stepName.trim(),
          slug: stepSlug
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9-]/g, '-'),
          type: stepType,
          orderIndex: funnel.steps.length,
        }),
      });

      const data = await res.json();
      if (!res.ok)
        throw new Error(
          data.message || data.error || 'Erreur lors de l&apos;ajout de l&apos;étape',
        );

      setFunnel((prev) => ({
        ...prev,
        steps: [...prev.steps, { ...data.step, offers: [] }],
      }));

      setIsAddStepOpen(false);
      setStepName('');
      setStepSlug('');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setSavingStep(false);
    }
  };

  // Update Step Routing (nextStepId, altStepId)
  const handleUpdateStepRouting = async (stepId: string, updates: Partial<FunnelStepDetailDto>) => {
    try {
      const res = await fetch(`/api/syncrolum/funnels/${funnel.id}/steps`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stepId,
          ...updates,
        }),
      });
      if (!res.ok) throw new Error('Mise à jour impossible');
      setFunnel((prev) => ({
        ...prev,
        steps: prev.steps.map((s) => (s.id === stepId ? { ...s, ...updates } : s)),
      }));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur');
    }
  };

  // Reorder Steps
  const handleMoveStep = async (index: number, direction: 'UP' | 'DOWN') => {
    const targetIndex = direction === 'UP' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= funnel.steps.length) return;

    const newSteps = [...funnel.steps];
    const temp = newSteps[index]!;
    newSteps[index] = newSteps[targetIndex]!;
    newSteps[targetIndex] = temp;

    const reordered = newSteps.map((s, idx) => ({ ...s, orderIndex: idx }));
    setFunnel((prev) => ({ ...prev, steps: reordered }));

    try {
      await Promise.all(
        reordered.map((s) =>
          fetch(`/api/syncrolum/funnels/${funnel.id}/steps`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ stepId: s.id, orderIndex: s.orderIndex }),
          }),
        ),
      );
    } catch {
      // Revert if error
      setFunnel(initialFunnel);
    }
  };

  // Delete Step
  const handleDeleteStep = async (stepId: string) => {
    if (!confirm('Supprimer cette étape ?')) return;
    try {
      const res = await fetch(`/api/syncrolum/funnels/${funnel.id}/steps?stepId=${stepId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Suppression impossible');
      setFunnel((prev) => ({
        ...prev,
        steps: prev.steps.filter((s) => s.id !== stepId),
      }));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur');
    }
  };

  // Add Offer
  const handleAddOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerName || !offerStepId) return;
    setSavingOffer(true);

    try {
      const res = await fetch(`/api/syncrolum/funnels/${funnel.id}/offers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          funnelStepId: offerStepId,
          name: offerName.trim(),
          headline: offerHeadline || undefined,
          description: offerDescription || undefined,
          type: offerType,
          priceXof: Number(offerPriceXof),
          compareAtXof: offerCompareAtXof ? Number(offerCompareAtXof) : undefined,
          courseId: offerCourseId || undefined,
          applyTag: offerApplyTag || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok)
        throw new Error(
          data.message || data.error || 'Erreur lors de l&apos;ajout de l&apos;offre',
        );

      setFunnel((prev) => ({
        ...prev,
        steps: prev.steps.map((st) =>
          st.id === offerStepId ? { ...st, offers: [...st.offers, data.offer] } : st,
        ),
      }));

      setIsAddOfferOpen(false);
      setOfferName('');
      setOfferHeadline('');
      setOfferDescription('');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setSavingOffer(false);
    }
  };

  // Delete Offer
  const handleDeleteOffer = async (offerId: string, stepId: string) => {
    if (!confirm('Supprimer cette offre ?')) return;
    try {
      const res = await fetch(`/api/syncrolum/funnels/${funnel.id}/offers?offerId=${offerId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Suppression impossible');
      setFunnel((prev) => ({
        ...prev,
        steps: prev.steps.map((st) =>
          st.id === stepId ? { ...st, offers: st.offers.filter((o) => o.id !== offerId) } : st,
        ),
      }));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur');
    }
  };

  // Declare Winner for A/B testing
  const handleDeclareWinner = async (stepId: string, winner: 'A' | 'B') => {
    if (!confirm(`Confirmer la Variante ${winner} comme gagnante définitive de cette étape ?`))
      return;
    try {
      const res = await fetch(`/api/syncrolum/funnels/${funnel.id}/steps`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stepId,
          declareWinner: winner,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Action impossible');
      alert(`Variante ${winner} déclarée gagnante avec succès !`);
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur');
    }
  };

  // Save Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSavedSuccess(false);

    try {
      const res = await fetch(`/api/syncrolum/funnels/${funnel.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: funnelName.trim(),
          slug: funnelSlug.trim(),
          status: funnelStatus,
          customDomain: customDomain.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || 'Erreur de sauvegarde');

      setFunnel((prev) => ({
        ...prev,
        name: data.funnel.name,
        slug: data.funnel.slug,
        status: data.funnel.status,
        customDomain: data.funnel.customDomain,
      }));

      setSettingsSavedSuccess(true);
      setTimeout(() => setSettingsSavedSuccess(false), 3000);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Navigation Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/app/funnels')}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
          >
            <GitBranch className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 tracking-tight">{funnel.name}</h1>
              <span
                className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                  funnel.status === 'PUBLISHED'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                {funnel.status === 'PUBLISHED' ? 'Publié' : 'Brouillon'}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              /f/{orgSlug}/{funnel.slug}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyPublicUrl}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-all"
          >
            {copiedLink ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedLink ? 'Lien copié !' : 'Copier l&apos;URL'}</span>
          </button>

          <a
            href={`/f/${orgSlug}/${funnel.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow transition-all"
          >
            <span>Voir en direct</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-6">
        <button
          onClick={() => setActiveTab('STEPS')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'STEPS'
              ? 'text-indigo-600 border-b-2 border-indigo-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Étapes & Parcours ({funnel.steps.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('OFFERS')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'OFFERS'
              ? 'text-indigo-600 border-b-2 border-indigo-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Tag className="w-4 h-4" />
          <span>Offres & Order Bumps</span>
        </button>

        <button
          onClick={() => setActiveTab('ANALYTICS')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'ANALYTICS'
              ? 'text-indigo-600 border-b-2 border-indigo-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Tests A/B & Statistiques</span>
        </button>

        <button
          onClick={() => setActiveTab('SETTINGS')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'SETTINGS'
              ? 'text-indigo-600 border-b-2 border-indigo-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Paramètres</span>
        </button>
      </div>

      {/* TAB 1: STEPS & FLOW */}
      {activeTab === 'STEPS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Séquençage des Étapes</h2>
              <p className="text-xs text-slate-500">
                Ordonnez vos étapes et définissez les branchements (Oui/Non) pour les Upsells Mobile
                Money.
              </p>
            </div>

            <button
              onClick={() => setIsAddStepOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ajouter une étape</span>
            </button>
          </div>

          <div className="space-y-3">
            {funnel.steps.map((st, index) => {
              const otherSteps = funnel.steps.filter((s) => s.id !== st.id);
              return (
                <div
                  key={st.id}
                  className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm hover:shadow transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  {/* Step Left: Position, Name, Type */}
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={() => handleMoveStep(index, 'UP')}
                        disabled={index === 0}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleMoveStep(index, 'DOWN')}
                        disabled={index === funnel.steps.length - 1}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 font-extrabold flex items-center justify-center text-xs shrink-0">
                      {index + 1}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900 text-sm">{st.name}</h4>
                        <span className="text-[10px] font-bold uppercase bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                          {st.type}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">/{st.slug}</p>
                    </div>
                  </div>

                  {/* Step Center: Routing Logic */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-600">Suivant (Oui) :</span>
                      <select
                        value={st.nextStepId || ''}
                        onChange={(e) =>
                          handleUpdateStepRouting(st.id, {
                            nextStepId: e.target.value || null,
                          })
                        }
                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                      >
                        <option value="">Par défaut (étape suivante)</option>
                        {otherSteps.map((other) => (
                          <option key={other.id} value={other.id}>
                            {other.name} ({other.slug})
                          </option>
                        ))}
                      </select>
                    </div>

                    {(st.type === 'UPSELL' || st.type === 'DOWNSELL') && (
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-rose-600">Refus (Non) :</span>
                        <select
                          value={st.altStepId || ''}
                          onChange={(e) =>
                            handleUpdateStepRouting(st.id, {
                              altStepId: e.target.value || null,
                            })
                          }
                          className="px-2 py-1 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                        >
                          <option value="">Aucun (vers Merci)</option>
                          {otherSteps.map((other) => (
                            <option key={other.id} value={other.id}>
                              {other.name} ({other.slug})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Step Right: Actions */}
                  <div className="flex items-center gap-2">
                    <a
                      href={`/f/${orgSlug}/${funnel.slug}/${st.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                      title="Prévisualiser l'étape"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>

                    <button
                      onClick={() => handleDeleteStep(st.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Supprimer l'étape"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: OFFERS & ORDER BUMPS */}
      {activeTab === 'OFFERS' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Catalogue des Offres & Order Bumps
              </h2>
              <p className="text-xs text-slate-500">
                Liez vos produits, cours vidéo et Order Bumps avec montants garantis en FCFA.
              </p>
            </div>

            <button
              onClick={() => setIsAddOfferOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Créer une offre</span>
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {funnel.steps.flatMap((st) =>
              st.offers.map((offer) => {
                const linkedCourse = availableCourses.find((c) => c.id === offer.courseId);
                return (
                  <div
                    key={offer.id}
                    className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm space-y-3 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                            offer.type === 'ORDER_BUMP'
                              ? 'bg-amber-100 text-amber-800'
                              : offer.type === 'UPSELL'
                                ? 'bg-purple-100 text-purple-800'
                                : offer.type === 'DOWNSELL'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-indigo-100 text-indigo-800'
                          }`}
                        >
                          {offer.type}
                        </span>

                        <span className="text-xs text-slate-500 font-medium">
                          Étape : {st.name}
                        </span>
                      </div>

                      <h4 className="font-bold text-slate-900 text-base">{offer.name}</h4>
                      {offer.headline && (
                        <p className="text-xs font-medium text-slate-600 mt-0.5">
                          {offer.headline}
                        </p>
                      )}
                      {offer.description && (
                        <p className="text-xs text-slate-500 mt-2 line-clamp-2">
                          {offer.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-500">Tarif public :</span>
                        <div className="text-right">
                          <span className="text-lg font-black text-indigo-950">
                            {offer.priceXof.toLocaleString('fr-FR')} F CFA
                          </span>
                          {offer.compareAtXof && (
                            <span className="text-xs text-slate-400 line-through ml-2">
                              {offer.compareAtXof.toLocaleString('fr-FR')} F
                            </span>
                          )}
                        </div>
                      </div>

                      {linkedCourse && (
                        <div className="text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg flex items-center gap-1.5 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Formation liée : {linkedCourse.title}</span>
                        </div>
                      )}

                      {offer.applyTag && (
                        <div className="text-[11px] text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg flex items-center gap-1.5 font-medium">
                          <Tag className="w-3.5 h-3.5" />
                          <span>Tag CRM auto : #{offer.applyTag}</span>
                        </div>
                      )}

                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={() => handleDeleteOffer(offer.id, st.id)}
                          className="text-xs font-semibold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Supprimer</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }),
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ANALYTICS & A/B TESTING */}
      {activeTab === 'ANALYTICS' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Performances & Tests A/B</h2>
              <p className="text-xs text-slate-500">
                Visualisez vos taux de conversion par étape et arbitrez vos variantes A/B en 1 clic.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={analyticsPeriod}
                onChange={(e) => setAnalyticsPeriod(e.target.value as '7d' | '30d' | 'all')}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white"
              >
                <option value="7d">7 derniers jours</option>
                <option value="30d">30 derniers jours</option>
                <option value="all">Tout l&apos;historique</option>
              </select>
            </div>
          </div>

          {loadingAnalytics ? (
            <div className="p-12 text-center text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
              <span className="text-xs">Calcul des statistiques de conversion...</span>
            </div>
          ) : analyticsData ? (
            <div className="space-y-6">
              {/* Funnel KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
                  <span className="text-xs font-bold uppercase text-slate-500">Vues Totales</span>
                  <div className="text-2xl font-black text-slate-900 mt-1">
                    {analyticsData.summary.totalViews.toLocaleString('fr-FR')}
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    Ventes & Inscriptions
                  </span>
                  <div className="text-2xl font-black text-emerald-600 mt-1">
                    {analyticsData.summary.totalPurchases.toLocaleString('fr-FR')}
                  </div>
                  <span className="text-xs text-slate-500 mt-1 block">
                    {analyticsData.summary.overallConversionRate.toFixed(1)}% conversion
                  </span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    Panier Moyen (AOV)
                  </span>
                  <div className="text-2xl font-black text-indigo-900 mt-1">
                    {analyticsData.summary.aovXof.toLocaleString('fr-FR')} F
                  </div>
                  <span className="text-xs text-slate-500 mt-1 block">par client payeur</span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    Revenu / Visiteur (EPC)
                  </span>
                  <div className="text-2xl font-black text-amber-600 mt-1">
                    {analyticsData.summary.epcXof.toFixed(0)} F
                  </div>
                  <span className="text-xs text-slate-500 mt-1 block">valeur par vue</span>
                </div>
              </div>

              {/* Step By Step Conversion Table */}
              <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-sm">
                <div className="p-4 bg-slate-50 border-b border-slate-200 font-bold text-sm text-slate-800">
                  Entonnoir de Conversion par Étape
                </div>
                <div className="divide-y divide-slate-100">
                  {(analyticsData.steps || analyticsData.stepMetrics || []).map((sm) => (
                    <div
                      key={sm.stepId}
                      className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">{sm.name}</span>
                          <span className="text-[10px] uppercase font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                            {sm.type}
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 font-mono">/{sm.slug}</span>
                      </div>

                      <div className="grid grid-cols-3 gap-6 text-center text-xs">
                        <div>
                          <span className="text-slate-400 block font-semibold">VUES</span>
                          <span className="font-bold text-slate-800 text-sm">{sm.views}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-semibold">ACTIONS</span>
                          <span className="font-bold text-indigo-600 text-sm">
                            {sm.optins + sm.purchases}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-semibold">TAUX CONV.</span>
                          <span className="font-black text-emerald-600 text-sm">
                            {sm.conversionRate.toFixed(1)}%
                          </span>
                        </div>
                      </div>

                      {/* A/B Test Section if traffic split active */}
                      {sm.abTest?.variantA && sm.abTest?.variantB && (
                        <div className="bg-indigo-50/50 p-3 rounded-xl border border-indigo-100 text-xs flex items-center gap-3">
                          <Sliders className="w-4 h-4 text-indigo-600 shrink-0" />
                          <div>
                            <span className="font-bold text-indigo-950">
                              A: {sm.abTest.variantA.conversionRate.toFixed(1)}% vs B:{' '}
                              {sm.abTest.variantB.conversionRate.toFixed(1)}%
                            </span>
                            <div className="flex gap-2 mt-1">
                              <button
                                onClick={() => handleDeclareWinner(sm.stepId, 'A')}
                                className="px-2 py-0.5 rounded bg-white hover:bg-indigo-600 hover:text-white border border-indigo-200 text-indigo-700 font-bold text-[10px] transition-colors"
                              >
                                Gagner A
                              </button>
                              <button
                                onClick={() => handleDeclareWinner(sm.stepId, 'B')}
                                className="px-2 py-0.5 rounded bg-white hover:bg-indigo-600 hover:text-white border border-indigo-200 text-indigo-700 font-bold text-[10px] transition-colors"
                              >
                                Gagner B
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
              Aucune donnée statistique pour le moment. Partagez votre tunnel pour enregistrer des
              vues !
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SETTINGS */}
      {activeTab === 'SETTINGS' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm max-w-2xl mx-auto">
          <h2 className="text-lg font-bold text-slate-900 mb-1">Paramètres du Tunnel</h2>
          <p className="text-xs text-slate-500 mb-6">
            Gérez le statut de diffusion, le domaine personnalisé et l&apos;URL publique de votre
            tunnel.
          </p>

          {settingsSavedSuccess && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>Paramètres enregistrés avec succès.</span>
            </div>
          )}

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Statut de diffusion *
              </label>
              <select
                value={funnelStatus}
                onChange={(e) => setFunnelStatus(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                <option value="PUBLISHED">Publié (Accessible en ligne)</option>
                <option value="DRAFT">Brouillon (En cours de création)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Nom du tunnel *
              </label>
              <input
                type="text"
                required
                value={funnelName}
                onChange={(e) => setFunnelName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Slug public *
              </label>
              <input
                type="text"
                required
                value={funnelSlug}
                onChange={(e) => setFunnelSlug(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Domaine personnalisé (Optionnel)
              </label>
              <input
                type="text"
                placeholder="offres.mondomaine.com"
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-mono"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Pointez un enregistrement CNAME vers{' '}
                <code className="text-indigo-600">cname.syncrolum.com</code>
              </span>
            </div>

            <div className="pt-4 flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {savingSettings ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Enregistrement...</span>
                  </>
                ) : (
                  <span>Enregistrer les modifications</span>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ADD STEP */}
      {isAddStepOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <h3 className="text-lg font-black text-slate-900 mb-1">Ajouter une étape au tunnel</h3>
            <p className="text-xs text-slate-500 mb-4">
              Choisissez le type de page pour insérer une nouvelle étape dans le flux.
            </p>

            <form onSubmit={handleAddStep} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Nom de l&apos;étape *
                </label>
                <input
                  type="text"
                  required
                  placeholder="ex: Page de Commande VIP"
                  value={stepName}
                  onChange={(e) => {
                    setStepName(e.target.value);
                    if (!stepSlug) {
                      setStepSlug(
                        e.target.value
                          .toLowerCase()
                          .trim()
                          .replace(/[^a-z0-9]+/g, '-'),
                      );
                    }
                  }}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Slug URL *
                </label>
                <input
                  type="text"
                  required
                  placeholder="commande-vip"
                  value={stepSlug}
                  onChange={(e) => setStepSlug(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Type d&apos;étape *
                </label>
                <select
                  value={stepType}
                  onChange={(e) => setStepType(e.target.value as FunnelStepType)}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
                >
                  <option value="OPTIN">Page de Capture (Opt-in)</option>
                  <option value="SALES_PAGE">Page de Vente (Présentation)</option>
                  <option value="CHECKOUT">Bon de Commande (avec Order Bump)</option>
                  <option value="UPSELL">Upsell en 1 Clic</option>
                  <option value="DOWNSELL">Downsell (Alternative allégée)</option>
                  <option value="THANK_YOU">Page de Remerciement</option>
                  <option value="WAITING_ROOM">Salle d&apos;attente / Webinaire</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddStepOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:text-slate-800 text-xs font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingStep}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {savingStep ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>Créer l&apos;étape</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD OFFER */}
      {isAddOfferOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-lg w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <h3 className="text-lg font-black text-slate-900 mb-1">Créer une offre commerciale</h3>
            <p className="text-xs text-slate-500 mb-4">
              Configurez une offre principale, un Order Bump ou un Upsell Mobile Money.
            </p>

            <form onSubmit={handleAddOffer} className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Étape cible *
                </label>
                <select
                  value={offerStepId}
                  onChange={(e) => setOfferStepId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  {funnel.steps.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.type})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Type d&apos;offre *
                  </label>
                  <select
                    value={offerType}
                    onChange={(e) => setOfferType(e.target.value as FunnelOfferType)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  >
                    <option value="MAIN">Offre Principale</option>
                    <option value="ORDER_BUMP">Order Bump (Case à cocher)</option>
                    <option value="UPSELL">Upsell en 1 Clic</option>
                    <option value="DOWNSELL">Downsell</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Prix (XOF) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={offerPriceXof}
                    onChange={(e) => setOfferPriceXof(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Prix barré (XOF)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={offerCompareAtXof}
                    onChange={(e) => setOfferCompareAtXof(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Nom de l&apos;offre *
                </label>
                <input
                  type="text"
                  required
                  placeholder="ex: Pack Starter MLM Pro"
                  value={offerName}
                  onChange={(e) => setOfferName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Accroche (Headline)
                </label>
                <input
                  type="text"
                  placeholder="ex: Débloquez le Kit Audio de Prospection"
                  value={offerHeadline}
                  onChange={(e) => setOfferHeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Formation liée (Inscription automatique)
                </label>
                <select
                  value={offerCourseId}
                  onChange={(e) => setOfferCourseId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                >
                  <option value="">Aucune (produit physique ou service)</option>
                  {availableCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.priceXof.toLocaleString('fr-FR')} F)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Tag CRM appliqué après achat
                </label>
                <input
                  type="text"
                  placeholder="ex: client_pack_starter"
                  value={offerApplyTag}
                  onChange={(e) => setOfferApplyTag(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddOfferOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:text-slate-800 text-xs font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingOffer}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {savingOffer ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>Enregistrer l&apos;offre</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
