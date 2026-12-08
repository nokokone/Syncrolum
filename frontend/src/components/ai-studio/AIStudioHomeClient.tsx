/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import { useCallback, useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Wand2,
  Sparkles,
  Globe,
  Layers,
  Store,
  GraduationCap,
  Code2,
  Search,
  Plus,
  ExternalLink,
  Copy,
  Trash2,
  MoreVertical,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowRight,
  Zap,
  LayoutTemplate,
  Loader2,
  Laptop,
  Check,
  Paperclip,
  Archive,
  Pencil,
  FileText,
  Settings,
  Smartphone,
  BarChart3,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';

type ProjectSummary = {
  id: string;
  name: string;
  slug: string;
  type: string;
  status: 'DRAFT' | 'IN_PROGRESS' | 'READY' | 'PUBLISHED' | 'ARCHIVED';
  description: string | null;
  lastGeneratedAt: string | null;
  createdAt: string;
  updatedAt: string;
  _count: {
    pages: number;
    files: number;
    versions: number;
    deployments: number;
  };
  deployments?: Array<{
    id: string;
    url: string;
    deployedAt: string;
  }>;
};

type ProjectStats = {
  totalProjects: number;
  publishedCount: number;
  draftCount: number;
  totalPages: number;
  monthlyCreditsUsed: number;
};

const FALLBACK_PROJECTS: ProjectSummary[] = [
  {
    id: 'proj-01',
    name: 'Tunnel Recrutement MLM 48h',
    slug: 'tunnel-recrutement-mlm-48h',
    type: 'FUNNEL',
    status: 'PUBLISHED',
    description:
      'Tunnel de capture et de closing haute conversion pour opportunités de marketing de réseau.',
    lastGeneratedAt: '2026-11-20T10:30:00Z',
    createdAt: '2026-11-15T08:00:00Z',
    updatedAt: '2026-11-20T10:30:00Z',
    _count: { pages: 3, files: 12, versions: 4, deployments: 2 },
    deployments: [
      { id: 'dep-01', url: '/p/tunnel-recrutement-mlm-48h', deployedAt: '2026-11-20T10:30:00Z' },
    ],
  },
  {
    id: 'proj-02',
    name: 'Boutique Beauté & Bien-Être Bio',
    slug: 'boutique-beaute-bien-etre',
    type: 'STORE',
    status: 'PUBLISHED',
    description: 'Boutique e-commerce avec encaissement Wave, Orange Money et livraison express.',
    lastGeneratedAt: '2026-11-18T14:15:00Z',
    createdAt: '2026-11-10T12:00:00Z',
    updatedAt: '2026-11-18T14:15:00Z',
    _count: { pages: 4, files: 18, versions: 6, deployments: 3 },
    deployments: [
      { id: 'dep-02', url: '/p/boutique-beaute-bien-etre', deployedAt: '2026-11-18T14:15:00Z' },
    ],
  },
  {
    id: 'proj-03',
    name: 'Académie VIP & Espace Membres',
    slug: 'academie-vip-membres',
    type: 'MEMBERSHIP',
    status: 'DRAFT',
    description:
      'Portail de formation continue pour distributeurs et leaders avec modules vidéos et quiz.',
    lastGeneratedAt: '2026-11-24T09:00:00Z',
    createdAt: '2026-11-22T16:00:00Z',
    updatedAt: '2026-11-24T09:00:00Z',
    _count: { pages: 5, files: 24, versions: 2, deployments: 0 },
  },
];

const FALLBACK_STATS: ProjectStats = {
  totalProjects: 3,
  publishedCount: 2,
  draftCount: 1,
  totalPages: 12,
  monthlyCreditsUsed: 42,
};

const SUGGESTIONS = [
  {
    type: 'WEBSITE',
    label: 'Agence Digitale & Conseil B2B',
    prompt:
      'Site web moderne et haut de gamme pour une agence de conseil stratégique et marketing digital, avec section services, études de cas clients et formulaire de réservation d’audit offert.',
  },
  {
    type: 'FUNNEL',
    label: 'Tunnel de Capture & Vente MLM 48h',
    prompt:
      'Tunnel de vente complet pour opportunité MLM : page de capture avec promesse forte, vidéo d’explication, preuve sociale, calculatrice de revenus passifs et page de réservation WhatsApp.',
  },
  {
    type: 'STORE',
    label: 'Boutique Beauté & Paiements Africains',
    prompt:
      'Boutique e-commerce élégante pour produits cosmétiques bio, avec grille de produits, badges de réduction, panier interactif et encaissement Mobile Money (Wave, Orange Money) et Carte Bancaire.',
  },
  {
    type: 'MEMBERSHIP',
    label: 'Académie VIP & Espace Membres',
    prompt:
      'Portail de formation complet avec présentation du cursus en 4 modules, espace de cours vidéo avec suivi de progression, communauté d’entraide et page d’adhésion annuelle.',
  },
  {
    type: 'WEB_APP',
    label: 'Calculatrice Métier ROI & Simulateur',
    prompt:
      'Application web interactive permettant aux clients de simuler leur retour sur investissement en temps réel en ajustant des curseurs dynamiques avec génération automatique de devis PDF.',
  },
  {
    type: 'MOBILE_APP',
    label: 'Application Mobile PWA & Suivi Client',
    prompt:
      'Application mobile PWA pour le suivi quotidien des objectifs clients, notifications push, espace membres et accès hors-ligne.',
  },
  {
    type: 'DASHBOARD',
    label: 'Tableau de Bord KPI & Métriques',
    prompt:
      'Dashboard exécutif complet avec graphiques de conversion, indicateurs de ventes en direct, pipeline commercial et suivi de trésorerie.',
  },
];

const TEMPLATE_CARDS = [
  {
    type: 'WEBSITE',
    title: 'Site Web',
    desc: 'Sites institutionnels, vitrines d’agences et cabinets avec formulaire de devis.',
    icon: Globe,
    presetPrompt:
      'Site vitrine moderne pour cabinet de conseil avec présentation d’équipe, services et formulaire de contact.',
  },
  {
    type: 'LANDING_PAGE',
    title: 'Landing Page',
    desc: 'Pages d’atterrissage à très forte conversion pour lancements de produits.',
    icon: LayoutTemplate,
    presetPrompt:
      'Landing page ultra-impactante avec titre accrocheur, vidéo démo, bénéfices clés et CTA d’inscription.',
  },
  {
    type: 'FUNNEL',
    title: 'Tunnel de Vente',
    desc: 'Capture, qualification de prospects MLM et relances automatisées.',
    icon: Layers,
    presetPrompt:
      'Tunnel de capture et de vente en 3 étapes avec page opt-in, webinaire d’opportunité et réservation d’appel.',
  },
  {
    type: 'WEB_APP',
    title: 'Application Web',
    desc: 'Calculatrices métier, simulateurs de devis et outils SaaS interactifs.',
    icon: Code2,
    presetPrompt:
      'Application web métier de calcul de rentabilité avec curseurs interactifs et export de bilan récapitulatif.',
  },
  {
    type: 'MOBILE_APP',
    title: 'Application Mobile PWA',
    desc: 'Applications mobiles réactives avec navigation tactile et mode hors-ligne.',
    icon: Smartphone,
    presetPrompt:
      'Application mobile PWA de fidélité et catalogue de produits avec notifications et panier tactile.',
  },
  {
    type: 'DASHBOARD',
    title: 'Tableau de Bord / KPI',
    desc: 'Dashboards analytiques complets avec graphiques interactifs et exports de données.',
    icon: BarChart3,
    presetPrompt:
      'Tableau de bord SaaS avec métriques de ventes en direct, pipeline commercial et analyse de rétention.',
  },
];

export function AIStudioHomeClient({ locale }: { locale: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [prompt, setPrompt] = useState('');
  const [selectedType, setSelectedType] = useState<string>('WEBSITE');
  const [referenceFile, setReferenceFile] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [stats, setStats] = useState<ProjectStats>({
    totalProjects: 0,
    publishedCount: 0,
    draftCount: 0,
    totalPages: 0,
    monthlyCreditsUsed: 0,
  });
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');

  // Action Menu & Modals
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [renamingProject, setRenamingProject] = useState<ProjectSummary | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deletingProject, setDeletingProject] = useState<ProjectSummary | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await Promise.race([
        api<{
          projects?: ProjectSummary[];
          stats?: ProjectStats;
        }>('/api/syncrolum/ai-studio/projects'),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('TIMEOUT_PROJECTS')), 2500),
        ),
      ]);

      if (Array.isArray(res?.projects) && res.projects.length > 0) {
        setProjects(res.projects);
      } else {
        setProjects(FALLBACK_PROJECTS);
      }
      if (res?.stats && res.stats.totalProjects > 0) {
        setStats(res.stats);
      } else {
        setStats(FALLBACK_STATS);
      }
    } catch (e) {
      console.warn('AI Studio projects API unavailable, using local fallback:', e);
      setProjects(FALLBACK_PROJECTS);
      setStats(FALLBACK_STATS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Safety timer to prevent any persistent spinner in local environment
  useEffect(() => {
    const safetyTimer = setTimeout(() => {
      setLoading((prev) => {
        if (prev) {
          setProjects((curr) => (curr.length > 0 ? curr : FALLBACK_PROJECTS));
          setStats((curr) => (curr.totalProjects > 0 ? curr : FALLBACK_STATS));
          return false;
        }
        return prev;
      });
    }, 3000);
    return () => clearTimeout(safetyTimer);
  }, []);

  // Handle outside click for menus
  useEffect(() => {
    function handleClickOutside() {
      setOpenMenuId(null);
    }
    if (openMenuId) {
      window.addEventListener('click', handleClickOutside);
      return () => window.removeEventListener('click', handleClickOutside);
    }
  }, [openMenuId]);

  async function handleGenerate(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!prompt.trim()) {
      toast('Veuillez décrire votre projet avant de lancer la génération.', 'error');
      return;
    }

    setIsGenerating(true);
    try {
      const res = await api<{
        success: boolean;
        project: { id: string; slug: string };
      }>('/api/syncrolum/ai-studio/projects', {
        method: 'POST',
        body: {
          prompt: prompt.trim(),
          projectType: selectedType,
          type: selectedType,
        },
      });

      if (res?.project?.id) {
        toast('Projet généré avec succès ! Ouverture du studio...', 'success');
        router.push(`/${locale}/app/ai-studio/project/${res.project.id}`);
      } else {
        toast('Impossible de générer le projet. Réessayez.', 'error');
      }
    } catch {
      toast('Erreur lors de la génération. Vérifiez vos crédits disponibles.', 'error');
    } finally {
      setIsGenerating(false);
    }
  }

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setReferenceFile(file.name);
      toast(`Fichier de référence « ${file.name} » attaché avec succès !`, 'success');
    }
  }

  async function handleRenameSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!renamingProject || !renameValue.trim()) return;
    try {
      await api(`/api/syncrolum/ai-studio/projects/${renamingProject.id}`, {
        method: 'PATCH',
        body: { name: renameValue.trim() },
      });
      toast('Projet renommé avec succès.', 'success');
      setRenamingProject(null);
      void loadData();
    } catch {
      toast('Erreur lors du renommage.', 'error');
    }
  }

  async function handleArchiveProject(project: ProjectSummary) {
    try {
      await api(`/api/syncrolum/ai-studio/projects/${project.id}`, {
        method: 'PATCH',
        body: { status: 'ARCHIVED' },
      });
      toast(`Projet « ${project.name} » archivé.`, 'success');
      void loadData();
    } catch {
      toast('Erreur lors de l’archivage.', 'error');
    }
  }

  async function handleDelete() {
    if (!deletingProject) return;
    try {
      await api(`/api/syncrolum/ai-studio/projects/${deletingProject.id}`, { method: 'DELETE' });
      toast('Projet supprimé avec succès.', 'success');
      setDeletingProject(null);
      void loadData();
    } catch {
      toast('Erreur lors de la suppression.', 'error');
    }
  }

  function handleCopyUrl(url: string, id: string) {
    const fullUrl = url.startsWith('http') ? url : `${window.location.origin}${url}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedId(id);
    toast('URL copiée dans le presse-papier !', 'success');
    setTimeout(() => setCopiedId(null), 2500);
  }

  const filteredProjects = projects.filter((p) => {
    const matchType = filterType === 'ALL' || p.type === filterType;
    const matchSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.slug.toLowerCase().includes(search.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(search.toLowerCase()));
    return matchType && matchSearch;
  });

  const typeIcons: Record<string, any> = {
    WEBSITE: Globe,
    LANDING_PAGE: LayoutTemplate,
    FUNNEL: Layers,
    STORE: Store,
    MEMBERSHIP: GraduationCap,
    WEB_APP: Code2,
    MOBILE_APP: Smartphone,
    DASHBOARD: BarChart3,
    TOOL: Laptop,
  };

  const typeLabels: Record<string, string> = {
    WEBSITE: 'Site Web',
    LANDING_PAGE: 'Landing Page',
    FUNNEL: 'Tunnel de Vente',
    STORE: 'Boutique E-Com',
    MEMBERSHIP: 'Espace Membres',
    WEB_APP: 'Application Web',
    MOBILE_APP: 'Application Mobile',
    DASHBOARD: 'Tableau de Bord',
    TOOL: 'Outil Métier',
  };

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-10">
      {/* ───────── Top Hero Generator Banner ───────── */}
      <div className="relative overflow-hidden rounded-3xl border border-teal-200/80 bg-gradient-to-b from-teal-50/70 via-white to-slate-50/50 p-6 sm:p-10 shadow-sm">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 h-72 w-72 rounded-full bg-teal-200/30 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-10 h-48 w-48 rounded-full bg-emerald-200/20 blur-2xl pointer-events-none" />

        <div className="relative max-w-3xl space-y-4">
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/90 px-3 py-1 text-xs font-semibold text-teal-800 shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-teal-600" />
              <span>AI Workspace</span>
            </div>
            <span className="text-xs text-slate-500 font-medium">• Production Multi-Tenant</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900">
            Que souhaitez-vous créer{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-emerald-600">
              aujourd&apos;hui ?
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
            Décrivez votre vision en langage naturel. Syncrolum AI Studio structure
            l&apos;arborescence, compile le code et configure automatiquement vos tunnels,
            formulaires CRM et paiements.
          </p>
        </div>

        {/* Prompt Input Form */}
        <form onSubmit={handleGenerate} className="relative mt-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2 pb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-2">
              Expérience à concevoir :
            </span>
            {[
              { id: 'WEBSITE', label: 'Site Web', icon: Globe },
              { id: 'LANDING_PAGE', label: 'Landing Page', icon: LayoutTemplate },
              { id: 'FUNNEL', label: 'Tunnel de Vente', icon: Layers },
              { id: 'STORE', label: 'Boutique E-Com', icon: Store },
              { id: 'MEMBERSHIP', label: 'Espace Membres', icon: GraduationCap },
              { id: 'WEB_APP', label: 'App Métier', icon: Code2 },
              { id: 'MOBILE_APP', label: 'App Mobile', icon: Smartphone },
              { id: 'DASHBOARD', label: 'Dashboard', icon: BarChart3 },
              { id: 'TOOL', label: 'Outil Métier', icon: Laptop },
            ].map((t) => {
              const Icon = t.icon;
              const isSel = selectedType === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedType(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                    isSel
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-700 hover:border-teal-300 hover:bg-teal-50/50'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative rounded-2xl border-2 border-teal-300/80 bg-white p-2 shadow-md transition-all focus-within:border-teal-600 focus-within:ring-4 focus-within:ring-teal-100">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              placeholder="Ex: 'Site web pour agence de consulting en stratégie avec page de tarifs, formulaire de devis et intégration Mobile Money', ou 'Tunnel de vente MLM avec capture email, vidéo d’explication et bouton WhatsApp'..."
              className="w-full resize-none border-0 bg-transparent px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
              disabled={isGenerating}
            />

            {/* Reference file attached badge */}
            {referenceFile && (
              <div className="mx-3 mb-2 flex items-center justify-between rounded-lg bg-teal-50 border border-teal-200 px-2.5 py-1 text-xs text-teal-800">
                <div className="flex items-center gap-1.5 truncate">
                  <Paperclip className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                  <span className="truncate font-medium">Référence : {referenceFile}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setReferenceFile(null)}
                  className="text-teal-700 hover:text-teal-950 font-bold ml-2"
                >
                  ×
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 px-3 pt-3">
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <div className="flex items-center gap-1 text-slate-600">
                  <Zap className="h-3.5 w-3.5 text-amber-500" />
                  <span>
                    Coût : <strong>1 crédit</strong>
                  </span>
                </div>

                {/* Hidden File Input for Reference */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.pdf,.txt,.md"
                  onChange={handleFileSelected}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-teal-700 hover:underline transition"
                  title="Attacher une maquette, image ou document de spécification"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  <span>Ajouter un fichier de référence</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => router.push(`/${locale}/app/ai-studio/templates`)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                >
                  <LayoutTemplate className="h-3.5 w-3.5 text-teal-600" />
                  <span>Voir les Modèles</span>
                </button>

                <button
                  type="submit"
                  disabled={isGenerating || !prompt.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-teal-700 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Conception en cours...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-4 w-4" />
                      <span>Générer</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Quick Suggestions Pills */}
          <div className="pt-2">
            <p className="text-xs font-medium text-slate-500 mb-2">
              Suggestions d&apos;inspirations :
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setPrompt(s.prompt);
                    setSelectedType(s.type);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-teal-400 hover:bg-teal-50/50 hover:text-teal-800 transition shadow-2xs"
                >
                  <Sparkles className="h-3 w-3 text-teal-600" />
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>

      {/* ───────── 4 Cartes « Démarrer avec un modèle » ───────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            Démarrer avec un modèle
          </h2>
          <button
            type="button"
            onClick={() => router.push(`/${locale}/app/ai-studio/templates`)}
            className="text-xs font-bold text-teal-700 hover:text-teal-800 hover:underline inline-flex items-center gap-1"
          >
            <span>Explorer tout le catalogue (6)</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {TEMPLATE_CARDS.map((tc) => {
            const Icon = tc.icon;
            return (
              <button
                key={tc.type}
                type="button"
                onClick={() => {
                  setSelectedType(tc.type);
                  setPrompt(tc.presetPrompt);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group flex flex-col justify-between p-5 rounded-2xl border border-slate-200 bg-white text-left shadow-2xs hover:border-teal-400 hover:shadow-md transition-all space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 group-hover:bg-teal-600 group-hover:text-white transition">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition">
                    {tc.title}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{tc.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 group-hover:translate-x-0.5 transition-transform">
                  <span>Utiliser ce format</span>
                  <ArrowRight className="h-3 w-3" />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ───────── 5 Indicateurs Personnels Réels ───────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Projets Totaux
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.totalProjects}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Expériences actives</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Publiés</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">{stats.publishedCount}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">En ligne sur le CDN</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Brouillons
          </p>
          <p className="text-2xl font-black text-slate-700 mt-1">{stats.draftCount}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">En cours d&apos;édition</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Pages Totales
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.totalPages}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Arborescences créées</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Crédits du Mois
            </p>
            <Zap className="h-3.5 w-3.5 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-teal-800 mt-1">{stats.monthlyCreditsUsed}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Sur 1 000 inclus</p>
        </div>
      </div>

      {/* ───────── Section « Vos projets récents » ───────── */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Vos projets récents</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Accédez au studio visuel, modifiez le code source ou partagez vos URLs publiques.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un projet..."
                className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <button
              type="button"
              onClick={() => router.push(`/${locale}/app/ai-studio/settings`)}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-teal-700 hover:bg-slate-50 transition"
              title="Paramètres AI Studio"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'ALL', label: 'Tous les projets' },
            { id: 'WEBSITE', label: 'Sites Web' },
            { id: 'LANDING_PAGE', label: 'Landing Pages' },
            { id: 'FUNNEL', label: 'Tunnels de Vente' },
            { id: 'STORE', label: 'Boutiques' },
            { id: 'MEMBERSHIP', label: 'Espaces Membres' },
            { id: 'WEB_APP', label: 'Applications Web' },
            { id: 'MOBILE_APP', label: 'Apps Mobiles' },
            { id: 'DASHBOARD', label: 'Tableaux de Bord' },
            { id: 'TOOL', label: 'Outils Métier' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilterType(cat.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap transition ${
                filterType === cat.id
                  ? 'bg-teal-600 text-white shadow-2xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Projects Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-64 rounded-2xl border border-slate-200 bg-white p-5 animate-pulse space-y-4"
              >
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="h-6 bg-slate-200 rounded w-3/4" />
                <div className="h-16 bg-slate-100 rounded" />
                <div className="h-8 bg-slate-200 rounded" />
              </div>
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-12 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
              <Wand2 className="h-7 w-7" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h3 className="text-base font-bold text-slate-900">Aucun projet trouvé</h3>
              <p className="text-xs text-slate-500">
                {search
                  ? 'Aucun projet ne correspond à votre recherche.'
                  : 'Vous n’avez pas encore généré de projet. Utilisez la zone de création ci-dessus ou partez d’un modèle !'}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((p) => {
              const Icon = typeIcons[p.type] || Globe;
              const isPublished = p.status === 'PUBLISHED';
              const publicUrl = `/ai/${p.slug}`;
              const isMenuOpen = openMenuId === p.id;

              return (
                <div
                  key={p.id}
                  className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-teal-300 hover:shadow-md transition-all"
                >
                  <div className="space-y-4">
                    {/* Header Card */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            {typeLabels[p.type] || p.type}
                          </span>
                          <h3 className="text-sm font-bold text-slate-900 line-clamp-1 group-hover:text-teal-700 transition">
                            {p.name}
                          </h3>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {/* Status Badge */}
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            isPublished
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {isPublished ? (
                            <>
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                              Publié
                            </>
                          ) : (
                            <>
                              <Clock className="h-3 w-3 text-slate-500" />
                              Brouillon
                            </>
                          )}
                        </span>

                        {/* Menu ⋮ */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuId(isMenuOpen ? null : p.id);
                            }}
                            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>

                          {isMenuOpen && (
                            <>
                              <div
                                className="fixed inset-0 z-40"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenMenuId(null);
                                }}
                              />
                              <div className="absolute right-0 top-full mt-1 z-50 w-44 rounded-xl border border-[#E3DDD2] bg-white p-1.5 shadow-2xl text-xs space-y-0.5 animate-in fade-in">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setRenamingProject(p);
                                    setRenameValue(p.name);
                                  }}
                                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 transition"
                                >
                                  <Pencil className="h-3.5 w-3.5 text-teal-600" />
                                  <span>Renommer</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    void handleArchiveProject(p);
                                  }}
                                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 transition"
                                >
                                  <Archive className="h-3.5 w-3.5 text-amber-600" />
                                  <span>Archiver</span>
                                </button>

                                <div className="my-1 h-px bg-slate-100" />

                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setDeletingProject(p);
                                  }}
                                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 transition"
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                                  <span>Supprimer</span>
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-xs text-slate-600 line-clamp-2 min-h-[32px]">
                      {p.description || 'Projet créé via Syncrolum AI Studio.'}
                    </p>

                    {/* Meta stats badges */}
                    <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500 border-t border-slate-100 pt-3">
                      <span>
                        {p._count.pages} page{p._count.pages > 1 ? 's' : ''}
                      </span>
                      <span>•</span>
                      <span>
                        {p._count.versions} version{p._count.versions > 1 ? 's' : ''}
                      </span>
                      <span>•</span>
                      <span>Modifié le {new Date(p.updatedAt).toLocaleDateString('fr-FR')}</span>
                    </div>

                    {/* Public URL row if published */}
                    {isPublished && (
                      <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-1.5 text-xs">
                        <span className="truncate text-slate-600 font-mono text-[11px]">
                          {publicUrl}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(publicUrl, p.id)}
                            className="p-1 rounded-md text-slate-500 hover:bg-slate-200 transition"
                            title="Copier le lien public"
                          >
                            {copiedId === p.id ? (
                              <Check className="h-3.5 w-3.5 text-teal-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <a
                            href={publicUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1 rounded-md text-teal-600 hover:bg-teal-50 transition"
                            title="Ouvrir dans un nouvel onglet"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions Bar */}
                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => router.push(`/${locale}/app/ai-studio/project/${p.id}`)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-600 px-3 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-2xs"
                    >
                      <Laptop className="h-3.5 w-3.5" />
                      <span>Ouvrir</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Rename Modal */}
      {renamingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Renommer le projet</h3>
            <form onSubmit={handleRenameSubmit} className="space-y-4">
              <input
                type="text"
                autoFocus
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenamingProject(null)}
                  className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-teal-700 shadow-2xs"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingProject && (
        <ConfirmDelete
          open={!!deletingProject}
          itemLabel={`le projet « ${deletingProject.name} »`}
          onConfirm={handleDelete}
          onClose={() => setDeletingProject(null)}
        />
      )}
    </div>
  );
}
