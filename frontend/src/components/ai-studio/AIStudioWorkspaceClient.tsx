'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Wand2,
  Share2,
  Upload,
  Globe,
  Code2,
  Eye,
  CheckCircle2,
  Clock,
  History,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Sparkles,
  Settings,
  Pencil,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { AIStudioChatPanel } from './AIStudioChatPanel';
import { AIStudioCanvas } from './AIStudioCanvas';
import { AIStudioInspector } from './AIStudioInspector';
import { AIStudioCodeEditor } from './AIStudioCodeEditor';
import { AIStudioVersionsModal } from './AIStudioVersionsModal';

type WorkspaceProject = {
  id: string;
  name: string;
  slug: string;
  type: string;
  status: 'DRAFT' | 'IN_PROGRESS' | 'PUBLISHED' | 'ARCHIVED';
  description: string | null;
  designDna: any;
  pages: Array<{
    id: string;
    title: string;
    slug: string;
    order: number;
    isHomePage: boolean;
    layoutTreeJson: any;
  }>;
  files: Array<{
    id: string;
    path: string;
    content: string;
    fileType: string;
    sizeBytes: number;
  }>;
  conversations: Array<{
    id: string;
    messages: Array<{
      id: string;
      role: 'user' | 'assistant' | 'system';
      content: string;
      createdAt: string;
    }>;
  }>;
  versions: Array<{
    id: string;
    versionNumber: number;
    name: string | null;
    changelog: string | null;
    createdAt: string;
  }>;
  deployments: Array<{
    id: string;
    url: string;
    deployedAt: string;
  }>;
};

