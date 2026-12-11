'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutTemplate,
  ArrowLeft,
  Sparkles,
  Globe,
  Layers,
  Store,
  GraduationCap,
  Code2,
  Calendar,
  CheckCircle2,
  ArrowRight,
  Loader2,
  Search,
  Users,
  Eye,
  Trash2,
  X,
  Smartphone,
  Tablet,
  Monitor,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

type TemplateItem = {
  id: string;
  name: string;
  title?: string;
  slug: string;
  category: string;
  projectType: string;
  description: string;
  niche: string;
  tags: string[];
  pagesCount: number;
  pages: Array<{ title: string; slug: string; isHomePage: boolean }>;
  isOfficial: boolean;
  isTeamTemplate: boolean;
  usageCount: number;
};

export function TemplatesCatalogClient({ locale }: { locale: string }) {
  const router = useRouter();
  const { toast } = useToast();

  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [scope, setScope] = useState<'ALL' | 'OFFICIAL' | 'TEAM'>('ALL');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<TemplateItem | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewActivePageIndex, setPreviewActivePageIndex] = useState(0);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const res = await api<{
        templates?: TemplateItem[];
        categories?: string[];
      }>(
        `/api/syncrolum/ai-studio/templates?scope=${scope}&category=${filterCategory}&search=${encodeURIComponent(search)}`,
      );
      setTemplates(res?.templates || []);
    } catch {
      toast('Impossible de charger le catalogue des modèles.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchTemplates();
  }, [scope, filterCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchTemplates();
  };

  async function handleApplyTemplate(template: TemplateItem) {
    setApplyingId(template.id);
    try {
      const res = await api<{ success: boolean; projectId: string; slug: string }>(
        '/api/syncrolum/ai-studio/templates',
        {
          method: 'POST',
          body: {
            action: 'instantiate',
            templateId: template.id,
            projectName: `${template.name} (${new Date().toLocaleDateString('fr-FR')})`,
          },
        },
      );

      if (res?.projectId) {
        toast('Modèle instancié avec succès ! Ouverture du studio...', 'success');
        router.push(`/${locale}/app/ai-studio/project/${res.projectId}`);
      }
    } catch {
      toast('Erreur lors de la création à partir du modèle.', 'error');
    } finally {
      setApplyingId(null);
    }
  }

  async function handleDeleteTeamTemplate(templateId: string) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce modèle d’équipe ?')) return;
    try {
      await api(`/api/syncrolum/ai-studio/templates/${templateId}`, {
        method: 'DELETE',
      });
      toast('Modèle d’équipe supprimé.', 'success');
      setTemplates((prev) => prev.filter((t) => t.id !== templateId));
    } catch {
      toast('Impossible de supprimer ce modèle.', 'error');
    }
  }

  const categoryLabels: Record<string, string> = {
    ALL: 'Toutes les catégories',
    BUSINESS: 'Business & Entreprise',
    MARKETING: 'Marketing & Tunnels',
    ECOMMERCE: 'E-Commerce & Boutiques',
    FORMATION: 'Formations & Académies',
    MLM: 'Marketing de Réseau (MLM)',
    WEB_APP: 'Applications Métier',
  };

  const typeIcons: Record<string, any> = {
    WEBSITE: Globe,
    LANDING_PAGE: LayoutTemplate,
    FUNNEL: Layers,
    STORE: Store,
    MEMBERSHIP: GraduationCap,
    MEMBERSHIP_PORTAL: GraduationCap,
    WEB_APP: Code2,
  };

  const typeLabels: Record<string, string> = {
    WEBSITE: 'Site Web',
    LANDING_PAGE: 'Landing Page',
    FUNNEL: 'Tunnel de Vente',
    STORE: 'Boutique E-Com',
    MEMBERSHIP: 'Espace Membre',
    MEMBERSHIP_PORTAL: 'Espace Membre',
    WEB_APP: 'Application Métier',
  };

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(`/${locale}/app/ai-studio`)}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition shadow-2xs"
            title="Retour au Studio"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <span>Bibliothèque des Modèles Prêts à Déployer</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-200 px-2 py-0.5 rounded-full">
                <Sparkles className="w-3 h-3" />
                Vrais Modèles Clés en Main
              </span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Instanciez des sites vitrines, tunnels de vente, boutiques et espaces membres 100%
              complets en un clic.
            </p>
          </div>
        </div>

        {/* Search bar */}
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un modèle..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-500 shadow-2xs"
          />
        </form>
      </div>

      {/* Scope Switcher: All / Official / Team */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
          <button
            type="button"
            onClick={() => setScope('ALL')}
            className={`px-3 py-1.5 font-bold rounded-lg transition ${
              scope === 'ALL'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tous les modèles
          </button>
          <button
            type="button"
            onClick={() => setScope('OFFICIAL')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-bold rounded-lg transition ${
              scope === 'OFFICIAL'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Modèles Officiels Syncrolum</span>
          </button>
          <button
            type="button"
            onClick={() => setScope('TEAM')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-bold rounded-lg transition ${
              scope === 'TEAM'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Modèles de l’Organisation</span>
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          {['ALL', 'BUSINESS', 'MARKETING', 'ECOMMERCE', 'FORMATION', 'MLM', 'WEB_APP'].map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition whitespace-nowrap ${
                  filterCategory === cat
                    ? 'bg-teal-50 text-teal-800 border border-teal-200'
                    : 'bg-white border border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                {categoryLabels[cat] || cat}
              </button>
            ),
          )}
        </div>
      </div>

      {/* Templates Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-72 rounded-2xl border border-slate-200 bg-white p-5 animate-pulse space-y-4"
            >
              <div className="h-4 bg-slate-200 rounded w-1/4" />
              <div className="h-6 bg-slate-200 rounded w-3/4" />
              <div className="h-20 bg-slate-100 rounded" />
              <div className="h-10 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
      ) : templates.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-2xl border border-slate-200 p-8 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-3">
            <LayoutTemplate className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Aucun modèle trouvé</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            Aucun modèle ne correspond à vos critères de recherche actuels.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterCategory('ALL');
              setScope('ALL');
              setSearch('');
            }}
            className="mt-4 px-4 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((tpl) => {
            const Icon = typeIcons[tpl.projectType] || Globe;
            const isApplying = applyingId === tpl.id;

            return (
              <div
                key={tpl.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs hover:border-teal-500 hover:shadow-md transition-all space-y-4 relative group"
              >
                <div className="space-y-3.5">
                  {/* Badge & Type */}
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800 border border-teal-200">
                      <Icon className="h-3.5 w-3.5 text-teal-600" />
                      <span>{typeLabels[tpl.projectType] || tpl.projectType}</span>
                    </span>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        {tpl.niche}
                      </span>
                      {tpl.isTeamTemplate && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTeamTemplate(tpl.id)}
                          className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 transition"
                          title="Supprimer ce modèle d'équipe"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Title & Desc */}
                  <div>
                    <h3 className="text-base font-bold text-slate-900 line-clamp-1">{tpl.name}</h3>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>

                  {/* Tags Pills */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(tpl.tags || []).map((tag, idx) => (
                      <span
                        key={idx}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                      >
                        ✓ {tag}
                      </span>
                    ))}
                  </div>

                  {/* Pages info */}
                  <div className="text-[11px] text-slate-500 border-t border-slate-100 pt-3">
                    <strong>
                      {tpl.pagesCount} page{tpl.pagesCount > 1 ? 's' : ''} incluse
                      {tpl.pagesCount > 1 ? 's' : ''} :
                    </strong>{' '}
                    {tpl.pages.map((p) => p.title).join(', ')}
                  </div>
                </div>

                {/* Actions: Aperçu & Instancier */}
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewTemplate(tpl);
                      setPreviewActivePageIndex(0);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                  >
                    <Eye className="w-3.5 h-3.5 text-teal-600" />
                    <span>Aperçu</span>
                  </button>

                  <button
                    type="button"
                    disabled={isApplying}
                    onClick={() => handleApplyTemplate(tpl)}
                    className="flex-2 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs disabled:opacity-50"
                  >
                    {isApplying ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Création...</span>
                      </>
                    ) : (
                      <>
                        <span>Utiliser ce Modèle</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ───────── Modal Aperçu du Modèle (Responsive Device Preview) ───────── */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 sm:p-6">
          <div className="w-full max-w-5xl h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
                  <LayoutTemplate className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Aperçu : {previewTemplate.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {previewTemplate.niche} • {previewTemplate.pagesCount} page
                    {previewTemplate.pagesCount > 1 ? 's' : ''}
                  </p>
                </div>
              </div>

              {/* Device Selector */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 rounded-lg transition ${
                    previewDevice === 'desktop'
                      ? 'bg-white text-teal-700 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                  title="Ordinateur de bureau"
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('tablet')}
                  className={`p-1.5 rounded-lg transition ${
                    previewDevice === 'tablet'
                      ? 'bg-white text-teal-700 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                  title="Tablette"
                >
                  <Tablet className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded-lg transition ${
                    previewDevice === 'mobile'
                      ? 'bg-white text-teal-700 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                  title="Smartphone"
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Sub-Header: Page Navigation */}
            {previewTemplate.pages.length > 1 && (
              <div className="flex items-center gap-2 px-6 py-2.5 bg-slate-50 border-b border-slate-200 overflow-x-auto shrink-0">
                <span className="text-xs font-semibold text-slate-500 mr-1">Pages :</span>
                {previewTemplate.pages.map((p, idx) => (
                  <button
                    key={p.slug}
                    type="button"
                    onClick={() => setPreviewActivePageIndex(idx)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                      previewActivePageIndex === idx
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            )}

            {/* Preview Frame Container */}
            <div className="flex-1 bg-slate-100 p-6 flex items-center justify-center overflow-auto">
              <div
                className={`bg-white rounded-xl shadow-lg border border-slate-300 transition-all duration-300 overflow-hidden flex flex-col ${
                  previewDevice === 'desktop'
                    ? 'w-full h-full max-w-4xl'
                    : previewDevice === 'tablet'
                      ? 'w-[768px] h-full max-h-[700px]'
                      : 'w-[375px] h-full max-h-[667px]'
                }`}
              >
                {/* Browser-like window header */}
                <div className="h-7 bg-slate-200/80 px-3 flex items-center gap-1.5 border-b border-slate-300 shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                  <span className="ml-2 text-[10px] text-slate-500 font-mono">
                    https://mon-domaine.com/
                    {previewTemplate.pages[previewActivePageIndex]?.slug !== 'accueil'
                      ? previewTemplate.pages[previewActivePageIndex]?.slug
                      : ''}
                  </span>
                </div>

                {/* Simulated Content Representation */}
                <div className="flex-1 p-8 overflow-y-auto space-y-6">
                  <div className="text-center max-w-lg mx-auto space-y-3 py-6">
                    <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-teal-50 text-teal-700 border border-teal-200">
                      {previewTemplate.niche}
                    </span>
                    <h2 className="text-2xl font-extrabold text-slate-900">
                      {previewTemplate.pages[previewActivePageIndex]?.title || previewTemplate.name}
                    </h2>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {previewTemplate.description}
                    </p>
                    <div className="pt-2 flex justify-center gap-2">
                      <span className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold text-xs shadow-xs">
                        Bouton d’action principal
                      </span>
                    </div>
                  </div>

                  {/* Highlights Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1">
                      <h4 className="text-xs font-bold text-slate-800">✓ Structure Mobile-First</h4>
                      <p className="text-[11px] text-slate-500">
                        Optimisé pour une vitesse de chargement instantanée sur tous les réseaux.
                      </p>
                    </div>
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1">
                      <h4 className="text-xs font-bold text-slate-800">✓ Connecteurs Syncrolum</h4>
                      <p className="text-[11px] text-slate-500">
                        Formulaires reliés directement au CRM, paiements Mobile Money et calendrier.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer CTA */}
            <div className="px-6 py-4 bg-white border-t border-slate-200 flex items-center justify-between shrink-0">
              <span className="text-xs text-slate-500">
                Prêt à créer ce projet ? Tous les fichiers seront générés en quelques secondes.
              </span>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPreviewTemplate(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Fermer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const tpl = previewTemplate;
                    setPreviewTemplate(null);
                    void handleApplyTemplate(tpl);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs"
                >
                  <span>Créer mon projet avec ce modèle</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
