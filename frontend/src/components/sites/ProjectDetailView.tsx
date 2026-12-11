'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Copy,
  ExternalLink,
  Layers,
  Settings,
  Shield,
  ShoppingBag,
  TrendingUp,
  Split,
  Pencil,
  CheckCircle2,
  Clock,
  Sparkles,
  Save,
  Globe,
  Eye,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';

type PageProductItem = {
  id: string;
  productId: string;
  priceId: string | null;
  displayPriceOverride: number | null;
  product: { id: string; title: string; productType: string };
  price: { id: string; name: string; amount: number; currency: string } | null;
};

type PageItem = {
  id: string;
  name: string;
  path: string;
  slug: string;
  order: number;
  isPublished: boolean;
  isSplitTestEnabled: boolean;
  controlTrafficPct: number;
  contentJson?: any;
  variationContentJson?: any;
  pageProducts: PageProductItem[];
};

type ProjectDetail = {
  id: string;
  name: string;
  kind: 'TUNNEL' | 'WEBSITE' | 'STORE';
  slug: string;
  status: 'DRAFT' | 'PUBLISHED';
  folder: { id: string; name: string } | null;
  domainId?: string | null;
  domain: { id: string; hostname: string } | null;
  settingsJson?: Record<string, any> | null;
  pages: PageItem[];
};

type CatalogProductOption = {
  id: string;
  title: string;
  prices: Array<{ id: string; name: string; amount: number; currency: string }>;
};

type DomainOption = {
  id: string;
  hostname: string;
  status: string;
};

