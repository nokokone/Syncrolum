/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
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
  MoreVertical,
  Settings,
  Pencil,
  Eye,
  Check,
} from 'lucide-react';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import { SITES_TEMPLATES_CATALOG } from '@/lib/syncrolum/sites/templates-catalog';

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
  const { toast } = useToast();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFolder, setSelectedFolder] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  // 3-way Creation Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createMode, setCreateMode] = useState<'CHOICE' | 'SCRATCH' | 'AI' | 'TEMPLATES'>('CHOICE');
  const [selectedTemplateCategory, setSelectedTemplateCategory] = useState<string>('ALL');
  const [applyingTemplate, setApplyingTemplate] = useState(false);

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

  // Actions menu dropdown open id
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Delete
  const [deleting, setDeleting] = useState<ProjectItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [projData, folderData] = await Promise.all([
        api<{ projects?: ProjectItem[]; items?: ProjectItem[] }>(
          `/api/syncrolum/sites/projects?kind=${kind}`,
        ).catch(() => ({ projects: [], items: [] })),
        api<{ folders?: FolderItem[]; items?: FolderItem[] }>(
          `/api/syncrolum/sites/folders?kind=${kind}`,
        ).catch(() => ({ folders: [], items: [] })),
      ]);
      setProjects(
        Array.isArray(projData?.projects)
          ? projData.projects
          : Array.isArray(projData?.items)
            ? projData.items
            : [],
      );
      setFolders(
        Array.isArray(folderData?.folders)
          ? folderData.folders
          : Array.isArray(folderData?.items)
            ? folderData.items
            : [],
      );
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

  // Close card menu on global click
  useEffect(() => {
    function handleClickOutside() {
      setOpenMenuId(null);
    }
    if (openMenuId) {
      window.addEventListener('click', handleClickOutside);
      return () => window.removeEventListener('click', handleClickOutside);
    }
  }, [openMenuId]);

  async function handleCreateScratch(e: React.FormEvent) {
    e.preventDefault();
    if (!scratchName) return;
    try {
      const res = await api<{ ok: boolean; project: ProjectItem }>(
        '/api/syncrolum/sites/projects',
        {
          method: 'POST',
          body: {
            name: scratchName,
            kind,
            folderId: selectedFolder !== 'ALL' ? selectedFolder : undefined,
          },
        },
      );
      setShowCreateModal(false);
      setScratchName('');
      setCreateMode('CHOICE');
      toast('Projet créé avec succès !', 'success');
      await loadData();
      onSelectProject(res.project.id);
    } catch {
      toast('Impossible de créer le projet', 'error');
    }
  }

  async function handleGenerateAi(e: React.FormEvent) {
    e.preventDefault();
    if (!aiName) return;
    setGeneratingAi(true);
    try {
      const res = await api<{ ok: boolean; project: ProjectItem }>(
        '/api/syncrolum/sites/projects/generate-ai',
        {
          method: 'POST',
          body: { name: aiName, niche: aiNiche, kind },
        },
      );
      setShowCreateModal(false);
      setAiName('');
      setAiNiche('');
      setCreateMode('CHOICE');
      toast('Tunnel complet généré par l’IA avec succès !', 'success');
      await loadData();
      onSelectProject(res.project.id);
    } catch {
      toast('Erreur lors de la génération par IA', 'error');
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handleApplyTemplate(templateId: string) {
    setApplyingTemplate(true);
    try {
      const res = await api<{ ok: boolean; project?: ProjectItem; blogSite?: any; type: string }>(
        '/api/syncrolum/sites/templates/apply',
        {
          method: 'POST',
          body: {
            templateId,
            folderId: selectedFolder !== 'ALL' ? selectedFolder : undefined,
          },
        },
      );
      setShowCreateModal(false);
      setCreateMode('CHOICE');
      toast('Modèle appliqué et instancié avec succès !', 'success');
      await loadData();
      if (res?.project?.id) {
        onSelectProject(res.project.id);
      }
    } catch {
      toast('Erreur lors de l’application du modèle', 'error');
    } finally {
      setApplyingTemplate(false);
    }
  }

  async function handleCloneProject(e: React.MouseEvent, id: string) {
    e.stopPropagation();
    try {
      const res = await api<{ ok: boolean; project: ProjectItem }>(
        `/api/syncrolum/sites/projects/${id}/clone`,
        {
          method: 'POST',
        },
      );
      toast('Projet dupliqué avec succès', 'success');
      await loadData();
      if (res?.project?.id) {
        onSelectProject(res.project.id);
      }
    } catch {
      toast('Erreur lors de la duplication du projet', 'error');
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
      toast('Dossier créé', 'success');
      void loadData();
    } catch {
      toast('Erreur lors de la création du dossier', 'error');
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/sites/projects/${deleting.id}`, { method: 'DELETE' });
      toast('Projet supprimé', 'success');
      setDeleting(null);
      void loadData();
    } catch {
      toast('Erreur lors de la suppression', 'error');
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

  const title =
    kind === 'TUNNEL'
      ? 'Tunnels de Vente'
      : kind === 'WEBSITE'
        ? 'Sites Web'
        : 'Boutiques en Ligne';
  const desc =
    kind === 'TUNNEL'
      ? 'Concevez des tunnels de capture, d’opportunité MLM et de vente à haute conversion.'
      : kind === 'WEBSITE'
        ? 'Construisez des sites multi-pages vitrine, corporate et institutionnels.'
        : 'Créez votre boutique e-commerce avec encaissement Mobile Money & Stripe synchronisé.';

  const filteredTemplates = (SITES_TEMPLATES_CATALOG || []).filter((t) => {
    if (!t) return false;
    if (selectedTemplateCategory === 'ALL') {
      return kind === 'TUNNEL'
        ? t.kind === 'TUNNEL'
        : kind === 'WEBSITE'
          ? t.kind === 'WEBSITE'
          : t.kind === 'STORE';
    }
    return t.kind === selectedTemplateCategory;
  });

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
                  Créez votre boutique en 6 étapes faciles (Progression guidée)
                </h4>
                <p className="text-xs text-slate-600">
                  Connectez votre catalogue, configurez vos passerelles Wave & Orange Money et
                  lancez vos ventes.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStoreDrawerOpen(!storeDrawerOpen)}
              className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
            >
              <span>{storeDrawerOpen ? 'Masquer le guide' : 'Voir les étapes'}</span>
              {storeDrawerOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Expandable Store Steps with direct actions */}
          {storeDrawerOpen && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3 border-t border-teal-100 animate-in fade-in text-xs">
              {[
                { title: '1. Nom & Identité Visuelle', done: true, actionText: 'Vérifié' },
                { title: '2. Catalogue Produits Rattaché', done: true, actionText: 'Connecté' },
                {
                  title: '3. Passerelles de Paiement Actives',
                  done: true,
                  actionText: 'Wave & OM',
                },
                {
                  title: '4. Personnaliser le Template',
                  done: false,
                  actionText: 'Ouvrir l’éditeur',
                },
                {
                  title: '5. Configurer la Livraison & Taxes',
                  done: false,
                  actionText: 'Configurer',
                },
                {
                  title: '6. Connecter un Nom de Domaine',
                  done: false,
                  actionText: 'Lier domaine',
                },
              ].map((step, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border flex items-center justify-between transition ${
                    step.done
                      ? 'bg-white border-teal-200 text-teal-900'
                      : 'bg-white/80 border-slate-200 text-slate-700 hover:border-teal-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {step.done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                    )}
                    <span className="font-semibold">{step.title}</span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      step.done
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-teal-50 text-teal-700 border border-teal-200'
                    }`}
                  >
                    {step.actionText}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Filter Bar (Folders + Search) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedFolder('ALL')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition shrink-0 ${
              selectedFolder === 'ALL'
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
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition shrink-0 ${
                selectedFolder === f.id
                  ? 'bg-teal-50 text-teal-800 border border-teal-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              📁 {f.name} ({f._count?.projects ?? 0})
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom ou slug…"
            className="w-full rounded-xl border border-slate-200 pl-8 pr-3 py-1.5 text-xs text-slate-900 outline-none focus:border-teal-500 shadow-2xs"
          />
        </div>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="p-16 text-center text-xs text-slate-400 font-medium">
          Chargement des projets…
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-16 text-center shadow-2xs">
          <Layers className="h-10 w-10 text-teal-600 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-900">Aucun projet trouvé</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Créez votre premier {kind.toLowerCase()} en partant de zéro, avec le générateur IA ou
            depuis un modèle professionnel.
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
              className="group relative cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:shadow-md hover:border-teal-300 transition space-y-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4
                    className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition truncate"
                    title={p.name}
                  >
                    {p.name}
                  </h4>
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        p.status === 'PUBLISHED'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {p.status === 'PUBLISHED' ? 'En ligne' : 'Brouillon'}
                    </span>

                    {/* ⋮ Dropdown Button */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(openMenuId === p.id ? null : p.id);
                        }}
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition"
                        title="Actions"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </button>

                      {/* Dropdown Menu */}
                      {openMenuId === p.id && (
                        <>
                          <div
                            className="fixed inset-0 z-40"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuId(null);
                            }}
                          />
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-0 top-6 z-50 w-44 rounded-xl border border-[#E3DDD2] bg-white py-1 shadow-2xl text-xs animate-in fade-in"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onSelectProject(p.id);
                              }}
                              className="w-full px-3 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium"
                            >
                              <Pencil className="h-3.5 w-3.5 text-teal-600" />
                              Modifier / Ouvrir
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                setOpenMenuId(null);
                                void handleCloneProject(e, p.id);
                              }}
                              className="w-full px-3 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium"
                            >
                              <Copy className="h-3.5 w-3.5 text-teal-600" />
                              Dupliquer / Cloner
                            </button>
                            <a
                              href={`/s/${p.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              onClick={() => setOpenMenuId(null)}
                              className="w-full px-3 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium"
                            >
                              <Eye className="h-3.5 w-3.5 text-teal-600" />
                              Aperçu en direct
                            </a>
                            <div className="my-1 border-t border-slate-100" />
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setDeleting(p);
                              }}
                              className="w-full px-3 py-2 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-medium"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Supprimer
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 font-mono mt-1 truncate">/s/{p.slug}</p>

                <div className="mt-4 flex items-center gap-3 text-xs text-slate-600">
                  <span className="font-semibold">
                    {p._count.pages} {p._count.pages > 1 ? 'étapes' : 'étape'}
                  </span>
                  {p.folder && (
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                      📁 {p.folder.name}
                    </span>
                  )}
                  {p.domain && (
                    <span className="rounded bg-teal-50 px-2 py-0.5 text-[10px] font-medium text-teal-700 border border-teal-200">
                      🌐 {p.domain.hostname}
                    </span>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
                <span className="text-slate-400 text-[11px]">
                  {new Date(p.createdAt).toLocaleDateString('fr-FR')}
                </span>
                <span className="font-bold text-teal-600 group-hover:translate-x-0.5 transition flex items-center gap-0.5">
                  Gérer <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: 3-Way Project Creation */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title={
          createMode === 'TEMPLATES'
            ? 'Bibliothèque de modèles professionnels'
            : 'Créer un nouveau projet'
        }
        maxWidth={createMode === 'TEMPLATES' ? 'xl' : 'lg'}
      >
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
                <p className="text-slate-500 mt-1">
                  Créez une toile vierge et composez librement vos sections.
                </p>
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
                <p className="text-slate-600 mt-1">
                  Générez un tunnel complet de 3 étapes adapté à votre niche MLM.
                </p>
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
                <p className="text-slate-500 mt-1">
                  Choisissez parmi nos templates pré-conçus à haute conversion.
                </p>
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
                L’IA génère un tunnel complet de 3 étapes (Capture Opt-in, Offre & Bon de commande,
                Page de Remerciement) avec textes et appels à l’action adaptés.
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
            {/* Category tabs */}
            <div className="flex gap-2 border-b border-slate-200 pb-2">
              {[
                { id: 'ALL', label: 'Recommandés pour vous' },
                { id: 'TUNNEL', label: 'Tunnels (4)' },
                { id: 'WEBSITE', label: 'Sites Web (3)' },
                { id: 'STORE', label: 'Boutiques (2)' },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedTemplateCategory(c.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    selectedTemplateCategory === c.id
                      ? 'bg-teal-50 text-teal-800 border border-teal-200'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Template Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
              {filteredTemplates.map((tmpl) => (
                <div
                  key={tmpl.id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-teal-400 bg-white hover:bg-teal-50/20 transition space-y-3 flex flex-col justify-between shadow-2xs"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-1">
                      <span className="font-bold text-slate-900 text-xs">{tmpl.name}</span>
                      <span className="rounded bg-teal-50 text-teal-700 text-[10px] font-bold px-1.5 py-0.5 border border-teal-200 shrink-0">
                        {tmpl.kind}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">{tmpl.description}</p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {(tmpl.badges || []).map((b, i) => (
                        <span
                          key={i}
                          className="text-[9px] bg-slate-100 text-slate-600 font-medium px-1.5 py-0.5 rounded"
                        >
                          ✓ {b}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">
                      {tmpl.pages?.length || 0} pages complètes
                    </span>
                    <button
                      type="button"
                      disabled={applyingTemplate}
                      onClick={() => handleApplyTemplate(tmpl.id)}
                      className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700 shadow-xs transition"
                    >
                      {applyingTemplate ? 'Application…' : 'Utiliser ce modèle →'}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-start">
              <button
                type="button"
                onClick={() => setCreateMode('CHOICE')}
                className="text-slate-500 hover:text-slate-800 font-semibold"
              >
                ← Retour au choix
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal: New Folder */}
      <Modal
        open={showFolderModal}
        onClose={() => setShowFolderModal(false)}
        title="Créer un nouveau dossier"
        maxWidth="md"
      >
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
