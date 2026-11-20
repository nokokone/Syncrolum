'use client';

import { useState, useEffect } from 'react';
import { useRouter } from '@/i18n/navigation';
import { api } from '@/lib/api';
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
  Palette,
  Eye,
  Users,
  Video,
  Clock,
  Sparkles,
  HelpCircle,
  FileText,
  CreditCard,
  X,
  ChevronDown,
  ChevronUp,
  Zap,
  ArrowRight,
} from 'lucide-react';
import type { FunnelStepType, FunnelOfferType } from '@/lib/syncrolum/funnels/funnel-templates';

export interface RecentEventDto {
  id: string;
  eventType: string;
  variant: string;
  revenueXof: number;
  createdAt: string;
  stepName: string;
  stepType: string;
  contactName: string;
  contactEmail: string | null;
  contactPhone: string | null;
}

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
  recentEvents?: RecentEventDto[];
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
  abTestEnabled?: boolean;
  contentJson?: Record<string, unknown>[];
  variantBJson?: Record<string, unknown>[] | null;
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
  const [activeTab, setActiveTab] = useState<
    'STEPS' | 'OFFERS' | 'LEADS_SALES' | 'ANALYTICS' | 'SETTINGS'
  >('STEPS');

  // Selected step state for Systeme.io master-detail view
  const [selectedStepId, setSelectedStepId] = useState<string>(funnel.steps[0]?.id || '');
  const [stepWorkbenchTab, setStepWorkbenchTab] = useState<
    'BLOCKS' | 'AUTOMATION' | 'AB_TEST' | 'OFFERS' | 'ROUTING'
  >('BLOCKS');

  // Block Editor State (In-builder visual block editor)
  const [isEditingBlocks, setIsEditingBlocks] = useState(false);
  const [editingStep, setEditingStep] = useState<FunnelStepDetailDto | null>(null);
  const [stepBlocks, setStepBlocks] = useState<Record<string, unknown>[]>([]);
  const [savingBlocks, setSavingBlocks] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(false);
  const [expandedBlockIndex, setExpandedBlockIndex] = useState<number | null>(null);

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
    if (activeTab === 'ANALYTICS' || activeTab === 'LEADS_SALES') {
      setLoadingAnalytics(true);
      api<{ ok: boolean; analytics: AnalyticsDto }>(
        `/api/syncrolum/funnels/${funnel.id}/analytics?period=${analyticsPeriod}`,
      )
        .then((data) => {
          if (data.ok) setAnalyticsData(data.analytics);
        })
        .catch(() => {})
        .finally(() => setLoadingAnalytics(false));
    }
  }, [activeTab, analyticsPeriod, funnel.id]);

  // Open block editor for a step
  const openBlockEditor = (st: FunnelStepDetailDto) => {
    setEditingStep(st);
    setStepBlocks(
      Array.isArray(st.contentJson)
        ? (JSON.parse(JSON.stringify(st.contentJson)) as Record<string, unknown>[])
        : [],
    );
    setExpandedBlockIndex(0);
    setIsEditingBlocks(true);
    setSaveSuccessMsg(false);
  };

  // Save blocks to step
  const handleSaveBlocks = async () => {
    if (!editingStep) return;
    setSavingBlocks(true);
    try {
      await api(`/api/syncrolum/funnels/${funnel.id}/steps`, {
        method: 'PATCH',
        body: {
          stepId: editingStep.id,
          contentJson: stepBlocks,
        },
      });

      // Update local state
      setFunnel((prev) => ({
        ...prev,
        steps: prev.steps.map((st) =>
          st.id === editingStep.id ? { ...st, contentJson: stepBlocks } : st,
        ),
      }));

      setSaveSuccessMsg(true);
      setTimeout(() => setSaveSuccessMsg(false), 3000);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde des blocs.');
    } finally {
      setSavingBlocks(false);
    }
  };

  // Add block to step
  const handleAddBlock = (kind: string) => {
    const id = `b_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    let newBlock: Record<string, unknown>;

    switch (kind) {
      case 'hero':
        newBlock = {
          id,
          kind: 'hero',
          title: 'Titre Percutant de Votre Offre',
          subtitle: 'Découvrez la méthode étape par étape pour réussir votre réseau.',
          ctaLabel: 'Accéder Maintenant',
        };
        break;
      case 'features':
        newBlock = {
          id,
          kind: 'features',
          title: 'Pourquoi Cette Solution Change Tout',
          items: [
            {
              title: 'Automatisation WhatsApp',
              body: 'Qualifiez vos prospects sans y passer vos journées.',
            },
            {
              title: 'Paiements Mobile Money',
              body: 'Encaissez directement sur Wave, Orange Money et MTN MoMo.',
            },
            {
              title: 'Formation Clé en Main',
              body: 'Débloquez automatiquement l’accès après chaque paiement.',
            },
          ],
        };
        break;
      case 'vsl_video':
        newBlock = {
          id,
          kind: 'vsl_video',
          title: 'Présentation Vidéo Exclusive',
          videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          revealCtaAfterSec: 0,
          ctaLabel: 'Profiter de l’Offre Immédiatement',
        };
        break;
      case 'optin_form':
        newBlock = {
          id,
          kind: 'optin_form',
          title: 'Recevez Votre Accès Immédiat',
          subtitle: 'Indiquez votre prénom et WhatsApp pour recevoir les informations.',
          submitLabel: 'Je Reçois Mon Accès Gratuit',
          applyTag: 'PROSPECT_QUALIFIE',
        };
        break;
      case 'checkout_bump':
        newBlock = {
          id,
          kind: 'checkout_bump',
          title: 'Finalisez Votre Commande Sécurisée',
          subtitle: 'Paiement instantané par Wave, Orange Money, MTN MoMo ou Carte Bancaire.',
          guaranteeText: 'Garantie Satisfait ou Remboursé 30 Jours',
        };
        break;
      case 'upsell_decision':
        newBlock = {
          id,
          kind: 'upsell_decision',
          title: 'ATTENDEZ ! Votre Commande N’est Pas Complète...',
          subtitle:
            'Ajoutez ce module avancé exceptionnel à moitié prix avant de quitter cette page.',
          acceptLabel: 'Oui ! Ajouter à ma commande',
          declineLabel: 'Non merci, je refuse cette offre spéciale',
        };
        break;
      case 'countdown_timer':
        newBlock = {
          id,
          kind: 'countdown_timer',
          title: 'Cette Offre Exclusive Expire Dans :',
          durationMin: 15,
          mode: 'EVERGREEN',
        };
        break;
      case 'social_proof':
        newBlock = {
          id,
          kind: 'social_proof',
          title: 'Ce Que Nos Membres en Disent',
          items: [
            {
              author: 'Amadou K.',
              text: 'J’ai doublé mes inscriptions dès la première semaine grâce au tunnel !',
            },
            {
              author: 'Fatou D.',
              text: 'Les prospects adorent payer par Wave directement sans carte bancaire.',
            },
          ],
        };
        break;
      case 'faq_accordion':
        newBlock = {
          id,
          kind: 'faq_accordion',
          title: 'Questions Fréquentes',
          items: [
            {
              q: 'Comment vais-je recevoir mes accès ?',
              a: 'Vos accès sont générés immédiatement et envoyés par WhatsApp et email.',
            },
            {
              q: 'Est-ce compatible avec tous les téléphones ?',
              a: 'Oui, 100% optimisé pour smartphones Android et iPhone avec connexion 3G/4G.',
            },
          ],
        };
        break;
      case 'pricing_table':
        newBlock = {
          id,
          kind: 'pricing_table',
          title: 'Choisissez Votre Formule',
          subtitle: 'Accès immédiat garanti.',
        };
        break;
      case 'cta':
        newBlock = {
          id,
          kind: 'cta',
          title: 'Prêt à Développer Votre Réseau ?',
          label: 'Démarrer Maintenant',
        };
        break;
      case 'delivery_action':
        newBlock = {
          id,
          kind: 'delivery_action',
          title: 'Félicitations ! Votre Inscription est Confirmée',
          subtitle: 'Téléchargez vos ressources ou rejoignez le groupe privé ci-dessous.',
          buttonLabel: 'Télécharger le Guide PDF',
        };
        break;
      default:
        newBlock = {
          id,
          kind: 'markdown',
          content: '## Votre texte riche ici\nAjoutez votre argumentaire et vos bénéfices clés.',
        };
    }

    setStepBlocks((prev) => [...prev, newBlock]);
    setExpandedBlockIndex(stepBlocks.length);
  };

  const handleRemoveBlock = (idx: number) => {
    setStepBlocks((prev) => prev.filter((_, i) => i !== idx));
    if (expandedBlockIndex === idx) setExpandedBlockIndex(null);
  };

  const handleMoveBlock = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= stepBlocks.length) return;
    setStepBlocks((prev) => {
      const copy = [...prev];
      const temp = copy[idx]!;
      copy[idx] = copy[target]!;
      copy[target] = temp;
      return copy;
    });
    setExpandedBlockIndex(target);
  };

  const handleUpdateBlockProp = (idx: number, key: string, val: unknown) => {
    setStepBlocks((prev) => prev.map((b, i) => (i === idx ? { ...b, [key]: val } : b)));
  };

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
      const data = await api<{ ok: boolean; step: FunnelStepDetailDto }>(
        `/api/syncrolum/funnels/${funnel.id}/steps`,
        {
          method: 'POST',
          body: {
            name: stepName.trim(),
            slug: stepSlug
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9-]/g, '-'),
            type: stepType,
            stepType,
            orderIndex: funnel.steps.length,
            position: funnel.steps.length,
          },
        },
      );

      const newStep = { ...data.step, offers: [] };
      setFunnel((prev) => ({
        ...prev,
        steps: [...prev.steps, newStep],
      }));
      setSelectedStepId(data.step.id);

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
      await api(`/api/syncrolum/funnels/${funnel.id}/steps`, {
        method: 'PATCH',
        body: {
          stepId,
          ...updates,
        },
      });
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
          api(`/api/syncrolum/funnels/${funnel.id}/steps`, {
            method: 'PATCH',
            body: { stepId: s.id, orderIndex: s.orderIndex },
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
      await api(`/api/syncrolum/funnels/${funnel.id}/steps?stepId=${stepId}`, {
        method: 'DELETE',
        body: { stepId },
      });
      setFunnel((prev) => {
        const nextSteps = prev.steps.filter((s) => s.id !== stepId);
        if (selectedStepId === stepId) {
          setSelectedStepId(nextSteps[0]?.id || '');
        }
        return {
          ...prev,
          steps: nextSteps,
        };
      });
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
      const data = await api<{ ok: boolean; offer: StepOfferDto }>(
        `/api/syncrolum/funnels/${funnel.id}/offers`,
        {
          method: 'POST',
          body: {
            stepId: offerStepId,
            funnelStepId: offerStepId,
            name: offerName.trim(),
            title: offerName.trim(),
            headline: offerHeadline || undefined,
            description: offerDescription || undefined,
            type: offerType,
            offerType,
            priceXof: Number(offerPriceXof),
            compareAtXof: offerCompareAtXof ? Number(offerCompareAtXof) : undefined,
            courseId: offerCourseId || undefined,
            applyTag: offerApplyTag || undefined,
          },
        },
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
      await api(`/api/syncrolum/funnels/${funnel.id}/offers?offerId=${offerId}`, {
        method: 'DELETE',
        body: { offerId },
      });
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
      await api(`/api/syncrolum/funnels/${funnel.id}/steps`, {
        method: 'PATCH',
        body: {
          stepId,
          declareWinner: winner,
        },
      });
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
      const data = await api<{ ok: boolean; funnel: FunnelDetailDto }>(
        `/api/syncrolum/funnels/${funnel.id}`,
        {
          method: 'PATCH',
          body: {
            name: funnelName.trim(),
            slug: funnelSlug.trim(),
            status: funnelStatus,
            customDomain: customDomain.trim() || null,
          },
        },
      );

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

  const selectedStep = funnel.steps.find((s) => s.id === selectedStepId) || funnel.steps[0];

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
          onClick={() => setActiveTab('LEADS_SALES')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'LEADS_SALES'
              ? 'text-indigo-600 border-b-2 border-indigo-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Contacts & Ventes</span>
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

      {/* TAB 1: STEPS & FLOW (Système.io Master-Detail Workbench) */}
      {activeTab === 'STEPS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Éditeur de Tunnel & Étapes (Façon Système.io)
              </h2>
              <p className="text-xs text-slate-500">
                Sélectionnez une étape dans la colonne de gauche pour configurer ses blocs de
                conversion, règles d&apos;automatisation, tests A/B et offres.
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

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Colonne Gauche : Liste verticale des Étapes (Système.io style) */}
            <div className="lg:col-span-4 space-y-3">
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden divide-y divide-slate-100">
                <div className="p-3 bg-slate-50/80 flex items-center justify-between text-xs font-bold text-slate-600 uppercase tracking-wider">
                  <span>Étapes ({funnel.steps.length})</span>
                  <span className="text-[10px] font-normal lowercase text-slate-400">
                    cliquez pour éditer
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {funnel.steps.map((st, index) => {
                    const isSelected = selectedStep?.id === st.id;
                    const blockCount = Array.isArray(st.contentJson) ? st.contentJson.length : 0;
                    return (
                      <div
                        key={st.id}
                        onClick={() => setSelectedStepId(st.id)}
                        className={`p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-indigo-50/70 border-l-4 border-l-indigo-600 text-indigo-950 font-bold shadow-xs'
                            : 'hover:bg-slate-50/80 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {/* Reorder Up/Down */}
                          <div
                            className="flex flex-col gap-0.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              onClick={() => handleMoveStep(index, 'UP')}
                              disabled={index === 0}
                              className="p-0.5 text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                              title="Monter"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => handleMoveStep(index, 'DOWN')}
                              disabled={index === funnel.steps.length - 1}
                              className="p-0.5 text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                              title="Descendre"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>

                          <div
                            className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {index + 1}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 truncate">
                              <span className="text-xs font-bold truncate">{st.name}</span>
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                                {st.type}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono truncate">
                                /{st.slug}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600"
                            title={`${blockCount} blocs configurés`}
                          >
                            {blockCount}b
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteStep(st.id);
                            }}
                            className="p-1 text-slate-300 hover:text-rose-600 rounded transition-colors"
                            title="Supprimer cette étape"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-3 bg-slate-50/50">
                  <button
                    onClick={() => setIsAddStepOpen(true)}
                    className="w-full py-2 px-3 border border-dashed border-slate-300 hover:border-indigo-400 hover:bg-white rounded-xl text-xs font-bold text-slate-600 hover:text-indigo-600 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Nouvelle étape</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Colonne Droite : Workbench de l'Étape Sélectionnée */}
            <div className="lg:col-span-8">
              {selectedStep ? (
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                  {/* Header de l'étape sélectionnée */}
                  <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 to-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-800 border border-indigo-200">
                          {selectedStep.type}
                        </span>
                        <h3 className="text-base font-black text-slate-900 tracking-tight">
                          {selectedStep.name}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 font-mono mt-1 flex items-center gap-2">
                        <span>
                          /f/{orgSlug}/{funnel.slug}/{selectedStep.slug}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openBlockEditor(selectedStep)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
                      >
                        <Palette className="w-4 h-4" />
                        <span>
                          Modifier la page (
                          {Array.isArray(selectedStep.contentJson)
                            ? selectedStep.contentJson.length
                            : 0}{' '}
                          blocs)
                        </span>
                      </button>

                      <a
                        href={`/f/${orgSlug}/${funnel.slug}/${selectedStep.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-all"
                        title="Prévisualiser l'étape en direct"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Aperçu</span>
                      </a>
                    </div>
                  </div>

                  {/* Sous-Onglets de l'Étape Sélectionnée (façon Système.io) */}
                  <div className="flex border-b border-slate-200 px-5 gap-6 text-xs font-bold bg-slate-50/30 overflow-x-auto">
                    <button
                      onClick={() => setStepWorkbenchTab('BLOCKS')}
                      className={`py-3 flex items-center gap-1.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                        stepWorkbenchTab === 'BLOCKS'
                          ? 'border-indigo-600 text-indigo-600'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Page & Blocs</span>
                    </button>

                    <button
                      onClick={() => setStepWorkbenchTab('AUTOMATION')}
                      className={`py-3 flex items-center gap-1.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                        stepWorkbenchTab === 'AUTOMATION'
                          ? 'border-indigo-600 text-indigo-600'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      <span>Règles d&apos;Automatisation</span>
                    </button>

                    <button
                      onClick={() => setStepWorkbenchTab('AB_TEST')}
                      className={`py-3 flex items-center gap-1.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                        stepWorkbenchTab === 'AB_TEST'
                          ? 'border-indigo-600 text-indigo-600'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Sliders className="w-3.5 h-3.5 text-purple-500" />
                      <span>Test A/B (Split)</span>
                    </button>

                    {(selectedStep.type === 'SALES' ||
                      selectedStep.type === 'CHECKOUT' ||
                      selectedStep.type === 'UPSELL' ||
                      selectedStep.type === 'DOWNSELL') && (
                      <button
                        onClick={() => setStepWorkbenchTab('OFFERS')}
                        className={`py-3 flex items-center gap-1.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                          stepWorkbenchTab === 'OFFERS'
                            ? 'border-indigo-600 text-indigo-600'
                            : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <Tag className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Offres & Order Bumps ({selectedStep.offers?.length || 0})</span>
                      </button>
                    )}

                    <button
                      onClick={() => setStepWorkbenchTab('ROUTING')}
                      className={`py-3 flex items-center gap-1.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                        stepWorkbenchTab === 'ROUTING'
                          ? 'border-indigo-600 text-indigo-600'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <ArrowRight className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Routage du Flux</span>
                    </button>
                  </div>

                  {/* Contenu du Sous-Onglet Actif */}
                  <div className="p-6">
                    {/* SUB-TAB 1: BLOCKS & PAGE DESIGN */}
                    {stepWorkbenchTab === 'BLOCKS' && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-bold text-slate-900 text-sm">
                              Structure de la Page
                            </h4>
                            <p className="text-xs text-slate-500">
                              Blocs visuels actifs sur cette étape. Cliquez sur « Modifier la page »
                              pour éditer les textes, images et boutons.
                            </p>
                          </div>

                          <button
                            onClick={() => openBlockEditor(selectedStep)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold text-xs transition-colors cursor-pointer"
                          >
                            <Palette className="w-3.5 h-3.5" />
                            <span>Ouvrir l&apos;Éditeur Visuel</span>
                          </button>
                        </div>

                        {!selectedStep.contentJson ||
                        (Array.isArray(selectedStep.contentJson) &&
                          selectedStep.contentJson.length === 0) ? (
                          <div className="p-8 text-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50">
                            <Layers className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                            <p className="text-xs font-bold text-slate-700">
                              Aucun bloc configuré sur cette page
                            </p>
                            <p className="text-[11px] text-slate-500 mt-1 max-w-sm mx-auto">
                              Cliquez sur « Modifier la page » pour ajouter un titre percutant, une
                              vidéo VSL, un formulaire de capture ou un bon de commande.
                            </p>
                            <button
                              onClick={() => openBlockEditor(selectedStep)}
                              className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Ajouter les premiers blocs</span>
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {(selectedStep.contentJson as Record<string, unknown>[]).map(
                              (block, bIdx) => (
                                <div
                                  key={(block.id as string) || bIdx}
                                  className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all flex items-center justify-between gap-3 shadow-xs"
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="w-6 h-6 rounded-md bg-indigo-50 text-indigo-700 font-extrabold flex items-center justify-center text-xs">
                                      {bIdx + 1}
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                          {String(block.kind || 'bloc')}
                                        </span>
                                        <h5 className="font-bold text-slate-900 text-xs">
                                          {String(block.title || block.kind || 'Bloc sans titre')}
                                        </h5>
                                      </div>
                                      {Boolean(block.subtitle) && (
                                        <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                                          {String(block.subtitle)}
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  <button
                                    onClick={() => openBlockEditor(selectedStep)}
                                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                                  >
                                    Éditer
                                  </button>
                                </div>
                              ),
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* SUB-TAB 2: AUTOMATION RULES (Système.io style) */}
                    {stepWorkbenchTab === 'AUTOMATION' && (
                      <div className="space-y-5">
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">
                            Règles d&apos;Automatisation pour cette Étape
                          </h4>
                          <p className="text-xs text-slate-500">
                            Déclenchez des actions CRM automatiques lorsqu&apos;un visiteur
                            interagit avec cette étape (façon Système.io).
                          </p>
                        </div>

                        <div className="space-y-3">
                          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                            <div className="flex items-center gap-2">
                              <span className="p-1.5 rounded-lg bg-amber-100 text-amber-800 font-bold text-xs flex items-center gap-1">
                                <Zap className="w-3.5 h-3.5" />
                                <span>Déclencheur</span>
                              </span>
                              <span className="font-bold text-slate-800 text-xs">
                                {selectedStep.type === 'OPTIN'
                                  ? 'Lorsque le visiteur valide le formulaire de capture (Opt-in)'
                                  : 'Lorsque le visiteur finalise son paiement / bon de commande'}
                              </span>
                            </div>

                            <div className="pl-4 border-l-2 border-indigo-200 space-y-2">
                              <div className="text-xs font-bold text-slate-700">
                                Actions exécutées automatiquement :
                              </div>

                              <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <Tag className="w-3.5 h-3.5 text-indigo-600" />
                                  <span>
                                    Attribuer le tag CRM :{' '}
                                    <code className="text-indigo-600 font-bold font-mono">
                                      #{selectedStep.slug.replace(/-/g, '_')}
                                    </code>
                                  </span>
                                </div>
                                <span className="text-[10px] uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                                  Actif
                                </span>
                              </div>

                              <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <Users className="w-3.5 h-3.5 text-purple-600" />
                                  <span>
                                    Qualifier le prospect dans le pipeline CRM & déclencher le
                                    Closer IA WhatsApp
                                  </span>
                                </div>
                                <span className="text-[10px] uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                                  Actif
                                </span>
                              </div>

                              {selectedStep.offers &&
                                selectedStep.offers.some((o) => o.courseId) && (
                                  <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                      <span>
                                        Débloquer l&apos;accès à la formation vidéo rattachée
                                      </span>
                                    </div>
                                    <span className="text-[10px] uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                                      Actif
                                    </span>
                                  </div>
                                )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SUB-TAB 3: A/B TESTING */}
                    {stepWorkbenchTab === 'AB_TEST' && (
                      <div className="space-y-5">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-bold text-slate-900 text-sm">Split Testing A/B</h4>
                            <p className="text-xs text-slate-500">
                              Comparez deux versions de cette page pour maximiser vos taux de
                              conversion.
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-600">
                              Test A/B actif :
                            </span>
                            <button
                              onClick={() =>
                                handleUpdateStepRouting(selectedStep.id, {
                                  abTestEnabled: !selectedStep.abTestEnabled,
                                })
                              }
                              className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                selectedStep.abTestEnabled
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {selectedStep.abTestEnabled ? 'Activé' : 'Désactivé'}
                            </button>
                          </div>
                        </div>

                        {selectedStep.abTestEnabled && (
                          <div className="space-y-4 p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100">
                            <div>
                              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                                <span>Répartition du trafic</span>
                                <span className="text-indigo-600 font-mono">
                                  Variante A : {100 - (selectedStep.abTrafficSplit ?? 50)}% |
                                  Variante B : {selectedStep.abTrafficSplit ?? 50}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={10}
                                max={90}
                                step={5}
                                value={selectedStep.abTrafficSplit ?? 50}
                                onChange={(e) =>
                                  handleUpdateStepRouting(selectedStep.id, {
                                    abTrafficSplit: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-indigo-600 cursor-pointer"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-4 pt-2">
                              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                                <div className="flex items-center justify-between">
                                  <h5 className="font-bold text-xs text-slate-900">
                                    Variante A (Originale)
                                  </h5>
                                  <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                                    {Array.isArray(selectedStep.contentJson)
                                      ? selectedStep.contentJson.length
                                      : 0}{' '}
                                    blocs
                                  </span>
                                </div>
                                <button
                                  onClick={() => handleDeclareWinner(selectedStep.id, 'A')}
                                  className="w-full py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
                                >
                                  Déclarer A Gagnante
                                </button>
                              </div>

                              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                                <div className="flex items-center justify-between">
                                  <h5 className="font-bold text-xs text-slate-900">
                                    Variante B (Alternative)
                                  </h5>
                                  <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                                    {Array.isArray(selectedStep.variantBJson)
                                      ? selectedStep.variantBJson.length
                                      : 0}{' '}
                                    blocs
                                  </span>
                                </div>
                                <button
                                  onClick={() => handleDeclareWinner(selectedStep.id, 'B')}
                                  className="w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
                                >
                                  Déclarer B Gagnante
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* SUB-TAB 4: OFFERS & BUMPS */}
                    {stepWorkbenchTab === 'OFFERS' && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-bold text-slate-900 text-sm">
                              Produits & Order Bumps de cette Étape
                            </h4>
                            <p className="text-xs text-slate-500">
                              Liez un produit principal, des Order Bumps ou un Upsell à cette étape
                              de paiement.
                            </p>
                          </div>

                          <button
                            onClick={() => {
                              setOfferStepId(selectedStep.id);
                              setIsAddOfferOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Ajouter une offre</span>
                          </button>
                        </div>

                        {!selectedStep.offers || selectedStep.offers.length === 0 ? (
                          <div className="p-8 text-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50">
                            <Tag className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                            <p className="text-xs font-bold text-slate-700">
                              Aucune offre liée à cette étape
                            </p>
                            <button
                              onClick={() => {
                                setOfferStepId(selectedStep.id);
                                setIsAddOfferOpen(true);
                              }}
                              className="mt-2 text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                            >
                              + Créer l&apos;offre principale ou un Order Bump
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {selectedStep.offers.map((offer) => (
                              <div
                                key={offer.id}
                                className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-4"
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                                        offer.type === 'ORDER_BUMP'
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-emerald-100 text-emerald-800'
                                      }`}
                                    >
                                      {offer.type}
                                    </span>
                                    <h5 className="font-bold text-slate-900 text-xs">
                                      {offer.name}
                                    </h5>
                                  </div>
                                  <p className="text-xs text-slate-500 font-black mt-1">
                                    {offer.priceXof.toLocaleString('fr-FR')} F CFA
                                  </p>
                                </div>

                                <button
                                  onClick={() => handleDeleteOffer(offer.id, selectedStep.id)}
                                  className="text-xs font-semibold text-rose-600 hover:text-rose-800 cursor-pointer"
                                >
                                  Supprimer
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* SUB-TAB 5: ROUTING FLOW */}
                    {stepWorkbenchTab === 'ROUTING' && (
                      <div className="space-y-4">
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">
                            Routage Conditionnel du Flux
                          </h4>
                          <p className="text-xs text-slate-500">
                            Définissez vers quelle étape le prospect est dirigé après action ou
                            refus.
                          </p>
                        </div>

                        <div className="space-y-3 max-w-lg">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Étape suivante par défaut (Succès / Achat) :
                            </label>
                            <select
                              value={selectedStep.nextStepId || ''}
                              onChange={(e) =>
                                handleUpdateStepRouting(selectedStep.id, {
                                  nextStepId: e.target.value || null,
                                })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                            >
                              <option value="">Étape suivante dans la liste (par défaut)</option>
                              {funnel.steps
                                .filter((s) => s.id !== selectedStep.id)
                                .map((other) => (
                                  <option key={other.id} value={other.id}>
                                    {other.name} ({other.slug})
                                  </option>
                                ))}
                            </select>
                          </div>

                          {(selectedStep.type === 'UPSELL' || selectedStep.type === 'DOWNSELL') && (
                            <div>
                              <label className="block text-xs font-bold text-rose-700 mb-1">
                                Étape alternative en cas de refus (Non merci) :
                              </label>
                              <select
                                value={selectedStep.altStepId || ''}
                                onChange={(e) =>
                                  handleUpdateStepRouting(selectedStep.id, {
                                    altStepId: e.target.value || null,
                                  })
                                }
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                              >
                                <option value="">
                                  Aucune (Rediriger vers la page de remerciement)
                                </option>
                                {funnel.steps
                                  .filter((s) => s.id !== selectedStep.id)
                                  .map((other) => (
                                    <option key={other.id} value={other.id}>
                                      {other.name} ({other.slug})
                                    </option>
                                  ))}
                              </select>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400">
                  Sélectionnez une étape dans la liste de gauche pour la configurer.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: LEADS & SALES (Contacts & Ventes du tunnel) */}
      {activeTab === 'LEADS_SALES' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Contacts Capturés & Commandes Récentes
              </h2>
              <p className="text-xs text-slate-500">
                Historique en direct des prospects qualifiés et des paiements reçus via ce tunnel.
              </p>
            </div>
          </div>

          {loadingAnalytics ? (
            <div className="p-12 text-center text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
              <p className="text-xs">Chargement des conversions...</p>
            </div>
          ) : !analyticsData?.recentEvents || analyticsData.recentEvents.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border-2 border-dashed border-slate-200 bg-white">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h4 className="font-bold text-slate-800 text-sm">
                Aucune conversion enregistrée pour le moment
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Partagez le lien de votre tunnel pour commencer à collecter des inscrits et des
                commandes.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Événement</th>
                    <th className="px-5 py-3">Étape</th>
                    <th className="px-5 py-3">Contact</th>
                    <th className="px-5 py-3 text-right">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {analyticsData.recentEvents.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3.5 text-slate-500 whitespace-nowrap">
                        {new Date(ev.createdAt).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                            ev.eventType === 'PURCHASE'
                              ? 'bg-emerald-100 text-emerald-800'
                              : ev.eventType === 'OPTIN'
                                ? 'bg-indigo-100 text-indigo-800'
                                : ev.eventType === 'UPSELL_ACCEPT'
                                  ? 'bg-purple-100 text-purple-800'
                                  : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {ev.eventType}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-900">{ev.stepName}</td>
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900">{ev.contactName}</div>
                        {ev.contactPhone && (
                          <div className="text-[11px] text-slate-500 font-mono">
                            {ev.contactPhone}
                          </div>
                        )}
                        {ev.contactEmail && (
                          <div className="text-[11px] text-slate-400">{ev.contactEmail}</div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-black text-indigo-950 text-right">
                        {ev.revenueXof > 0 ? `${ev.revenueXof.toLocaleString('fr-FR')} F CFA` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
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
                  <option value="SALES">Page de Vente (Présentation)</option>
                  <option value="CHECKOUT">Bon de Commande (avec Order Bump)</option>
                  <option value="UPSELL">Upsell en 1 Clic</option>
                  <option value="DOWNSELL">Downsell (Alternative allégée)</option>
                  <option value="THANK_YOU">Page de Remerciement</option>
                  <option value="WEBINAR">Salle de Webinaire / Vidéo</option>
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

      {/* FULL VISUAL BLOCK EDITOR (Système.io style) */}
      {isEditingBlocks && editingStep && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-indigo-100 text-indigo-700">
                    <Palette className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="text-lg font-black text-slate-900">
                      Éditeur de Page — {editingStep.name}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Personnalisez les blocs de conversion, vidéos et formulaires de cette étape.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`/f/${orgSlug}/${funnel.slug}/${editingStep.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-white text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-all"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Aperçu</span>
                </a>

                <button
                  type="button"
                  onClick={handleSaveBlocks}
                  disabled={savingBlocks}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/20 inline-flex items-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {savingBlocks ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Enregistrement...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Enregistrer la page</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => setIsEditingBlocks(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {saveSuccessMsg && (
              <div className="p-3 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>
                  Page enregistrée avec succès ! Les modifications sont actives en direct.
                </span>
              </div>
            )}

            {/* Editor Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {/* Blocks list */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Blocs présents sur la page ({stepBlocks.length})
                  </h3>
                </div>

                {stepBlocks.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50">
                    <Palette className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-bold text-slate-700">Aucun bloc sur cette étape</p>
                    <p className="text-xs text-slate-500 mt-1 mb-4">
                      Sélectionnez un bloc ci-dessous pour construire le contenu de votre page.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {stepBlocks.map((block, idx) => {
                      const isExpanded = expandedBlockIndex === idx;
                      const blockKind =
                        (block.kind as string) || (block.blockType as string) || 'hero';
                      const blockProps = (block.props as Record<string, unknown>) || {};
                      return (
                        <div
                          key={(block.id as string) || idx}
                          className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm"
                        >
                          <div
                            onClick={() => setExpandedBlockIndex(isExpanded ? null : idx)}
                            className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold">
                                {idx + 1}
                              </span>
                              <div>
                                <h4 className="text-sm font-bold text-slate-900">
                                  {(block.title as string) ||
                                    (blockProps.headline as string) ||
                                    blockKind.toUpperCase()}
                                </h4>
                                <span className="text-[10px] font-bold text-slate-400 uppercase">
                                  {blockKind}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveBlock(idx, -1);
                                }}
                                disabled={idx === 0}
                                className="p-1 rounded text-slate-400 hover:text-slate-600 disabled:opacity-20 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveBlock(idx, 1);
                                }}
                                disabled={idx === stepBlocks.length - 1}
                                className="p-1 rounded text-slate-400 hover:text-slate-600 disabled:opacity-20 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveBlock(idx);
                                }}
                                className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                              <span className="p-1 text-slate-400">
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                )}
                              </span>
                            </div>
                          </div>

                          {/* Editable fields when expanded */}
                          {isExpanded && (
                            <div className="p-4 border-t border-slate-100 bg-slate-50/50 space-y-3 text-xs">
                              <div>
                                <label className="block font-bold text-slate-700 mb-1">
                                  Titre principal
                                </label>
                                <input
                                  type="text"
                                  value={
                                    (block.title as string) || (blockProps.headline as string) || ''
                                  }
                                  onChange={(e) => {
                                    if (block.props) {
                                      handleUpdateBlockProp(idx, 'props', {
                                        ...blockProps,
                                        headline: e.target.value,
                                      });
                                    } else {
                                      handleUpdateBlockProp(idx, 'title', e.target.value);
                                    }
                                  }}
                                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800"
                                />
                              </div>

                              {(block.subtitle !== undefined ||
                                blockProps.subheadline !== undefined) && (
                                <div>
                                  <label className="block font-bold text-slate-700 mb-1">
                                    Sous-titre / Description
                                  </label>
                                  <textarea
                                    rows={2}
                                    value={
                                      (block.subtitle as string) ||
                                      (blockProps.subheadline as string) ||
                                      ''
                                    }
                                    onChange={(e) => {
                                      if (block.props) {
                                        handleUpdateBlockProp(idx, 'props', {
                                          ...blockProps,
                                          subheadline: e.target.value,
                                        });
                                      } else {
                                        handleUpdateBlockProp(idx, 'subtitle', e.target.value);
                                      }
                                    }}
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800"
                                  />
                                </div>
                              )}

                              {(block.ctaLabel !== undefined ||
                                block.label !== undefined ||
                                blockProps.submitLabel !== undefined ||
                                blockProps.acceptLabel !== undefined) && (
                                <div>
                                  <label className="block font-bold text-slate-700 mb-1">
                                    Texte du bouton d&apos;action
                                  </label>
                                  <input
                                    type="text"
                                    value={
                                      (block.ctaLabel as string) ||
                                      (block.label as string) ||
                                      (blockProps.submitLabel as string) ||
                                      (blockProps.acceptLabel as string) ||
                                      ''
                                    }
                                    onChange={(e) => {
                                      if (blockProps.submitLabel !== undefined) {
                                        handleUpdateBlockProp(idx, 'props', {
                                          ...blockProps,
                                          submitLabel: e.target.value,
                                        });
                                      } else if (blockProps.acceptLabel !== undefined) {
                                        handleUpdateBlockProp(idx, 'props', {
                                          ...blockProps,
                                          acceptLabel: e.target.value,
                                        });
                                      } else if (block.ctaLabel !== undefined) {
                                        handleUpdateBlockProp(idx, 'ctaLabel', e.target.value);
                                      } else {
                                        handleUpdateBlockProp(idx, 'label', e.target.value);
                                      }
                                    }}
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800"
                                  />
                                </div>
                              )}

                              {(block.videoUrl !== undefined ||
                                blockProps.videoUrl !== undefined) && (
                                <div>
                                  <label className="block font-bold text-slate-700 mb-1">
                                    URL de la vidéo (YouTube / Vimeo / Cloudinary)
                                  </label>
                                  <input
                                    type="text"
                                    value={
                                      (block.videoUrl as string) ||
                                      (blockProps.videoUrl as string) ||
                                      ''
                                    }
                                    onChange={(e) => {
                                      if (block.props) {
                                        handleUpdateBlockProp(idx, 'props', {
                                          ...blockProps,
                                          videoUrl: e.target.value,
                                        });
                                      } else {
                                        handleUpdateBlockProp(idx, 'videoUrl', e.target.value);
                                      }
                                    }}
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 font-mono"
                                  />
                                </div>
                              )}

                              {(blockProps.applyTag !== undefined ||
                                (block as Record<string, unknown>).applyTag !== undefined) && (
                                <div>
                                  <label className="block font-bold text-slate-700 mb-1">
                                    Tag CRM auto-attribué
                                  </label>
                                  <input
                                    type="text"
                                    value={
                                      (blockProps.applyTag as string) ||
                                      ((block as Record<string, unknown>).applyTag as string) ||
                                      ''
                                    }
                                    onChange={(e) => {
                                      if (block.props) {
                                        handleUpdateBlockProp(idx, 'props', {
                                          ...blockProps,
                                          applyTag: e.target.value,
                                        });
                                      } else {
                                        handleUpdateBlockProp(idx, 'applyTag', e.target.value);
                                      }
                                    }}
                                    placeholder="ex: PROSPECT_QUALIFIE"
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 font-mono"
                                  />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Add block drawer */}
              <div className="pt-4 border-t border-slate-200">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  + Ajouter un bloc à cette étape
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleAddBlock('optin_form')}
                    className="p-3 rounded-2xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/30 text-left transition-all group cursor-pointer"
                  >
                    <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 inline-block mb-1 group-hover:scale-110 transition-transform">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <h5 className="font-bold text-slate-900 text-xs">Capture WhatsApp</h5>
                    <p className="text-[10px] text-slate-500 line-clamp-1">Formulaire Optin</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddBlock('vsl_video')}
                    className="p-3 rounded-2xl border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/30 text-left transition-all group cursor-pointer"
                  >
                    <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 inline-block mb-1 group-hover:scale-110 transition-transform">
                      <Video className="w-4 h-4" />
                    </span>
                    <h5 className="font-bold text-slate-900 text-xs">Vidéo VSL & Pitch</h5>
                    <p className="text-[10px] text-slate-500 line-clamp-1">Lecteur + CTA différé</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddBlock('checkout_bump')}
                    className="p-3 rounded-2xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/30 text-left transition-all group cursor-pointer"
                  >
                    <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600 inline-block mb-1 group-hover:scale-110 transition-transform">
                      <CreditCard className="w-4 h-4" />
                    </span>
                    <h5 className="font-bold text-slate-900 text-xs">Bon de Commande</h5>
                    <p className="text-[10px] text-slate-500 line-clamp-1">Avec Order Bump</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddBlock('upsell_decision')}
                    className="p-3 rounded-2xl border border-slate-200 hover:border-purple-500 hover:bg-purple-50/30 text-left transition-all group cursor-pointer"
                  >
                    <span className="p-1.5 rounded-lg bg-purple-50 text-purple-600 inline-block mb-1 group-hover:scale-110 transition-transform">
                      <Tag className="w-4 h-4" />
                    </span>
                    <h5 className="font-bold text-slate-900 text-xs">Upsell / Downsell</h5>
                    <p className="text-[10px] text-slate-500 line-clamp-1">Décision post-achat</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddBlock('countdown_timer')}
                    className="p-3 rounded-2xl border border-slate-200 hover:border-amber-500 hover:bg-amber-50/30 text-left transition-all group cursor-pointer"
                  >
                    <span className="p-1.5 rounded-lg bg-amber-50 text-amber-600 inline-block mb-1 group-hover:scale-110 transition-transform">
                      <Clock className="w-4 h-4" />
                    </span>
                    <h5 className="font-bold text-slate-900 text-xs">Compte à Rebours</h5>
                    <p className="text-[10px] text-slate-500 line-clamp-1">Urgence Evergreen</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddBlock('social_proof')}
                    className="p-3 rounded-2xl border border-slate-200 hover:border-slate-500 hover:bg-slate-50 text-left transition-all group cursor-pointer"
                  >
                    <span className="p-1.5 rounded-lg bg-slate-100 text-slate-600 inline-block mb-1 group-hover:scale-110 transition-transform">
                      <Users className="w-4 h-4" />
                    </span>
                    <h5 className="font-bold text-slate-900 text-xs">Preuve Sociale</h5>
                    <p className="text-[10px] text-slate-500 line-clamp-1">Avis & Témoignages</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddBlock('faq_accordion')}
                    className="p-3 rounded-2xl border border-slate-200 hover:border-slate-500 hover:bg-slate-50 text-left transition-all group cursor-pointer"
                  >
                    <span className="p-1.5 rounded-lg bg-slate-100 text-slate-600 inline-block mb-1 group-hover:scale-110 transition-transform">
                      <HelpCircle className="w-4 h-4" />
                    </span>
                    <h5 className="font-bold text-slate-900 text-xs">FAQ Accordéon</h5>
                    <p className="text-[10px] text-slate-500 line-clamp-1">Objections levées</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddBlock('hero')}
                    className="p-3 rounded-2xl border border-slate-200 hover:border-slate-500 hover:bg-slate-50 text-left transition-all group cursor-pointer"
                  >
                    <span className="p-1.5 rounded-lg bg-slate-100 text-slate-600 inline-block mb-1 group-hover:scale-110 transition-transform">
                      <FileText className="w-4 h-4" />
                    </span>
                    <h5 className="font-bold text-slate-900 text-xs">En-tête Hero</h5>
                    <p className="text-[10px] text-slate-500 line-clamp-1">Titre & CTA</p>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