export function AIStudioWorkspaceClient({
  projectId,
  locale,
}: {
  projectId: string;
  locale: string;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [project, setProject] = useState<WorkspaceProject | null>(null);
  const [loading, setLoading] = useState(true);

  // View mode
  const [activeView, setActiveView] = useState<'CANVAS' | 'CODE'>('CANVAS');
  const [activePageSlug, setActivePageSlug] = useState<string>('');

  // Selected node in canvas
  const [selectedNode, setSelectedNode] = useState<{
    id: string;
    tag: string;
    text?: string;
    classes?: string;
  } | null>(null);

  // Versions Modal
  const [showVersionsModal, setShowVersionsModal] = useState(false);

  // Publish Modal & State
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Project Name Inline Edit
  const [isEditingName, setIsEditingName] = useState(false);
  const [projectName, setProjectName] = useState('');

  const loadProject = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api<{ project?: WorkspaceProject }>(
        `/api/syncrolum/ai-studio/projects/${projectId}`
      );
      if (res?.project) {
        setProject(res.project);
        setProjectName(res.project.name);
        const home = res.project.pages.find((p) => p.isHomePage) || res.project.pages[0];
        if (home) setActivePageSlug(home.slug);
      }
    } catch {
      toast('Erreur lors du chargement du projet.', 'error');
    } finally {
      setLoading(false);
    }
  }, [projectId, toast]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  async function handleSaveName() {
    if (!projectName.trim() || !project || projectName === project.name) {
      setIsEditingName(false);
      return;
    }
    try {
      await api(`/api/syncrolum/ai-studio/projects/${projectId}`, {
        method: 'PATCH',
        body: { name: projectName.trim() },
      });
      setProject((prev) => (prev ? { ...prev, name: projectName.trim() } : null));
      toast('Nom du projet mis à jour.', 'success');
    } catch {
      toast('Erreur lors du renommage.', 'error');
    } finally {
      setIsEditingName(false);
    }
  }

  async function handlePublish() {
    setPublishing(true);
    try {
      const res = await api<{ success: boolean; url: string; versionNumber: number }>(
        `/api/syncrolum/ai-studio/projects/${projectId}/publish`,
        { method: 'POST' }
      );

      if (res?.url) {
        setPublishedUrl(res.url);
        toast('Projet publié avec succès sur le réseau mondial !', 'success');
        void loadProject();
      }
    } catch {
      toast('Erreur lors de la publication.', 'error');
    } finally {
      setPublishing(false);
    }
  }

  function handleCopyPublishedUrl() {
    if (!publishedUrl) return;
    const full = publishedUrl.startsWith('http') ? publishedUrl : `${window.location.origin}${publishedUrl}`;
    navigator.clipboard.writeText(full);
    setCopiedLink(true);
    toast('Lien copié dans le presse-papier !', 'success');
    setTimeout(() => setCopiedLink(false), 2000);
  }

  if (loading || !project) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-teal-600" />
          <p className="text-sm font-bold text-slate-700">Chargement de votre Studio IA...</p>
        </div>
      </div>
    );
  }

  // Find active compiled HTML
  const indexHtmlFile = project.files.find((f) => f.path === 'index.html');
  const compiledHtml = indexHtmlFile?.content || '<html><body><h1 style="text-align:center;margin-top:50px;">Aperçu Indisponible</h1></body></html>';

  const isPublished = project.status === 'PUBLISHED';
  const publicPath = `/ai/${project.slug}`;

  return (
    <div className="flex h-screen flex-col bg-slate-50 overflow-hidden">
      {/* ───────── Top Navigation Bar ───────── */}
      <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 shrink-0 shadow-2xs z-20">
        {/* Left: Back & Title */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(`/${locale}/app/ai-studio`)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Projets</span>
          </button>

          <div className="h-4 w-px bg-slate-200" />

          {/* Project Name editable */}
          <div className="flex items-center gap-2">
            {isEditingName ? (
              <input
                type="text"
                value={projectName}
                autoFocus
                onChange={(e) => setProjectName(e.target.value)}
                onBlur={handleSaveName}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                className="rounded-lg border border-teal-500 px-2 py-0.5 text-xs font-bold text-slate-900 focus:outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingName(true)}
                className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 hover:text-teal-700 transition"
              >
                <span>{project.name}</span>
                <Pencil className="h-3 w-3 text-slate-400 group-hover:text-teal-600 transition" />
              </button>
            )}

            {/* Version badge */}
            <button
              type="button"
              onClick={() => setShowVersionsModal(true)}
              className="inline-flex items-center gap-1 rounded-md bg-slate-100 hover:bg-teal-50 hover:text-teal-800 border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600 transition"
              title="Gérer les versions et sauvegardes"
            >
              <History className="h-3 w-3 text-teal-600" />
              <span>v{project.versions[0]?.versionNumber || 1}</span>
            </button>
          </div>
        </div>

        {/* Center: View Switcher (Canvas / Code) */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveView('CANVAS')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition ${
              activeView === 'CANVAS'
                ? 'bg-white text-teal-800 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Aperçu Visuel</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('CODE')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition ${
              activeView === 'CODE'
                ? 'bg-white text-teal-800 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Code Source</span>
          </button>
        </div>

        {/* Right: Actions & Publish CTA */}
        <div className="flex items-center gap-2">
          {/* Public Link button if published */}
          {isPublished && (
            <a
              href={publicPath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition"
              title="Voir le site en direct"
            >
              <Globe className="h-3.5 w-3.5 text-emerald-600" />
              <span className="hidden md:inline">En Ligne</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}

          {/* Publish Button */}
          <button
            type="button"
            onClick={() => setShowPublishModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-teal-700 active:scale-[0.98] transition"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Publier</span>
          </button>
        </div>
      </header>

      {/* ───────── Workspace Body Tri-Panels ───────── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Conversational AI Copilot */}
        <AIStudioChatPanel
          projectId={project.id}
          conversationId={project.conversations[0]?.id || ''}
          initialMessages={project.conversations[0]?.messages || []}
          onProjectUpdated={(up) => {
            setProject(up);
          }}
        />

        {/* Center: Canvas or Code Editor */}
        {activeView === 'CANVAS' ? (
          <AIStudioCanvas
            pages={project.pages}
            activePageSlug={activePageSlug}
            onSelectPage={(slug) => setActivePageSlug(slug)}
            compiledHtml={compiledHtml}
            onNodeSelected={(node) => setSelectedNode(node)}
            selectedNodeId={selectedNode?.id || null}
          />
        ) : (
          <AIStudioCodeEditor
            projectId={project.id}
            files={project.files}
            onFilesUpdated={(updatedFiles) => {
              setProject((prev) => (prev ? { ...prev, files: updatedFiles as any } : null));
            }}
          />
        )}

        {/* Right: Inspector and Integrations */}
        <AIStudioInspector
          projectId={project.id}
          selectedNode={selectedNode}
          designDna={project.designDna}
        />
      </div>

      {/* ───────── Versions & Rollback Modal ───────── */}
      <AIStudioVersionsModal
        open={showVersionsModal}
        onClose={() => setShowVersionsModal(false)}
        projectId={project.id}
        versions={project.versions}
        currentVersionNumber={project.versions[0]?.versionNumber || 1}
        onRollbackComplete={(restored) => {
          setProject(restored);
        }}
      />

      {/* ───────── Publish Confirmation Modal ───────── */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-6 space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                <Upload className="h-6 w-6" />
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-900">Publier votre projet en ligne</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Votre expérience sera immédiatement déployée sur l&apos;infrastructure globale ultra-rapide de Syncrolum.
                </p>
              </div>

              {publishedUrl ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-800 text-xs font-bold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>Déploiement mondial réussi !</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white border border-emerald-200 px-3 py-2 text-xs">
                    <span className="font-mono text-slate-700 truncate">{publishedUrl}</span>
                    <button
                      type="button"
                      onClick={handleCopyPublishedUrl}
                      className="p-1 rounded text-slate-500 hover:text-emerald-700 transition"
                      title="Copier le lien"
                    >
                      {copiedLink ? (
                        <Check className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <a
                    href={publishedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
                  >
                    <span>Visiter le site maintenant</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>URL Publique :</span>
                    <span className="font-mono text-teal-800 font-bold">{publicPath}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Pages incluses :</span>
                    <span className="font-bold text-slate-900">{project.pages.length}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>CDN & Cache :</span>
                    <span className="text-emerald-600 font-bold">Activé (Edge Cloud)</span>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowPublishModal(false);
                  setPublishedUrl(null);
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
              >
                {publishedUrl ? 'Fermer' : 'Annuler'}
              </button>

              {!publishedUrl && (
                <button
                  type="button"
                  disabled={publishing}
                  onClick={handlePublish}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs disabled:opacity-50"
                >
                  {publishing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Publication...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-3.5 w-3.5" />
                      <span>Lancer la publication</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
