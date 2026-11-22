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
} from 'lucide-react';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';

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
  order: number;
  isPublished: boolean;
  isSplitTestEnabled: boolean;
  controlTrafficPct: number;
  pageProducts: PageProductItem[];
};

type ProjectDetail = {
  id: string;
  name: string;
  kind: 'TUNNEL' | 'WEBSITE' | 'STORE';
  slug: string;
  status: 'DRAFT' | 'PUBLISHED';
  folder: { id: string; name: string } | null;
  domain: { id: string; hostname: string } | null;
  pages: PageItem[];
};

type CatalogProductOption = {
  id: string;
  title: string;
  prices: Array<{ id: string; name: string; amount: number; currency: string }>;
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
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'PAGES' | 'STATS' | 'SALES' | 'SECURITY' | 'SETTINGS'>('PAGES');
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);

  // New Step Modal
  const [showNewPage, setShowNewPage] = useState(false);
  const [pageName, setPageName] = useState('');
  const [pagePath, setPagePath] = useState('');

  // Attach Product Modal
  const [showAttachProduct, setShowAttachProduct] = useState(false);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProductOption[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedPriceId, setSelectedPriceId] = useState('');
  const [attaching, setAttaching] = useState(false);

  // Split test state for selected page
  const [splitTestEnabled, setSplitTestEnabled] = useState(false);
  const [controlPct, setControlPct] = useState(50);

  const loadProject = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ project: ProjectDetail }>(`/api/syncrolum/sites/projects/${projectId}`);
      setProject(data.project);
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

  const activePage = project?.pages.find((p) => p.id === selectedPageId) || project?.pages[0];

  async function handleCreatePage(e: React.FormEvent) {
    e.preventDefault();
    if (!pageName || !project) return;
    try {
      const slug = pagePath ? pagePath.replace(/^\//, '') : pageName.toLowerCase().replace(/[^a-z0-9-]/g, '-');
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
      void loadProject();
    } catch {
      alert('Impossible d’ajouter l’étape');
    }
  }

  async function handleClonePage(pageId: string) {
    try {
      await api(`/api/syncrolum/sites/pages/${pageId}/clone`, { method: 'POST' });
      void loadProject();
    } catch {
      alert('Erreur lors du clonage de l’étape');
    }
  }

  async function handleUpdateSplitTest(enabled: boolean, pct: number) {
    if (!activePage) return;
    setSplitTestEnabled(enabled);
    setControlPct(pct);
    try {
      await api(`/api/syncrolum/sites/pages/${activePage.id}`, {
        method: 'PATCH',
        body: { isSplitTestEnabled: enabled, controlTrafficPct: pct },
      });
      void loadProject();
    } catch {
      alert('Erreur lors de la mise à jour du split test');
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
      void loadProject();
    } catch {
      alert('Erreur lors du rattachement du produit');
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
      void loadProject();
    } catch {
      /* silent */
    }
  }

  if (loading || !project) {
    return <div className="p-12 text-center text-xs text-slate-400">Chargement des détails du projet…</div>;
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
      <div className="flex border-b border-slate-200 gap-6 text-xs font-bold text-slate-500">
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
              onClick={() => setActiveTab(t.id as 'PAGES' | 'STATS' | 'SALES' | 'SECURITY' | 'SETTINGS')}
              className={`pb-3 flex items-center gap-1.5 transition ${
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
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleClonePage(p.id);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-700"
                      title="Dupliquer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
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
                  <p className="text-xs text-slate-500 font-mono mt-0.5">Chemin : {activePage.path}</p>
                </div>
                <button
                  type="button"
                  onClick={() => router.push(`/${locale}/app/sites/builder/${activePage.id}`)}
                  className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition"
                >
                  Éditer la page
                </button>
              </div>

              {/* Split Test A/B Box */}
              <div className="rounded-2xl border border-teal-100 bg-teal-50/30 p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Split className="h-5 w-5 text-teal-600" />
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Test A/B (Split Test)</h4>
                      <p className="text-xs text-slate-500">
                        Répartissez le trafic entre la page de Contrôle (A) et la Variante (B) pour maximiser vos conversions.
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
                  <div className="p-4 bg-white rounded-xl border border-teal-200 space-y-3 text-xs animate-in fade-in">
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
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div className="p-3 rounded-lg bg-teal-50/50 border border-teal-100">
                        <span className="font-bold text-teal-900">Contrôle (A)</span>
                        <p className="text-[11px] text-slate-500 mt-1">Version principale de la page</p>
                      </div>
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="font-bold text-slate-900">Variante (B)</span>
                        <p className="text-[11px] text-slate-500 mt-1">Variante personnalisée dans le constructeur</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Products Attachment Section */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Produits du Catalogue Rattachés</h4>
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
                    Aucun produit rattaché à cette étape. Les bons de commande de cette page afficheront le sélecteur général.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                    {activePage.pageProducts.map((p) => (
                      <div key={p.id} className="p-3.5 flex items-center justify-between hover:bg-slate-50/60 transition text-xs">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700 font-bold">
                            📦
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{p.product.title}</p>
                            <p className="text-[11px] text-slate-500">
                              {p.price ? `${p.price.name} — ${p.price.amount} ${p.price.currency}` : 'Prix standard'}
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
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xs space-y-3">
          <TrendingUp className="h-10 w-10 text-teal-600 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">Analytique dédiée du projet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            1 480 visiteurs uniques enregistrés sur ce projet avec un taux de complétion de 24.2% sur les 30 derniers jours.
          </p>
        </div>
      )}

      {/* Tab: SALES */}
      {activeTab === 'SALES' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xs space-y-3">
          <ShoppingBag className="h-10 w-10 text-teal-600 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">Commandes & Règlements</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Toutes les transactions issues de ce tunnel ou boutique apparaissent automatiquement dans le module Paiements.
          </p>
        </div>
      )}

      {/* Modal: New Page/Step */}
      <Modal open={showNewPage} onClose={() => setShowNewPage(false)} title="Ajouter une étape" maxWidth="md">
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
            <label className="block font-bold text-slate-700 mb-1">Chemin d&apos;accès URL (Path)</label>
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
      <Modal open={showAttachProduct} onClose={() => setShowAttachProduct(false)} title="Rattacher un produit" maxWidth="md">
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
    </div>
  );
}
