'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import {
  FolderPlus,
  Plus,
  Trash2,
  Copy,
  ExternalLink,
  Search,
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp,
  Store,
  CheckCircle2,
  Clock,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import { FUNNEL_PRESETS } from '@/lib/syncrolum/sites/templates';

type ProjectItem = {
  id: string;
  name: string;
  kind: 'TUNNEL' | 'WEBSITE' | 'STORE';
  slug: string;
  status: 'DRAFT' | 'PUBLISHED';
  folderId: string | null;
  folder: { id: string; name: string } | null;
  domain: { id: string; hostname: string } | null;
  createdAt: string;
  _count: { pages: number };
};

type FolderItem = {
  id: string;
  name: string;
  _count?: { projects: number };
};

export function ProjectsListView({
  kind,
  locale,
  onSelectProject,
}: {
  kind: 'TUNNEL' | 'WEBSITE' | 'STORE';
  locale: string;
  onSelectProject: (projectId: string) => void;
}) {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFolder, setSelectedFolder] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  // 3-way Creation Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createMode, setCreateMode] = useState<'CHOICE' | 'SCRATCH' | 'AI' | 'TEMPLATES'>('CHOICE');

  // Scratch Form
  const [scratchName, setScratchName] = useState('');

  // AI Generator Form
  const [aiName, setAiName] = useState('');
  const [aiNiche, setAiNiche] = useState('');
  const [generatingAi, setGeneratingAi] = useState(false);

  // Store 6-step Banner Drawer
  const [storeDrawerOpen, setStoreDrawerOpen] = useState(false);

  // New Folder Modal
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  // Delete
  const [deleting, setDeleting] = useState<ProjectItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [projData, folderData] = await Promise.all([
        api<{ projects?: ProjectItem[]; items?: ProjectItem[] }>(`/api/syncrolum/sites/projects?kind=${kind}`).catch(() => ({ projects: [], items: [] })),
        api<{ folders?: FolderItem[]; items?: FolderItem[] }>(`/api/syncrolum/sites/folders?kind=${kind}`).catch(() => ({ folders: [], items: [] })),
      ]);
      setProjects(Array.isArray(projData?.projects) ? projData.projects : Array.isArray(projData?.items) ? projData.items : []);
      setFolders(Array.isArray(folderData?.folders) ? folderData.folders : Array.isArray(folderData?.items) ? folderData.items : []);
    } catch {
      setProjects([]);
      setFolders([]);
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleCreateScratch(e: React.FormEvent) {
    e.preventDefault();
    if (!scratchName) return;
    try {
      const res = await api<{ ok: boolean; project: ProjectItem }>('/api/syncrolum/sites/projects', {
        method: 'POST',
        body: {
          name: scratchName,
          kind,
          folderId: selectedFolder !== 'ALL' ? selectedFolder : undefined,
        },
      });
      setShowCreateModal(false);
      setScratchName('');
      setCreateMode('CHOICE');
      await loadData();
      onSelectProject(res.project.id);
    } catch {
      alert('Impossible de créer le projet');
    }
  }

  async function handleGenerateAi(e: React.FormEvent) {
    e.preventDefault();
    if (!aiName) return;
    setGeneratingAi(true);
    try {
      const res = await api<{ ok: boolean; project: ProjectItem }>('/api/syncrolum/sites/projects/generate-ai', {
        method: 'POST',
        body: { name: aiName, niche: aiNiche, kind },
      });
      setShowCreateModal(false);
      setAiName('');
      setAiNiche('');
      setCreateMode('CHOICE');
      await loadData();
      onSelectProject(res.project.id);
    } catch {
      alert('Erreur lors de la génération par IA');
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handleCreateFolder(e: React.FormEvent) {
    e.preventDefault();
    if (!newFolderName) return;
    try {
      await api('/api/syncrolum/sites/folders', {
        method: 'POST',
        body: { name: newFolderName, kind },
      });
      setShowFolderModal(false);
      setNewFolderName('');
      void loadData();
    } catch {
      alert('Erreur lors de la création du dossier');
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/sites/projects/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      void loadData();
    } catch {
      /* silent */
    }
  }

  const list = Array.isArray(projects) ? projects : [];
  const filteredProjects = list.filter((p) => {
    if (!p) return false;
    const matchFolder = selectedFolder === 'ALL' || p.folderId === selectedFolder;
    const nameStr = p.name || '';
    const slugStr = p.slug || '';
    const matchSearch =
      !search ||
      nameStr.toLowerCase().includes(search.toLowerCase()) ||
      slugStr.toLowerCase().includes(search.toLowerCase());
    return matchFolder && matchSearch;
  });

  const title = kind === 'TUNNEL' ? 'Tunnels de Vente' : kind === 'WEBSITE' ? 'Sites Web' : 'Boutiques en Ligne';
  const desc = kind === 'TUNNEL'
    ? 'Concevez des tunnels de capture, d’opportunité MLM et de vente à haute conversion.'
    : kind === 'WEBSITE'
      ? 'Construisez des sites multi-pages vitrine, corporate et institutionnels.'
      : 'Créez votre boutique e-commerce avec encaissement Mobile Money & Stripe synchronisé.';

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">{title}</h2>
          <p className="text-xs text-slate-500 mt-1">{desc}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFolderModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 transition"
          >
            <FolderPlus className="h-4 w-4 text-teal-600" />
            Créer un dossier
          </button>

          <button
            type="button"
            onClick={() => {
              setCreateMode('CHOICE');
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition"
          >
            <Plus className="h-4 w-4" />
            Nouveau {kind === 'TUNNEL' ? 'Tunnel' : kind === 'WEBSITE' ? 'Site' : 'Boutique'}
          </button>
        </div>
      </div>

      {/* Interactive Store Banner (For Boutiques tab) */}
      {kind === 'STORE' && (
        <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50/80 via-emerald-50/50 to-white p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white font-bold shadow-xs">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Créez votre boutique en 6 étapes faciles (3/6)
                </h4>
                <p className="text-xs text-slate-600">
                  Connectez votre catalogue, configurez vos passerelles Wave & Orange Money et lancez vos ventes.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStoreDrawerOpen(!storeDrawerOpen)}
              className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
            >
              <span>{storeDrawerOpen ? 'Masquer le guide' : 'Voir les étapes'}</span>
              {storeDrawerOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </div>

          {/* Expandable Store Steps */}
          {storeDrawerOpen && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3 border-t border-teal-100 animate-in fade-in text-xs">
              {[
                { title: '1. Nom & Identité Visuelle', done: true },
                { title: '2. Catalogue Produits Rattaché', done: true },
                { title: '3. Passerelles de Paiement Actives', done: true },
                { title: '4. Personnaliser le Template', done: false },
                { title: '5. Configurer la Livraison & Taxes', done: false },
                { title: '6. Connecter un Nom de Domaine', done: false },
              ].map((step, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border flex items-center justify-between ${step.done
                    ? 'bg-white border-teal-200 text-teal-900'
                    : 'bg-white/60 border-slate-200 text-slate-600'
                    }`}
                >
                  <span className="font-semibold">{step.title}</span>
                  {step.done ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Filter Bar (Folders + Search) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedFolder('ALL')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition shrink-0 ${selectedFolder === 'ALL'
              ? 'bg-teal-50 text-teal-800 border border-teal-200'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            Tous les projets ({list.length})
          </button>
          {(Array.isArray(folders) ? folders : []).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelectedFolder(f.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition shrink-0 ${selectedFolder === f.id
                ? 'bg-teal-50 text-teal-800 border border-teal-200'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              {f.name} ({f._count?.projects ?? 0})
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher…"
            className="w-full rounded-xl border border-slate-200 pl-8 pr-3 py-1.5 text-xs text-slate-900 outline-none focus:border-teal-500 shadow-2xs"
          />
        </div>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="p-16 text-center text-xs text-slate-400 font-medium">Chargement des projets…</div>
      ) : filteredProjects.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-16 text-center shadow-2xs">
          <Layers className="h-10 w-10 text-teal-600 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-900">Aucun projet trouvé</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Créez votre premier {kind.toLowerCase()} en partant de zéro, avec le générateur IA ou depuis un modèle.
          </p>
          <button
            type="button"
            onClick={() => {
              setCreateMode('CHOICE');
              setShowCreateModal(true);
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            Créer un projet
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((p) => (
            <div
              key={p.id}
              onClick={() => onSelectProject(p.id)}
              className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:shadow-md hover:border-teal-300 transition space-y-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition truncate" title={p.name}>
                    {p.name}
                  </h4>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0 ${p.status === 'PUBLISHED'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600'
                      }`}
                  >
                    {p.status === 'PUBLISHED' ? 'En ligne' : 'Brouillon'}
                  </span>
                </div>

                <p className="text-[11px] text-slate-500 font-mono mt-1 truncate">
                  /s/{p.slug}
                </p>

                <div className="mt-4 flex items-center gap-3 text-xs text-slate-600">
                  <span className="font-semibold">{p._count.pages} {p._count.pages > 1 ? 'étapes' : 'étape'}</span>
                  {p.folder && (
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                      📁 {p.folder.name}
                    </span>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
                <span className="text-slate-400 text-[11px]">
                  {new Date(p.createdAt).toLocaleDateString('fr-FR')}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleting(p);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600 transition"
                    title="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <span className="font-bold text-teal-600 group-hover:translate-x-0.5 transition flex items-center gap-0.5">
                    Gérer <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: 3-Way Project Creation */}
      <Modal open={showCreateModal} onClose={() => setShowCreateModal(false)} title="Créer un nouveau projet" maxWidth="xl">
        {createMode === 'CHOICE' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <button
              type="button"
              onClick={() => setCreateMode('SCRATCH')}
              className="p-5 rounded-2xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/40 text-left transition flex flex-col justify-between space-y-3"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 font-bold">
                🛠️
              </div>
              <div>
                <p className="font-bold text-slate-900 text-sm">À partir de zéro</p>
                <p className="text-slate-500 mt-1">Créez une toile vierge et composez librement vos sections.</p>
              </div>
              <span className="text-teal-600 font-bold">Continuer →</span>
            </button>

            <button
              type="button"
              onClick={() => setCreateMode('AI')}
              className="p-5 rounded-2xl border border-teal-200 bg-teal-50/30 hover:border-teal-500 hover:bg-teal-50 text-left transition flex flex-col justify-between space-y-3"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white font-bold shadow-xs">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="font-bold text-teal-950 text-sm">Générateur IA</p>
                <p className="text-slate-600 mt-1">Générez un tunnel complet de 3 étapes adapté à votre niche MLM.</p>
              </div>
              <span className="text-teal-700 font-bold">Générer avec l’IA →</span>
            </button>

            <button
              type="button"
              onClick={() => setCreateMode('TEMPLATES')}
              className="p-5 rounded-2xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/40 text-left transition flex flex-col justify-between space-y-3"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 font-bold">
                🎨
              </div>
              <div>
                <p className="font-bold text-slate-900 text-sm">Bibliothèque de modèles</p>
                <p className="text-slate-500 mt-1">Choisissez parmi nos templates pré-conçus à haute conversion.</p>
              </div>
              <span className="text-teal-600 font-bold">Voir les modèles →</span>
            </button>
          </div>
        )}

        {createMode === 'SCRATCH' && (
          <form onSubmit={handleCreateScratch} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Nom du projet</label>
              <input
                type="text"
                required
                value={scratchName}
                onChange={(e) => setScratchName(e.target.value)}
                placeholder="Ex: Tunnel Opportunité 2026"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
              />
            </div>
            <div className="pt-2 flex justify-between">
              <button
                type="button"
                onClick={() => setCreateMode('CHOICE')}
                className="text-slate-500 hover:text-slate-800 font-semibold"
              >
                ← Retour au choix
              </button>
              <button
                type="submit"
                className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700"
              >
                Créer la page vierge
              </button>
            </div>
          </form>
        )}

        {createMode === 'AI' && (
          <form onSubmit={handleGenerateAi} className="space-y-4 text-xs">
            <div className="p-3 bg-teal-50 rounded-xl border border-teal-100 flex items-center gap-2 text-teal-800">
              <Sparkles className="h-5 w-5 text-teal-600 shrink-0" />
              <span>
                L&apos;IA génère un tunnel complet de 3 étapes (Capture Opt-in, Offre & Bon de commande, Page de Remerciement) avec textes et appels à l&apos;action adaptés.
              </span>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Nom du projet</label>
              <input
                type="text"
                required
                value={aiName}
                onChange={(e) => setAiName(e.target.value)}
                placeholder="Ex: Programme Déclic Réussite MLM"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Thématique / Niche</label>
              <input
                type="text"
                value={aiNiche}
                onChange={(e) => setAiNiche(e.target.value)}
                placeholder="Ex: Duplication MLM & Indépendance Financière en Afrique"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
              />
            </div>

            <div className="pt-2 flex justify-between">
              <button
                type="button"
                onClick={() => setCreateMode('CHOICE')}
                className="text-slate-500 hover:text-slate-800 font-semibold"
              >
                ← Retour
              </button>
              <button
                type="submit"
                disabled={generatingAi}
                className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700 shadow-xs flex items-center gap-1.5"
              >
                <Sparkles className="h-4 w-4" />
                {generatingAi ? 'Génération IA en cours…' : 'Générer le tunnel'}
              </button>
            </div>
          </form>
        )}

        {createMode === 'TEMPLATES' && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto">
              {FUNNEL_PRESETS.map((tmpl) => (
                <div
                  key={tmpl.id}
                  onClick={() => {
                    setScratchName(tmpl.name);
                    setCreateMode('SCRATCH');
                  }}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/30 cursor-pointer transition space-y-1"
                >
                  <p className="font-bold text-slate-900">{tmpl.name}</p>
                  <p className="text-[11px] text-slate-500">{tmpl.description}</p>
                  <span className="text-teal-600 font-semibold text-[11px] block mt-1">
                    {tmpl.steps.length} étapes incluses
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setCreateMode('CHOICE')}
              className="text-slate-500 hover:text-slate-800 font-semibold"
            >
              ← Retour au choix
            </button>
          </div>
        )}
      </Modal>

      {/* Modal: New Folder */}
      <Modal open={showFolderModal} onClose={() => setShowFolderModal(false)} title="Créer un nouveau dossier" maxWidth="md">
        <form onSubmit={handleCreateFolder} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Nom du dossier</label>
            <input
              type="text"
              required
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Ex: Campagnes Recrutement Q1"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowFolderModal(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-semibold text-slate-700"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700"
            >
              Créer le dossier
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete */}
      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.name || 'ce projet'}
      />
    </div>
  );
}