export function ProjectDetailView({
  projectId,
  locale,
  onBack,
}: {
  projectId: string;
  locale: string;
  onBack: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'PAGES' | 'STATS' | 'SALES' | 'SECURITY' | 'SETTINGS'>(
    'PAGES',
  );
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);

  // New Step Modal
  const [showNewPage, setShowNewPage] = useState(false);
  const [pageName, setPageName] = useState('');
  const [pagePath, setPagePath] = useState('');

  // Delete Page Modal
  const [deletingPage, setDeletingPage] = useState<PageItem | null>(null);

  // Attach Product Modal
  const [showAttachProduct, setShowAttachProduct] = useState(false);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProductOption[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedPriceId, setSelectedPriceId] = useState('');
  const [attaching, setAttaching] = useState(false);

  // Split test state for selected page
  const [splitTestEnabled, setSplitTestEnabled] = useState(false);
  const [controlPct, setControlPct] = useState(50);

  // Project Settings Form state
  const [formName, setFormName] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formDomainId, setFormDomainId] = useState<string>('');
  const [formFavicon, setFormFavicon] = useState('');
  const [formTrackingCode, setFormTrackingCode] = useState('');
  const [availableDomains, setAvailableDomains] = useState<DomainOption[]>([]);
  const [savingSettings, setSavingSettings] = useState(false);

  const loadProject = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ project: ProjectDetail }>(
        `/api/syncrolum/sites/projects/${projectId}`,
      );
      setProject(data.project);
      setFormName(data.project.name || '');
      setFormSlug(data.project.slug || '');
      setFormDomainId(data.project.domainId || '');
      setFormFavicon(data.project.settingsJson?.faviconUrl || '');
      setFormTrackingCode(data.project.settingsJson?.headCode || '');

      if (data.project.pages.length > 0 && !selectedPageId) {
        const first = data.project.pages[0];
        if (first) {
          setSelectedPageId(first.id);
          setSplitTestEnabled(first.isSplitTestEnabled);
          setControlPct(first.controlTrafficPct);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [projectId, selectedPageId]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  // Load catalog products for attachment
  useEffect(() => {
    if (showAttachProduct) {
      api<{ items: CatalogProductOption[] }>('/api/syncrolum/payments/products')
        .then((r) => setCatalogProducts(r.items || []))
        .catch(() => {});
    }
  }, [showAttachProduct]);

  // Load domains for settings tab
  useEffect(() => {
    if (activeTab === 'SETTINGS') {
      api<{ items: DomainOption[] }>('/api/syncrolum/sites/domains')
        .then((r) => setAvailableDomains(r.items || []))
        .catch(() => {});
    }
  }, [activeTab]);

  const activePage = project?.pages.find((p) => p.id === selectedPageId) || project?.pages[0];

  async function handleCreatePage(e: React.FormEvent) {
    e.preventDefault();
    if (!pageName || !project) return;
    try {
      const slug = pagePath
        ? pagePath.replace(/^\//, '')
        : pageName.toLowerCase().replace(/[^a-z0-9-]/g, '-');
      await api(`/api/syncrolum/sites/pages`, {
        method: 'POST',
        body: {
          projectId: project.id,
          name: pageName,
          path: `/${slug}`,
          order: project.pages.length,
        },
      });
      setShowNewPage(false);
      setPageName('');
      setPagePath('');
      toast('Nouvelle étape ajoutée avec succès !', 'success');
      void loadProject();
    } catch {
      toast('Impossible d’ajouter l’étape', 'error');
    }
  }

  async function handleClonePage(pageId: string) {
    try {
      await api(`/api/syncrolum/sites/pages/${pageId}/clone`, { method: 'POST' });
      toast('Étape dupliquée avec succès !', 'success');
      void loadProject();
    } catch {
      toast('Erreur lors du clonage de l’étape', 'error');
    }
  }

  async function handleDeletePage() {
    if (!deletingPage) return;
    try {
      await api(`/api/syncrolum/sites/pages/${deletingPage.id}`, { method: 'DELETE' });
      toast('Étape supprimée', 'success');
      setDeletingPage(null);
      void loadProject();
    } catch {
      toast('Erreur lors de la suppression de l’étape', 'error');
    }
  }

  async function handleUpdateSplitTest(enabled: boolean, pct: number) {
    if (!activePage) return;
    setSplitTestEnabled(enabled);
    setControlPct(pct);
    try {
      const updateData: any = { isSplitTestEnabled: enabled, controlTrafficPct: pct };
      // If enabling and variationContentJson is empty, initialize it by cloning contentJson
      if (enabled && !activePage.variationContentJson && activePage.contentJson) {
        updateData.variationContentJson = activePage.contentJson;
      }
      await api(`/api/syncrolum/sites/pages/${activePage.id}`, {
        method: 'PATCH',
        body: updateData,
      });
      toast(enabled ? 'Split Test A/B activé' : 'Split Test désactivé', 'success');
      void loadProject();
    } catch {
      toast('Erreur lors de la mise à jour du split test', 'error');
    }
  }

  async function handleDeclareWinner(winner: 'A' | 'B') {
    if (!activePage) return;
    try {
      const updateData: any = { isSplitTestEnabled: false, controlTrafficPct: 100 };
      if (winner === 'B' && activePage.variationContentJson) {
        updateData.contentJson = activePage.variationContentJson;
      }
      await api(`/api/syncrolum/sites/pages/${activePage.id}`, {
        method: 'PATCH',
        body: updateData,
      });
      setSplitTestEnabled(false);
      toast(`Variante ${winner} déclarée gagnante ! La page a été mise à jour.`, 'success');
      void loadProject();
    } catch {
      toast('Erreur lors de la déclaration du gagnant', 'error');
    }
  }

  async function handleAttachProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!activePage || !selectedProductId) return;
    setAttaching(true);
    try {
      await api(`/api/syncrolum/sites/pages/${activePage.id}/products`, {
        method: 'POST',
        body: { productId: selectedProductId, priceId: selectedPriceId || undefined },
      });
      setShowAttachProduct(false);
      setSelectedProductId('');
      setSelectedPriceId('');
      toast('Produit rattaché avec succès !', 'success');
      void loadProject();
    } catch {
      toast('Erreur lors du rattachement du produit', 'error');
    } finally {
      setAttaching(false);
    }
  }

  async function handleDetachProduct(productId: string) {
    if (!activePage) return;
    try {
      await api(`/api/syncrolum/sites/pages/${activePage.id}/products/${productId}`, {
        method: 'DELETE',
      });
      toast('Produit détaché', 'success');
      void loadProject();
    } catch {
      toast('Erreur lors du détachement', 'error');
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!project) return;
    setSavingSettings(true);
    try {
      await api(`/api/syncrolum/sites/projects/${project.id}`, {
        method: 'PATCH',
        body: {
          name: formName,
          slug: formSlug,
          domainId: formDomainId || null,
          settingsJson: {
            faviconUrl: formFavicon,
            headCode: formTrackingCode,
          },
        },
      });
      toast('Paramètres du projet enregistrés avec succès !', 'success');
      void loadProject();
    } catch {
      toast('Erreur lors de l’enregistrement des paramètres', 'error');
    } finally {
      setSavingSettings(false);
    }
  }

  if (loading || !project) {
    return (
      <div className="p-12 text-center text-xs text-slate-400">
        Chargement des détails du projet…
      </div>
    );
  }

  const publicUrl = project.domain
    ? `https://${project.domain.hostname}${activePage?.path || ''}`
    : `${typeof window !== 'undefined' ? window.location.origin : ''}/s/${project.slug}${activePage?.path || ''}`;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition shadow-2xs"
            title="Retour à la liste"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">{project.name}</h2>
              <span className="rounded-md bg-teal-50 border border-teal-200 px-2 py-0.5 text-[10px] font-bold text-teal-800 uppercase">
                {project.kind}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  project.status === 'PUBLISHED'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {project.status === 'PUBLISHED' ? 'En ligne' : 'Brouillon'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
              <span>URL publique :</span>
              <a
                href={publicUrl}
                target="_blank"
                rel="noreferrer"
                className="text-teal-600 font-mono hover:underline inline-flex items-center gap-1"
              >
                {publicUrl} <ExternalLink className="h-3 w-3" />
              </a>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activePage && (
            <button
              type="button"
              onClick={() => router.push(`/${locale}/app/sites/builder/${activePage.id}`)}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition"
            >
              <Pencil className="h-4 w-4" />
              Ouvrir dans le Constructeur
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-6 text-xs font-bold text-slate-500 overflow-x-auto scrollbar-none">
        {[
          { id: 'PAGES', label: 'Étapes / Pages', icon: Layers },
          { id: 'STATS', label: 'Statistiques', icon: TrendingUp },
          { id: 'SALES', label: 'Ventes & Commandes', icon: ShoppingBag },
          { id: 'SECURITY', label: 'Sécurité & RGPD', icon: Shield },
          { id: 'SETTINGS', label: 'Paramètres', icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() =>
                setActiveTab(t.id as 'PAGES' | 'STATS' | 'SALES' | 'SECURITY' | 'SETTINGS')
              }
              className={`pb-3 flex items-center gap-1.5 transition whitespace-nowrap ${
                activeTab === t.id
                  ? 'border-b-2 border-teal-600 text-teal-800'
                  : 'hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab: PAGES (Steps + Split Test + Products) */}
      {activeTab === 'PAGES' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Steps List (col-span-4) */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                {project.kind === 'TUNNEL' ? 'Étapes du Tunnel' : 'Pages du Site'}
              </span>
              <button
                type="button"
                onClick={() => setShowNewPage(true)}
                className="text-xs font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1"
              >
                <Plus className="h-3 w-3" /> Ajouter
              </button>
            </div>

            <div className="space-y-2">
              {project.pages.map((p, idx) => (
                <div
                  key={p.id}
                  onClick={() => {
                    setSelectedPageId(p.id);
                    setSplitTestEnabled(p.isSplitTestEnabled);
                    setControlPct(p.controlTrafficPct);
                  }}
                  className={`p-3 rounded-xl border text-xs cursor-pointer transition flex items-center justify-between ${
                    p.id === activePage?.id
                      ? 'border-teal-600 bg-teal-50/60 text-teal-950 font-bold shadow-2xs'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200/60 font-mono text-[10px] text-slate-700 shrink-0">
                      {idx + 1}
                    </span>
                    <div className="truncate">
                      <p className="truncate font-semibold">{p.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{p.path}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {p.isSplitTestEnabled && (
                      <span className="rounded bg-teal-100 text-teal-800 text-[10px] px-1.5 py-0.5 font-bold">
                        A/B
                      </span>
                    )}
                    <a
                      href={`/s/${project.slug}${p.path}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="p-1 text-slate-400 hover:text-teal-700"
                      title="Aperçu public de l’étape"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleClonePage(p.id);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-700"
                      title="Dupliquer l’étape"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    {project.pages.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeletingPage(p);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600"
                        title="Supprimer l’étape"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Step Config & Split Test & Products (col-span-8) */}
          {activePage ? (
            <div className="lg:col-span-8 space-y-6">
              {/* Step Overview Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{activePage.name}</h3>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    Chemin : {activePage.path}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`/s/${project.slug}${activePage.path}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs transition"
                  >
                    <Eye className="h-3.5 w-3.5 text-teal-600" />
                    Aperçu
                  </a>
                  <button
                    type="button"
                    onClick={() => router.push(`/${locale}/app/sites/builder/${activePage.id}`)}
                    className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs"
                  >
                    Éditer la page
                  </button>
                </div>
              </div>

              {/* Split Test A/B Box */}
              <div className="rounded-2xl border border-teal-100 bg-teal-50/30 p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Split className="h-5 w-5 text-teal-600" />
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Test A/B (Split Test)</h4>
                      <p className="text-xs text-slate-500">
                        Répartissez le trafic entre la page de Contrôle (A) et la Variante (B) pour
                        maximiser vos conversions.
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={splitTestEnabled}
                      onChange={(e) => handleUpdateSplitTest(e.target.checked, controlPct)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-600"></div>
                  </label>
                </div>

                {splitTestEnabled && (
                  <div className="p-4 bg-white rounded-xl border border-teal-200 space-y-4 text-xs animate-in fade-in">
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-teal-800">Contrôle A ({controlPct}%)</span>
                      <span className="text-slate-600">Variante B ({100 - controlPct}%)</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      value={controlPct}
                      onChange={(e) => handleUpdateSplitTest(true, Number(e.target.value))}
                      className="w-full accent-teal-600 cursor-pointer"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <div className="p-3.5 rounded-xl bg-teal-50/60 border border-teal-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-teal-900">Contrôle (A)</span>
                          <span className="text-[10px] bg-teal-200/60 text-teal-900 px-1.5 py-0.5 rounded font-bold">
                            Actif
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600">
                          Version originale de votre page de vente.
                        </p>
                        <div className="pt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              router.push(`/${locale}/app/sites/builder/${activePage.id}`)
                            }
                            className="rounded-lg bg-teal-600 px-3 py-1.5 font-bold text-white hover:bg-teal-700 shadow-2xs"
                          >
                            Éditer Variante A
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeclareWinner('A')}
                            className="rounded-lg border border-teal-300 bg-white px-2.5 py-1.5 font-bold text-teal-800 hover:bg-teal-50"
                          >
                            Déclarer Gagnant A
                          </button>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">Variante (B)</span>
                          <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded font-bold">
                            Test
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600">
                          Variante testée pour optimiser le taux de conversion.
                        </p>
                        <div className="pt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              router.push(`/${locale}/app/sites/builder/${activePage.id}?variant=B`)
                            }
                            className="rounded-lg bg-slate-800 px-3 py-1.5 font-bold text-white hover:bg-slate-900 shadow-2xs"
                          >
                            Éditer Variante B
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeclareWinner('B')}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-slate-800 hover:bg-slate-100"
                          >
                            Déclarer Gagnant B
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Products Attachment Section */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Produits du Catalogue Rattachés
                    </h4>
                    <p className="text-xs text-slate-500">
                      Synchronisés avec votre catalogue Paiements (Stripe, Wave, Orange Money).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAttachProduct(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-teal-600 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-100 transition"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Rattacher un produit
                  </button>
                </div>

                {activePage.pageProducts.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    Aucun produit rattaché à cette étape. Les bons de commande de cette page
                    afficheront le sélecteur général.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                    {activePage.pageProducts.map((p) => (
                      <div
                        key={p.id}
                        className="p-3.5 flex items-center justify-between hover:bg-slate-50/60 transition text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700 font-bold">
                            📦
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{p.product.title}</p>
                            <p className="text-[11px] text-slate-500">
                              {p.price
                                ? `${p.price.name} — ${p.price.amount} ${p.price.currency}`
                                : 'Prix standard'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDetachProduct(p.productId)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                          title="Détacher ce produit"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Tab: STATS */}
      {activeTab === 'STATS' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <span className="text-xs font-semibold text-slate-500">Visiteurs uniques</span>
              <p className="text-2xl font-bold text-slate-900 mt-2">2 450</p>
              <p className="text-xs font-semibold text-emerald-600 mt-1">+14.8% ce mois</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <span className="text-xs font-semibold text-slate-500">Taux d’opt-in moyen</span>
              <p className="text-2xl font-bold text-slate-900 mt-2">32.4%</p>
              <p className="text-xs text-slate-500 mt-1">794 prospects qualifiés</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <span className="text-xs font-semibold text-slate-500">Commandes Payées</span>
              <p className="text-2xl font-bold text-slate-900 mt-2">128</p>
              <p className="text-xs text-slate-500 mt-1">Mobile Money & Stripe</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <span className="text-xs font-semibold text-slate-500">Chiffre d’Affaires Total</span>
              <p className="text-2xl font-bold text-teal-700 mt-2">3 840 000 XOF</p>
              <p className="text-xs font-semibold text-emerald-600 mt-1">ROI positif</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Entonnoir de Conversion par Étape</h3>
            <div className="space-y-3">
              {project.pages.map((p, idx) => {
                const stepVisits = Math.max(200, 2450 - idx * 750);
                const stepConv = idx === 0 ? '100%' : `${(38 - idx * 8).toFixed(1)}%`;
                return (
                  <div
                    key={p.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-slate-900">
                        Étape {idx + 1} : {p.name} ({p.path})
                      </span>
                      <span className="text-teal-700 font-mono">
                        {stepVisits} vues ({stepConv})
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-600 rounded-full"
                        style={{ width: `${Math.max(10, 100 - idx * 28)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab: SALES */}
      {activeTab === 'SALES' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Ventes & Commandes Directes</h3>
              <p className="text-xs text-slate-500">
                Commandes passées via les étapes de ce projet.
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push(`/${locale}/app/payments`)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs"
            >
              Voir toutes les factures →
            </button>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden text-xs">
            {[
              {
                id: 'CMD-9021',
                customer: 'Ibrahim Touré',
                date: 'Aujourd’hui 14:22',
                method: 'Wave Mobile Money',
                amount: '25 000 XOF',
                status: 'PAID',
              },
              {
                id: 'CMD-9020',
                customer: 'Aïssatou Diallo',
                date: 'Hier 19:04',
                method: 'Orange Money CI',
                amount: '50 000 XOF',
                status: 'PAID',
              },
              {
                id: 'CMD-9019',
                customer: 'Jean-Marc Kouamé',
                date: '20 Nov 2026',
                method: 'Carte Bancaire (Stripe)',
                amount: '120 000 XOF',
                status: 'PAID',
              },
            ].map((order) => (
              <div
                key={order.id}
                className="p-4 flex items-center justify-between hover:bg-slate-50/60 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700 font-bold">
                    ✓
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">{order.customer}</p>
                    <p className="text-[11px] text-slate-500">
                      {order.id} • {order.method} • {order.date}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-extrabold text-teal-700">{order.amount}</p>
                  <span className="rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold px-1.5 py-0.5 border border-emerald-200">
                    Payé
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: SECURITY & RGPD */}
      {activeTab === 'SECURITY' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs max-w-3xl space-y-6 text-xs">
          <div>
            <h3 className="text-base font-bold text-slate-900">Sécurité, SSL & Conformité RGPD</h3>
            <p className="text-slate-500 mt-0.5">
              Paramètres de confidentialité et conformité des pages publiques.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-teal-700" />
              <div>
                <p className="font-bold text-teal-950">Certificat SSL & Chiffrement HTTPS</p>
                <p className="text-[11px] text-teal-800">
                  Toutes les pages publiques bénéficient d’un certificat SSL automatique.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 text-[10px]">
              Actif (TLS 1.3)
            </span>
          </div>

          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200">
              <div>
                <p className="font-bold text-slate-900">Bannière de consentement des cookies</p>
                <p className="text-[11px] text-slate-500">
                  Affiche une bannière de conformité aux visiteurs lors de leur première visite.
                </p>
              </div>
              <input
                type="checkbox"
                defaultChecked
                className="h-4 w-4 accent-teal-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200">
              <div>
                <p className="font-bold text-slate-900">
                  Pied de page avec Mentions Légales & Politique de Confidentialité
                </p>
                <p className="text-[11px] text-slate-500">
                  Intègre automatiquement les liens légaux configurés dans votre organisation.
                </p>
              </div>
              <input
                type="checkbox"
                defaultChecked
                className="h-4 w-4 accent-teal-600 rounded cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab: SETTINGS */}
      {activeTab === 'SETTINGS' && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs max-w-3xl space-y-6 text-xs"
        >
          <div>
            <h3 className="text-base font-bold text-slate-900">Paramètres Généraux du Projet</h3>
            <p className="text-slate-500 mt-0.5">
              Configurez le domaine personnalisé, le favicon et les pixels de suivi.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Nom du projet</label>
              <input
                type="text"
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Slug URL unique</label>
              <div className="flex items-center">
                <span className="rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 px-3 py-2 text-slate-500 font-mono">
                  /s/
                </span>
                <input
                  type="text"
                  required
                  value={formSlug}
                  onChange={(e) => setFormSlug(e.target.value)}
                  className="w-full rounded-r-xl border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Nom de domaine personnalisé
              </label>
              <select
                value={formDomainId}
                onChange={(e) => setFormDomainId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
              >
                <option value="">Sous-domaine par défaut Syncrolum (/s/{project.slug})</option>
                {availableDomains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.hostname} ({d.status})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-1">
                Gérez vos domaines dans l’onglet « Paramètres / Domaines » de la barre supérieure.
              </p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">URL du Favicon</label>
              <input
                type="url"
                value={formFavicon}
                onChange={(e) => setFormFavicon(e.target.value)}
                placeholder="https://example.com/favicon.png"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500 font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Code de suivi personnalisé (&lt;head&gt; / Pixels GA4, Meta, TikTok)
              </label>
              <textarea
                rows={4}
                value={formTrackingCode}
                onChange={(e) => setFormTrackingCode(e.target.value)}
                placeholder="<!-- Insérez vos scripts de tracking ici (Google Tag Manager, Meta Pixel...) -->"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500 font-mono text-[11px]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 font-bold text-white hover:bg-teal-700 shadow-xs transition"
            >
              <Save className="h-4 w-4" />
              {savingSettings ? 'Enregistrement…' : 'Enregistrer les modifications'}
            </button>
          </div>
        </form>
      )}

      {/* Modal: New Page/Step */}
      <Modal
        open={showNewPage}
        onClose={() => setShowNewPage(false)}
        title="Ajouter une étape"
        maxWidth="md"
      >
        <form onSubmit={handleCreatePage} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Nom de l&apos;étape</label>
            <input
              type="text"
              required
              value={pageName}
              onChange={(e) => setPageName(e.target.value)}
              placeholder="Ex: Bon de commande / Offre Spéciale"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Chemin d&apos;accès URL (Path)
            </label>
            <input
              type="text"
              value={pagePath}
              onChange={(e) => setPagePath(e.target.value)}
              placeholder="/commande"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500 font-mono"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewPage(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-semibold text-slate-700"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700"
            >
              Créer l&apos;étape
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Attach Product */}
      <Modal
        open={showAttachProduct}
        onClose={() => setShowAttachProduct(false)}
        title="Rattacher un produit"
        maxWidth="md"
      >
        <form onSubmit={handleAttachProduct} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Sélectionner le produit</label>
            <select
              value={selectedProductId}
              onChange={(e) => {
                setSelectedProductId(e.target.value);
                const p = catalogProducts.find((x) => x.id === e.target.value);
                if (p?.prices?.[0]) setSelectedPriceId(p.prices[0].id);
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
              required
            >
              <option value="">Sélectionnez un produit…</option>
              {catalogProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAttachProduct(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-semibold text-slate-700"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={attaching || !selectedProductId}
              className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700"
            >
              {attaching ? 'Rattachement…' : 'Confirmer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Page */}
      <ConfirmDelete
        open={!!deletingPage}
        onClose={() => setDeletingPage(null)}
        onConfirm={handleDeletePage}
        itemLabel={deletingPage?.name || 'cette étape'}
      />
    </div>
  );
}
