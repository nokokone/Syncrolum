'use client';

import { useCallback, useEffect, useState } from 'react';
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
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';

type ProjectSummary = {
  id: string;
  name: string;
  slug: string;
  type: string;
  status: 'DRAFT' | 'IN_PROGRESS' | 'PUBLISHED' | 'ARCHIVED';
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
  deployments: Array<{
    id: string;
    url: string;
    deployedAt: string;
  }>;
};

type UsageSummary = {
  totalCreditsConsumed: number;
  totalTokensConsumed: number;
  totalGenerations: number;
  quotaCreditsAvailable: number;
  remainingCredits: number;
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
];

export function AIStudioHomeClient({ locale }: { locale: string }) {
  const router = useRouter();
  const { toast } = useToast();

  const [prompt, setPrompt] = useState('');
  const [selectedType, setSelectedType] = useState<string>('WEBSITE');
  const [isGenerating, setIsGenerating] = useState(false);

  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');

  // Deletion
  const [deletingProject, setDeletingProject] = useState<ProjectSummary | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [projData, usageData] = await Promise.all([
        api<{ projects?: ProjectSummary[] }>('/api/syncrolum/ai-studio/projects').catch(() => ({
          projects: [],
        })),
        api<{ summary?: UsageSummary }>('/api/syncrolum/ai-studio/usage').catch(() => ({
          summary: null,
        })),
      ]);
      setProjects(Array.isArray(projData?.projects) ? projData.projects : []);
      if (usageData?.summary) setUsage(usageData.summary);
    } catch {
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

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
    FUNNEL: Layers,
    STORE: Store,
    MEMBERSHIP: GraduationCap,
    WEB_APP: Code2,
  };

  const typeLabels: Record<string, string> = {
    WEBSITE: 'Site Web',
    FUNNEL: 'Tunnel de Vente',
    STORE: 'Boutique E-Commerce',
    MEMBERSHIP: 'Espace Membres',
    WEB_APP: 'Application Métier',
  };

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-10">
      {/* ───────── Top Hero Generator Banner ───────── */}
      <div className="relative overflow-hidden rounded-3xl border border-teal-200/80 bg-gradient-to-b from-teal-50/70 via-white to-slate-50/50 p-6 sm:p-10 shadow-sm">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 h-72 w-72 rounded-full bg-teal-200/30 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-10 h-48 w-48 rounded-full bg-emerald-200/20 blur-2xl pointer-events-none" />

        <div className="relative max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/90 px-3 py-1 text-xs font-semibold text-teal-800 shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-teal-600" />
            <span>Syncrolum AI Studio • Version 2.0 Production</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900">
            Imaginez. Décrivez.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-emerald-600">
              Créez & Déployez.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
            Créez des sites web, tunnels de vente, boutiques et applications métier ultra-performants en
            quelques secondes grâce à l&apos;Intelligence Artificielle Syncrolum, 100 % connectés à votre CRM
            et vos paiements.
          </p>
        </div>

        {/* Prompt Input Form */}
        <form onSubmit={handleGenerate} className="relative mt-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2 pb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-2">
              Type d&apos;expérience :
            </span>
            {[
              { id: 'WEBSITE', label: 'Site Web', icon: Globe },
              { id: 'FUNNEL', label: 'Tunnel de Vente', icon: Layers },
              { id: 'STORE', label: 'Boutique E-Com', icon: Store },
              { id: 'MEMBERSHIP', label: 'Académie VIP', icon: GraduationCap },
              { id: 'WEB_APP', label: 'App Métier', icon: Code2 },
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
              placeholder="Décrivez votre vision en détail : audience cible, promesse principale, sections clés, coordonnées, passerelles de paiement, palette de couleurs..."
              className="w-full resize-none border-0 bg-transparent px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
              disabled={isGenerating}
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 px-3 pt-3">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Zap className="h-3.5 w-3.5 text-amber-500" />
                <span>
                  Coût estimé : <strong>1 crédit IA</strong> • Prêt en ~10 secondes
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => router.push(`/${locale}/app/ai-studio/templates`)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                >
                  <LayoutTemplate className="h-3.5 w-3.5 text-teal-600" />
                  <span>Partir d&apos;un Modèle</span>
                </button>

                <button
                  type="submit"
                  disabled={isGenerating || !prompt.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-teal-700 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Conception en cours...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-4 w-4" />
                      <span>Générer mon Projet</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Quick Suggestions Pills */}
          <div className="pt-2">
            <p className="text-xs font-medium text-slate-500 mb-2">Suggestions rapides à essayer :</p>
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

      {/* ───────── Stats & Credits Row ───────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Projets Créés</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{projects.length}</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
            <Layers className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Projets Publiés</p>
            <p className="text-2xl font-black text-slate-900 mt-1">
              {projects.filter((p) => p.status === 'PUBLISHED').length}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Crédits Disponibles</p>
            <p className="text-2xl font-black text-slate-900 mt-1">
              {usage?.remainingCredits ?? 1000}{' '}
              <span className="text-xs font-normal text-slate-400">/ {usage?.quotaCreditsAvailable ?? 1000}</span>
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
            <Zap className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Catalogue Modèles</p>
            <p className="text-2xl font-black text-slate-900 mt-1">6 Modèles</p>
          </div>
          <button
            type="button"
            onClick={() => router.push(`/${locale}/app/ai-studio/templates`)}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition"
            title="Voir les modèles"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* ───────── Projects Management Section ───────── */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Vos Réalisations & Projets IA</h2>
            <p className="text-xs text-slate-500 mt-1">
              Consultez, modifiez dans le studio visuel ou republiez vos projets à tout moment.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Search Input */}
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
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'ALL', label: 'Tous les projets' },
            { id: 'WEBSITE', label: 'Sites Web' },
            { id: 'FUNNEL', label: 'Tunnels de Vente' },
            { id: 'STORE', label: 'Boutiques' },
            { id: 'MEMBERSHIP', label: 'Espaces Membres' },
            { id: 'WEB_APP', label: 'Applications Métier' },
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
              <div key={i} className="h-64 rounded-2xl border border-slate-200 bg-white p-5 animate-pulse space-y-4">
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
                  : 'Vous n’avez pas encore généré de projet. Utilisez la boîte de création ci-dessus ou choisissez un modèle !'}
              </p>
            </div>
            {!search && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => router.push(`/${locale}/app/ai-studio/templates`)}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs"
                >
                  <LayoutTemplate className="h-4 w-4" />
                  <span>Explorer les Modèles</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((p) => {
              const Icon = typeIcons[p.type] || Globe;
              const isPublished = p.status === 'PUBLISHED';
              const publicUrl = `/ai/${p.slug}`;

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

                      {/* Status Badge */}
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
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
                    </div>

                    {/* Description */}
                    <p className="text-xs text-slate-600 line-clamp-2 min-h-[32px]">
                      {p.description || 'Projet créé via Syncrolum AI Studio.'}
                    </p>

                    {/* Meta stats badges */}
                    <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500 border-t border-slate-100 pt-3">
                      <span>{p._count.pages} page{p._count.pages > 1 ? 's' : ''}</span>
                      <span>•</span>
                      <span>{p._count.versions} version{p._count.versions > 1 ? 's' : ''}</span>
                      <span>•</span>
                      <span>{new Date(p.updatedAt).toLocaleDateString('fr-FR')}</span>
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
                      <span>Ouvrir dans le Studio</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeletingProject(p)}
                      className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 transition"
                      title="Supprimer le projet"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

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
