/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  FolderPlus,
  Sparkles,
  UploadCloud,
  ChevronDown,
  Search,
  Grid,
  List,
  MoreVertical,
  Folder,
  Image as ImageIcon,
  Video as VideoIcon,
  Music,
  FileText,
  Link2,
  Trash2,
  RotateCcw,
  ExternalLink,
  Copy,
  Check,
  Download,
  FolderInput,
  Eye,
  SlidersHorizontal,
  Home,
  ChevronRight,
  HardDrive,
  Info,
  CheckCircle2,
  X,
  Loader2,
  Layers,
  ArrowUpDown,
} from 'lucide-react';
import { MediaUploadManager, type UploadProgressItem } from '@/components/media/MediaUploadManager';
import { CreateFolderModal } from '@/components/media/CreateFolderModal';
import { ImportFromUrlModal } from '@/components/media/ImportFromUrlModal';
import { GenerateAiModal } from '@/components/media/GenerateAiModal';
import { ConnectProviderModal } from '@/components/media/ConnectProviderModal';
import { AssetDetailsModal, type MediaAssetItem } from '@/components/media/AssetDetailsModal';
import { MoveItemsModal } from '@/components/media/MoveItemsModal';

export interface MediaFolderItem {
  id: string;
  name: string;
  parentId: string | null;
  itemCount: number;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface MediaClientProps {
  cloudName?: string;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Ko';
  const k = 1024;
  const sizes = ['Octets', 'Ko', 'Mo', 'Go'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i] || 'Mo'}`;
}

export function MediaClient({ cloudName }: MediaClientProps) {
  // Navigation & State
  const [scope, setScope] = useState<'MY_MEDIA' | 'STOCK' | 'TRASH'>('MY_MEDIA');
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [kindFilter, setKindFilter] = useState<'ALL' | 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT'>(
    'ALL',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<
    'NEWEST' | 'OLDEST' | 'NAME_ASC' | 'NAME_DESC' | 'SIZE_DESC'
  >('NEWEST');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Data
  const [folders, setFolders] = useState<MediaFolderItem[]>([]);
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<Array<{ id: string; name: string }>>([]);
  const [stats, setStats] = useState({ usedBytes: 0, totalAssets: 0 });
  const [stockItems, setStockItems] = useState<any[]>([]);
  const [stockCategories, setStockCategories] = useState<any[]>([]);
  const [selectedStockCategory, setSelectedStockCategory] = useState('all');
  const [connections, setConnections] = useState<{
    canva: { status: 'CONNECTED' | 'DISCONNECTED'; accountEmail?: string | null };
    googleDrive: { status: 'CONNECTED' | 'DISCONNECTED'; accountEmail?: string | null };
  }>({
    canva: { status: 'DISCONNECTED' },
    googleDrive: { status: 'DISCONNECTED' },
  });

  const [loading, setLoading] = useState(true);
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Upload Manager state
  const [uploadItems, setUploadItems] = useState<UploadProgressItem[]>([]);

  // Modals state
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [isImportUrlOpen, setIsImportUrlOpen] = useState(false);
  const [isGenerateAiOpen, setIsGenerateAiOpen] = useState(false);
  const [connectProvider, setConnectProvider] = useState<'CANVA' | 'GOOGLE_DRIVE' | null>(null);
  const [inspectingAsset, setInspectingAsset] = useState<MediaAssetItem | null>(null);
  const [movingItems, setMovingItems] = useState<{
    assetIds: string[];
    folderId?: string | null;
  } | null>(null);

  // Dropdown menus state
  const [isImportMenuOpen, setIsImportMenuOpen] = useState(false);
  const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
  const [activeFolderMenuId, setActiveFolderMenuId] = useState<string | null>(null);
  const [activeAssetMenuId, setActiveAssetMenuId] = useState<string | null>(null);

  // Native File Inputs
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // 1. Fetch Media & Stats
  const fetchMedia = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (currentFolderId && scope === 'MY_MEDIA') params.set('folderId', currentFolderId);
      params.set('scope', scope);
      if (kindFilter !== 'ALL') params.set('kind', kindFilter);
      if (searchQuery) params.set('q', searchQuery);
      params.set('sort', sortBy);

      const res = await fetch(`/api/syncrolum/media?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setFolders(data.folders || []);
        setAssets(data.assets || []);
        setBreadcrumbs(data.breadcrumbs || []);
        setStats(data.stats || { usedBytes: 0, totalAssets: 0 });
      }
    } catch {
      showToast('Erreur lors du chargement des médias');
    } finally {
      setLoading(false);
    }
  }, [currentFolderId, scope, kindFilter, searchQuery, sortBy]);

  // 2. Fetch Stock Items
  const fetchStock = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set('q', searchQuery);
      if (selectedStockCategory !== 'all') params.set('category', selectedStockCategory);

      const res = await fetch(`/api/syncrolum/media/stock?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setStockItems(data.items || []);
        setStockCategories(data.categories || []);
      }
    } catch {
      showToast('Erreur lors du chargement de la banque d’images');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, selectedStockCategory]);

  // 3. Fetch Connections
  const fetchConnections = useCallback(async () => {
    try {
      const res = await fetch('/api/syncrolum/media/connections');
      if (res.ok) {
        const data = await res.json();
        setConnections(data.connections);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    void fetchConnections();
  }, [fetchConnections]);

  useEffect(() => {
    if (scope === 'STOCK') {
      void fetchStock();
    } else {
      void fetchMedia();
    }
  }, [scope, fetchMedia, fetchStock]);

  // File Upload Handlers
  const handleUploadFiles = async (filesList: FileList | File[], relativePaths?: string[]) => {
    const files = Array.from(filesList);
    if (files.length === 0) return;

    // Register uploads in upload manager
    const newUploadItems: UploadProgressItem[] = files.map((f) => ({
      id: `${f.name}_${Date.now()}_${Math.random()}`,
      filename: f.name,
      sizeBytes: f.size,
      progress: 20,
      status: 'uploading',
    }));

    setUploadItems((prev) => [...newUploadItems, ...prev]);

    const formData = new FormData();
    if (currentFolderId) formData.append('folderId', currentFolderId);
    files.forEach((f, idx) => {
      formData.append('files', f);
      if (relativePaths && relativePaths[idx]) {
        formData.append('relativePaths', relativePaths[idx]!);
      }
    });

    try {
      // Simulate progress progression
      const progressTimer = setInterval(() => {
        setUploadItems((prev) =>
          prev.map((it) =>
            it.status === 'uploading' ? { ...it, progress: Math.min(92, it.progress + 15) } : it,
          ),
        );
      }, 300);

      const res = await fetch('/api/syncrolum/media/upload', {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressTimer);

      if (res.ok) {
        const data = await res.json();
        const createdAssets = data.assets || [];

        // Mark items as completed
        setUploadItems((prev) =>
          prev.map((it) => {
            const matchedAsset = createdAssets.find(
              (a: any) => a.originalName === it.filename || a.name === it.filename,
            );
            return {
              ...it,
              progress: 100,
              status: 'completed',
              url: matchedAsset ? matchedAsset.url : it.url,
            };
          }),
        );

        showToast(`${createdAssets.length} fichier(s) importé(s) avec succès`);
        void fetchMedia();
      } else {
        const errorData = await res.json().catch(() => ({}));
        setUploadItems((prev) =>
          prev.map((it) =>
            it.status === 'uploading'
              ? { ...it, status: 'error', errorMessage: errorData.message || 'Échec upload' }
              : it,
          ),
        );
        showToast(errorData.message || 'Erreur lors de l’importation');
      }
    } catch {
      setUploadItems((prev) =>
        prev.map((it) =>
          it.status === 'uploading'
            ? { ...it, status: 'error', errorMessage: 'Erreur réseau' }
            : it,
        ),
      );
      showToast('Erreur de connexion lors de l’upload');
    }
  };

  // Folder Actions
  const handleCreateFolder = async (name: string) => {
    const res = await fetch('/api/syncrolum/media/folders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, parentId: currentFolderId }),
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || 'Impossible de créer le dossier');
    }
    showToast(`Dossier « ${name} » créé`);
    void fetchMedia();
  };

  const handleDeleteFolder = async (folderId: string, permanent = false) => {
    if (
      !confirm(
        permanent
          ? 'Supprimer définitivement ce dossier et son contenu ?'
          : 'Mettre ce dossier à la corbeille ?',
      )
    )
      return;
    const res = await fetch(`/api/syncrolum/media/folders/${folderId}?permanent=${permanent}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      showToast(
        permanent ? 'Dossier supprimé définitivement' : 'Dossier déplacé dans la corbeille',
      );
      void fetchMedia();
    }
  };

  const handleRestoreFolder = async (folderId: string) => {
    const res = await fetch(`/api/syncrolum/media/folders/${folderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ restore: true }),
    });
    if (res.ok) {
      showToast('Dossier restauré avec succès');
      void fetchMedia();
    }
  };

  // Asset Actions
  const handleUpdateAsset = async (id: string, data: { name?: string; altText?: string }) => {
    const res = await fetch(`/api/syncrolum/media/assets/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || 'Échec de la mise à jour');
    }
    showToast('Média mis à jour');
    void fetchMedia();
  };

  const handleDeleteAsset = async (id: string, permanent = false) => {
    const res = await fetch(`/api/syncrolum/media/assets/${id}?permanent=${permanent}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      showToast(permanent ? 'Média supprimé définitivement' : 'Média placé dans la corbeille');
      void fetchMedia();
    }
  };

  const handleRestoreAsset = async (id: string) => {
    const res = await fetch(`/api/syncrolum/media/assets/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ restore: true }),
    });
    if (res.ok) {
      showToast('Média restauré avec succès');
      void fetchMedia();
    }
  };

  // Bulk Actions
  const handleBulkAction = async (
    action: 'MOVE' | 'TRASH' | 'RESTORE' | 'DELETE',
    targetFolderId?: string | null,
  ) => {
    if (selectedAssetIds.length === 0) return;
    const res = await fetch('/api/syncrolum/media/assets/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action,
        assetIds: selectedAssetIds,
        targetFolderId,
      }),
    });
    if (res.ok) {
      showToast(`Action exécutée sur ${selectedAssetIds.length} élément(s)`);
      setSelectedAssetIds([]);
      void fetchMedia();
    }
  };

  // URL Import
  const handleImportFromUrl = async (url: string, name?: string) => {
    const res = await fetch('/api/syncrolum/media/upload-from-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url,
        name,
        action: 'IMPORT',
        folderId: currentFolderId,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Échec de l’importation');
    }
    showToast('Fichier importé avec succès');
    void fetchMedia();
  };

  // AI Generation
  const handleGenerateAi = async (data: {
    prompt: string;
    style: 'realistic' | '3d' | 'minimalist' | 'watercolor' | 'corporate' | 'digital-art';
    aspect: '1:1' | '16:9' | '9:16';
  }) => {
    const res = await fetch('/api/syncrolum/media/generate-ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...data,
        folderId: currentFolderId,
      }),
    });
    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.message || 'Échec de la génération par l’IA');
    }
    showToast('Image IA générée et ajoutée à la médiathèque !');
    void fetchMedia();
  };

  // Stock Photo Import
  const handleImportStock = async (stockItem: any) => {
    try {
      const res = await fetch('/api/syncrolum/media/stock/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: stockItem.url,
          title: stockItem.title,
          folderId: currentFolderId,
        }),
      });
      if (res.ok) {
        showToast('Image importée dans vos médias !');
        setScope('MY_MEDIA');
      } else {
        showToast('Erreur lors de l’importation');
      }
    } catch {
      showToast('Erreur lors de l’importation');
    }
  };

  // Connections
  const handleConnectProvider = async (provider: 'CANVA' | 'GOOGLE_DRIVE', email?: string) => {
    const res = await fetch('/api/syncrolum/media/connections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, accountEmail: email }),
    });
    if (res.ok) {
      showToast(`Connexion à ${provider === 'CANVA' ? 'Canva' : 'Google Drive'} activée`);
      void fetchConnections();
    }
  };

  const handleDisconnectProvider = async (provider: 'CANVA' | 'GOOGLE_DRIVE') => {
    const res = await fetch(`/api/syncrolum/media/connections?provider=${provider}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      showToast(`Déconnexion de ${provider === 'CANVA' ? 'Canva' : 'Google Drive'} effectuée`);
      void fetchConnections();
    }
  };

  const copyAssetUrl = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    showToast('Lien direct copié dans le presse-papier');
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Drag and Drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };
  const handleDragLeave = () => {
    setIsDragOver(false);
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void handleUploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative min-h-[calc(100vh-4rem)] flex flex-col bg-slate-50/50"
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-800 shadow-xl animate-in fade-in slide-in-from-top-2">
          {toastMessage}
        </div>
      )}

      {/* Drag & Drop Visual Overlay */}
      {isDragOver && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-teal-900/60 p-6 backdrop-blur-sm text-white">
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-teal-300 bg-teal-800/80 p-12 text-center shadow-2xl">
            <UploadCloud className="h-16 w-16 text-teal-200 animate-bounce" />
            <h3 className="text-xl font-bold">Déposez vos fichiers ici</h3>
            <p className="text-sm text-teal-100">
              Importation directe dans {currentFolderId ? 'ce dossier' : 'la médiathèque'}
            </p>
          </div>
        </div>
      )}

      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={(e) => {
          if (e.target.files) void handleUploadFiles(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        // @ts-expect-error — non-standard attributes used for folder upload
        webkitdirectory="true"
        directory="true"
        onChange={(e) => {
          if (e.target.files) {
            const files = Array.from(e.target.files);
            const relPaths = files.map((f: any) => f.webkitRelativePath || f.name);
            void handleUploadFiles(files, relPaths);
          }
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* ─────────────────────────────────────────────────────────────
          1. HEADER & ACTIONS PRINCIPALES (Strict Vert/Teal & Blanc)
         ───────────────────────────────────────────────────────────── */}
      <header className="border-b border-slate-200 bg-white px-6 py-4 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
              <span>Médiathèque</span>
              <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 border border-teal-100">
                {stats.totalAssets} fichier{stats.totalAssets > 1 ? 's' : ''}
              </span>
            </h1>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
              <HardDrive className="h-3.5 w-3.5 text-slate-400" />
              <span>{formatBytes(stats.usedBytes)} d&apos;espace de stockage utilisé</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Connect Canva */}
            <button
              type="button"
              onClick={() => setConnectProvider('CANVA')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all shadow-xs ${
                connections.canva.status === 'CONNECTED'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div
                className={`h-2 w-2 rounded-full ${
                  connections.canva.status === 'CONNECTED' ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              />
              <span>Connecter Canva</span>
            </button>

            {/* Connect Google Drive */}
            <button
              type="button"
              onClick={() => setConnectProvider('GOOGLE_DRIVE')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all shadow-xs ${
                connections.googleDrive.status === 'CONNECTED'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div
                className={`h-2 w-2 rounded-full ${
                  connections.googleDrive.status === 'CONNECTED' ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              />
              <span>Connecter Drive</span>
            </button>

            {/* Generate with AI */}
            <button
              type="button"
              onClick={() => setIsGenerateAiOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/60 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 transition-colors shadow-xs"
            >
              <Sparkles className="h-4 w-4 text-teal-600" />
              <span>Générer par IA</span>
            </button>

            {/* New Folder */}
            <button
              type="button"
              onClick={() => setIsCreateFolderOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
            >
              <FolderPlus className="h-4 w-4 text-teal-600" />
              <span>Nouveau dossier</span>
            </button>

            {/* Primary Import Button ▾ */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsImportMenuOpen(!isImportMenuOpen)}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition-colors"
              >
                <UploadCloud className="h-4 w-4" />
                <span>Importer</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-80" />
              </button>

              {isImportMenuOpen && (
                <div
                  onMouseLeave={() => setIsImportMenuOpen(false)}
                  className="absolute right-0 mt-1.5 w-56 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl z-30 text-xs animate-in fade-in zoom-in-95 duration-100"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsImportMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900"
                  >
                    <UploadCloud className="h-4 w-4 text-teal-600" />
                    <span>Importer un fichier</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsImportMenuOpen(false);
                      folderInputRef.current?.click();
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900"
                  >
                    <Folder className="h-4 w-4 text-teal-600" />
                    <span>Importer un dossier</span>
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setIsImportMenuOpen(false);
                      setIsImportUrlOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900"
                  >
                    <Link2 className="h-4 w-4 text-teal-600" />
                    <span>Importer depuis une URL</span>
                  </button>
                </div>
              )}
            </div>

            {/* Context Menu ⋮ */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsSettingsMenuOpen(!isSettingsMenuOpen)}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition-colors shadow-xs"
              >
                <MoreVertical className="h-4 w-4" />
              </button>

              {isSettingsMenuOpen && (
                <div
                  onMouseLeave={() => setIsSettingsMenuOpen(false)}
                  className="absolute right-0 mt-1.5 w-52 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl z-30 text-xs animate-in fade-in zoom-in-95 duration-100"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsSettingsMenuOpen(false);
                      setScope(scope === 'TRASH' ? 'MY_MEDIA' : 'TRASH');
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Trash2 className="h-4 w-4 text-slate-500" />
                    <span>{scope === 'TRASH' ? 'Retour aux médias' : 'Aller à la corbeille'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSettingsMenuOpen(false);
                      showToast('Quota de stockage : Illimité sous votre forfait actif.');
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <SlidersHorizontal className="h-4 w-4 text-slate-500" />
                    <span>Paramètres de stockage</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────────
          2. BARRE DE FILTRES & D'AFFICHAGE
         ───────────────────────────────────────────────────────────── */}
      <section className="border-b border-slate-200 bg-white px-6 py-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Source Tabs */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50/80 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setScope('MY_MEDIA');
                setCurrentFolderId(null);
              }}
              className={`rounded-lg px-3.5 py-1.5 transition-all ${
                scope === 'MY_MEDIA'
                  ? 'bg-white text-teal-800 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mes médias
            </button>
            <button
              type="button"
              onClick={() => setScope('STOCK')}
              className={`rounded-lg px-3.5 py-1.5 transition-all ${
                scope === 'STOCK'
                  ? 'bg-white text-teal-800 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Banque d&apos;images
            </button>
            <button
              type="button"
              onClick={() => {
                setScope('TRASH');
                setCurrentFolderId(null);
              }}
              className={`rounded-lg px-3.5 py-1.5 transition-all ${
                scope === 'TRASH'
                  ? 'bg-white text-teal-800 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Corbeille
            </button>
          </div>

          {/* Search, Sort, Filters, Grid/List */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative min-w-[240px] flex-1 md:w-72 md:flex-none">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un média ou explorer..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder-slate-400 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-1 focus:ring-teal-600"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e: any) => setSortBy(e.target.value)}
                className="appearance-none rounded-xl border border-slate-200 bg-white py-1.5 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none hover:bg-slate-50 transition-colors focus:border-teal-600 cursor-pointer"
              >
                <option value="NEWEST">Modifié : plus récent</option>
                <option value="OLDEST">Plus ancien</option>
                <option value="NAME_ASC">Nom (A - Z)</option>
                <option value="NAME_DESC">Nom (Z - A)</option>
                <option value="SIZE_DESC">Taille décroissante</option>
              </select>
              <ArrowUpDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400" />
            </div>

            {/* Kind Filter (Images, Vidéos, etc.) */}
            {scope !== 'STOCK' && (
              <div className="relative">
                <select
                  value={kindFilter}
                  onChange={(e: any) => setKindFilter(e.target.value)}
                  className="appearance-none rounded-xl border border-slate-200 bg-white py-1.5 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none hover:bg-slate-50 transition-colors focus:border-teal-600 cursor-pointer"
                >
                  <option value="ALL">Tous les types</option>
                  <option value="IMAGE">Images</option>
                  <option value="VIDEO">Vidéos</option>
                  <option value="AUDIO">Audio</option>
                  <option value="DOCUMENT">Documents</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400" />
              </div>
            )}

            {/* Stock Category Filter */}
            {scope === 'STOCK' && (
              <div className="relative">
                <select
                  value={selectedStockCategory}
                  onChange={(e) => setSelectedStockCategory(e.target.value)}
                  className="appearance-none rounded-xl border border-slate-200 bg-white py-1.5 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none hover:bg-slate-50 transition-colors focus:border-teal-600 cursor-pointer"
                >
                  {stockCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400" />
              </div>
            )}

            {/* View Mode Toggle (Grid / List) */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-slate-600">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`rounded-lg p-1.5 transition-colors ${
                  viewMode === 'grid' ? 'bg-white text-teal-700 shadow-xs' : 'hover:text-slate-900'
                }`}
                title="Affichage en grille"
              >
                <Grid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`rounded-lg p-1.5 transition-colors ${
                  viewMode === 'list' ? 'bg-white text-teal-700 shadow-xs' : 'hover:text-slate-900'
                }`}
                title="Affichage en liste"
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. BREADCRUMBS & BULK ACTIONS BAR
         ───────────────────────────────────────────────────────────── */}
      <section className="bg-slate-50 px-6 py-2 border-b border-slate-200/80 flex items-center justify-between text-xs">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-1.5 text-slate-600 overflow-x-auto py-0.5">
          <button
            type="button"
            onClick={() => setCurrentFolderId(null)}
            className={`inline-flex items-center gap-1 font-medium hover:text-teal-700 ${
              currentFolderId === null ? 'font-bold text-teal-800' : ''
            }`}
          >
            <Home className="h-3.5 w-3.5 text-teal-600" />
            <span>Dossiers</span>
          </button>
          {breadcrumbs.map((b) => (
            <div key={b.id} className="flex items-center gap-1.5">
              <ChevronRight className="h-3 w-3 text-slate-400" />
              <button
                type="button"
                onClick={() => setCurrentFolderId(b.id)}
                className={`hover:text-teal-700 truncate max-w-[150px] ${
                  currentFolderId === b.id ? 'font-bold text-teal-800' : 'font-medium'
                }`}
              >
                {b.name}
              </button>
            </div>
          ))}
          {scope === 'TRASH' && (
            <div className="flex items-center gap-1.5 text-red-600 font-bold">
              <ChevronRight className="h-3 w-3 text-slate-400" />
              <span>Corbeille</span>
            </div>
          )}
        </div>

        {/* Bulk Action Controls */}
        {selectedAssetIds.length > 0 && (
          <div className="flex items-center gap-2 animate-in fade-in duration-100">
            <span className="font-semibold text-slate-800">
              {selectedAssetIds.length} sélectionné(s)
            </span>
            {scope !== 'TRASH' ? (
              <>
                <button
                  type="button"
                  onClick={() => setMovingItems({ assetIds: selectedAssetIds })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <FolderInput className="h-3 w-3 text-teal-600" />
                  <span>Déplacer</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleBulkAction('TRASH')}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 font-medium text-red-700 hover:bg-red-100 transition-colors"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Mettre à la corbeille</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void handleBulkAction('RESTORE')}
                  className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 font-medium text-teal-800 hover:bg-teal-100 transition-colors"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Restaurer</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Supprimer définitivement ces éléments ?')) {
                      void handleBulkAction('DELETE');
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 font-medium text-red-700 hover:bg-red-100 transition-colors"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Supprimer définitivement</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setSelectedAssetIds([])}
              className="text-slate-400 hover:text-slate-600 ml-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* ─────────────────────────────────────────────────────────────
          4. ZONE DE TRAVAIL INTERACTIVE
         ───────────────────────────────────────────────────────────── */}
      <main className="flex-1 p-6">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
          </div>
        ) : scope === 'STOCK' ? (
          /* Stock Catalog View */
          <div>
            <div className="mb-4">
              <h2 className="text-sm font-bold text-slate-800">
                Photos libres de droits prêtes pour vos tunnels et pages
              </h2>
              <p className="text-xs text-slate-500">
                Importation en 1 clic dans votre médiathèque personnelle.
              </p>
            </div>
            {stockItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center text-slate-500">
                <ImageIcon className="h-12 w-12 text-slate-300 mb-2" />
                <p className="text-sm font-semibold">Aucun résultat dans la banque d&apos;images</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {stockItems.map((item) => (
                  <div
                    key={item.id}
                    className="group relative flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs hover:border-teal-600 hover:shadow-lg transition-all"
                  >
                    <div className="aspect-video w-full bg-slate-100 overflow-hidden relative">
                      <img
                        src={item.thumbUrl}
                        alt={item.title}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-2 left-2 rounded-md bg-black/60 px-2 py-0.5 text-[10px] text-white">
                        {item.author}
                      </div>
                    </div>
                    <div className="p-3.5 flex flex-col justify-between flex-1 gap-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-800 line-clamp-2 leading-relaxed">
                          {item.title}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleImportStock(item)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-50 py-2 text-xs font-bold text-teal-700 hover:bg-teal-600 hover:text-white transition-colors"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Importer dans mes médias</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* My Media or Trash View */
          <div className="space-y-8">
            {/* Dossiers Section */}
            {folders.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3.5 flex items-center gap-2">
                  <Folder className="h-4 w-4 text-teal-600" />
                  <span>Dossiers ({folders.length})</span>
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
                  {folders.map((f) => (
                    <div
                      key={f.id}
                      onDoubleClick={() => {
                        if (scope !== 'TRASH') setCurrentFolderId(f.id);
                      }}
                      className="group relative flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3 hover:border-teal-600 hover:shadow-md transition-all cursor-pointer"
                    >
                      <div
                        onClick={() => {
                          if (scope !== 'TRASH') setCurrentFolderId(f.id);
                        }}
                        className="flex items-center gap-2.5 min-w-0"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 group-hover:scale-105 transition-transform">
                          <Folder className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-800 truncate" title={f.name}>
                            {f.name}
                          </p>
                          <p className="text-[11px] text-slate-400">{f.itemCount} éléments</p>
                        </div>
                      </div>

                      {/* Folder context menu */}
                      <div className="absolute top-2 right-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveFolderMenuId(activeFolderMenuId === f.id ? null : f.id);
                          }}
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </button>

                        {activeFolderMenuId === f.id && (
                          <div
                            onMouseLeave={() => setActiveFolderMenuId(null)}
                            className="absolute right-0 mt-1 w-44 rounded-xl border border-slate-200 bg-white py-1 shadow-xl z-20 text-xs animate-in fade-in zoom-in-95"
                          >
                            {scope !== 'TRASH' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveFolderMenuId(null);
                                    setCurrentFolderId(f.id);
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50"
                                >
                                  <Folder className="h-3.5 w-3.5 text-teal-600" /> Ouvrir
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveFolderMenuId(null);
                                    void handleDeleteFolder(f.id, false);
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" /> Corbeille
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveFolderMenuId(null);
                                    void handleRestoreFolder(f.id);
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-teal-700 hover:bg-teal-50"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" /> Restaurer
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveFolderMenuId(null);
                                    void handleDeleteFolder(f.id, true);
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" /> Supprimer définitivement
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Fichiers Section */}
            <div>
              <div className="flex items-center justify-between mb-3.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-teal-600" />
                  <span>Fichiers ({assets.length})</span>
                </h3>
                {assets.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedAssetIds.length === assets.length) {
                        setSelectedAssetIds([]);
                      } else {
                        setSelectedAssetIds(assets.map((a) => a.id));
                      }
                    }}
                    className="text-xs font-semibold text-teal-700 hover:text-teal-900"
                  >
                    {selectedAssetIds.length === assets.length
                      ? 'Tout désélectionner'
                      : 'Tout sélectionner'}
                  </button>
                )}
              </div>

              {/* Empty State */}
              {assets.length === 0 && folders.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 mb-4">
                    <UploadCloud className="h-8 w-8" />
                  </div>
                  <h4 className="text-base font-bold text-slate-900">
                    {scope === 'TRASH'
                      ? 'La corbeille est vide'
                      : 'Aucun fichier dans cet emplacement'}
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm mt-1 mb-5">
                    {scope === 'TRASH'
                      ? 'Les médias et dossiers supprimés apparaîtront ici avant d’être purgés.'
                      : 'Glissez-déposez des fichiers ici ou utilisez le bouton Importer pour enrichir votre médiathèque.'}
                  </p>
                  {scope !== 'TRASH' && (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition-colors shadow-sm"
                      >
                        <UploadCloud className="h-4 w-4" />
                        <span>Importer un fichier</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsGenerateAiOpen(true)}
                        className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100 transition-colors"
                      >
                        <Sparkles className="h-4 w-4 text-teal-600" />
                        <span>Créer avec l&apos;IA</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : viewMode === 'grid' ? (
                /* Grid View */
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                  {assets.map((asset) => {
                    const isSelected = selectedAssetIds.includes(asset.id);
                    return (
                      <div
                        key={asset.id}
                        className={`group relative flex flex-col rounded-2xl border bg-white overflow-hidden transition-all ${
                          isSelected
                            ? 'border-teal-600 ring-2 ring-teal-600/30 shadow-md'
                            : 'border-slate-200 hover:border-slate-300 hover:shadow-md'
                        }`}
                      >
                        {/* Checkbox */}
                        <div className="absolute top-2.5 left-2.5 z-10">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedAssetIds([...selectedAssetIds, asset.id]);
                              } else {
                                setSelectedAssetIds(
                                  selectedAssetIds.filter((id) => id !== asset.id),
                                );
                              }
                            }}
                            className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600 cursor-pointer shadow-sm"
                          />
                        </div>

                        {/* Menu ⋮ */}
                        <div className="absolute top-2.5 right-2.5 z-10">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveAssetMenuId(
                                activeAssetMenuId === asset.id ? null : asset.id,
                              );
                            }}
                            className="rounded-lg bg-black/40 p-1 text-white hover:bg-black/70 backdrop-blur-xs transition-colors"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </button>

                          {activeAssetMenuId === asset.id && (
                            <div
                              onMouseLeave={() => setActiveAssetMenuId(null)}
                              className="absolute right-0 mt-1 w-44 rounded-xl border border-slate-200 bg-white py-1 shadow-xl z-20 text-xs animate-in fade-in zoom-in-95"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveAssetMenuId(null);
                                  setInspectingAsset(asset);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50"
                              >
                                <Eye className="h-3.5 w-3.5 text-teal-600" /> Détails & Aperçu
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveAssetMenuId(null);
                                  copyAssetUrl(asset.id, asset.url);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50"
                              >
                                <Copy className="h-3.5 w-3.5 text-teal-600" /> Copier l&apos;URL
                              </button>
                              <a
                                href={asset.url}
                                download={asset.originalName}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50"
                              >
                                <Download className="h-3.5 w-3.5 text-slate-500" /> Télécharger
                              </a>
                              {scope !== 'TRASH' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveAssetMenuId(null);
                                      setMovingItems({ assetIds: [asset.id] });
                                    }}
                                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50"
                                  >
                                    <FolderInput className="h-3.5 w-3.5 text-slate-500" /> Déplacer
                                  </button>
                                  <div className="my-1 border-t border-slate-100" />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveAssetMenuId(null);
                                      void handleDeleteAsset(asset.id, false);
                                    }}
                                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" /> Corbeille
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveAssetMenuId(null);
                                      void handleRestoreAsset(asset.id);
                                    }}
                                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-teal-700 hover:bg-teal-50"
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" /> Restaurer
                                  </button>
                                  <div className="my-1 border-t border-slate-100" />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveAssetMenuId(null);
                                      void handleDeleteAsset(asset.id, true);
                                    }}
                                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" /> Supprimer définitivement
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Thumbnail View */}
                        <div
                          onClick={() => setInspectingAsset(asset)}
                          className="aspect-square w-full bg-slate-100 relative flex items-center justify-center overflow-hidden cursor-pointer"
                        >
                          {asset.kind === 'IMAGE' ? (
                            <img
                              src={asset.url}
                              alt={asset.altText || asset.name}
                              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : asset.kind === 'VIDEO' ? (
                            <div className="flex flex-col items-center gap-1 text-teal-700">
                              <VideoIcon className="h-10 w-10" />
                              <span className="text-[10px] font-bold">VIDÉO</span>
                            </div>
                          ) : asset.kind === 'AUDIO' ? (
                            <div className="flex flex-col items-center gap-1 text-emerald-700">
                              <Music className="h-10 w-10" />
                              <span className="text-[10px] font-bold">AUDIO</span>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-1 text-slate-600">
                              <FileText className="h-10 w-10 text-teal-600" />
                              <span className="text-[10px] font-bold">DOC</span>
                            </div>
                          )}

                          {/* Source badge */}
                          {asset.source === 'AI_GENERATED' && (
                            <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-teal-800/80 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur-xs">
                              <Sparkles className="h-2.5 w-2.5" /> IA
                            </div>
                          )}
                        </div>

                        {/* Info Bar */}
                        <div className="p-3 flex flex-col justify-between flex-1 gap-2">
                          <p
                            onClick={() => setInspectingAsset(asset)}
                            className="text-xs font-semibold text-slate-900 truncate hover:text-teal-700 cursor-pointer"
                            title={asset.name}
                          >
                            {asset.name}
                          </p>
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>{formatBytes(asset.sizeBytes)}</span>
                            <button
                              type="button"
                              onClick={() => copyAssetUrl(asset.id, asset.url)}
                              className="text-teal-600 hover:text-teal-800 font-medium"
                              title="Copier le lien"
                            >
                              {copiedId === asset.id ? 'Copié' : 'Copier'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* List View Table */
                <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                      <tr>
                        <th className="py-3 px-4 w-10">
                          <input
                            type="checkbox"
                            checked={selectedAssetIds.length === assets.length && assets.length > 0}
                            onChange={(e) => {
                              if (e.target.checked) setSelectedAssetIds(assets.map((a) => a.id));
                              else setSelectedAssetIds([]);
                            }}
                            className="rounded border-slate-300 text-teal-600"
                          />
                        </th>
                        <th className="py-3 px-4">Nom du fichier</th>
                        <th className="py-3 px-4">Type</th>
                        <th className="py-3 px-4">Taille</th>
                        <th className="py-3 px-4">Date d&apos;ajout</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {assets.map((asset) => (
                        <tr key={asset.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4">
                            <input
                              type="checkbox"
                              checked={selectedAssetIds.includes(asset.id)}
                              onChange={(e) => {
                                if (e.target.checked)
                                  setSelectedAssetIds([...selectedAssetIds, asset.id]);
                                else
                                  setSelectedAssetIds(
                                    selectedAssetIds.filter((id) => id !== asset.id),
                                  );
                              }}
                              className="rounded border-slate-300 text-teal-600"
                            />
                          </td>
                          <td
                            className="py-3 px-4 font-semibold text-slate-800 flex items-center gap-3 cursor-pointer"
                            onClick={() => setInspectingAsset(asset)}
                          >
                            <div className="h-8 w-8 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center shrink-0">
                              {asset.kind === 'IMAGE' ? (
                                <img
                                  src={asset.url}
                                  alt=""
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <FileText className="h-4 w-4 text-teal-600" />
                              )}
                            </div>
                            <span className="truncate max-w-xs">{asset.name}</span>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                            {asset.kind}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {formatBytes(asset.sizeBytes)}
                          </td>
                          <td className="py-3 px-4 text-slate-500">
                            {new Date(asset.createdAt).toLocaleDateString('fr-FR')}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => copyAssetUrl(asset.id, asset.url)}
                                className="rounded p-1 text-slate-400 hover:text-teal-700 hover:bg-teal-50"
                                title="Copier le lien"
                              >
                                <Copy className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setInspectingAsset(asset)}
                                className="rounded p-1 text-slate-400 hover:text-teal-700 hover:bg-teal-50"
                                title="Aperçu"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteAsset(asset.id, scope === 'TRASH')}
                                className="rounded p-1 text-slate-400 hover:text-red-600 hover:bg-red-50"
                                title="Supprimer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ─────────────────────────────────────────────────────────────
          5. GESTIONNAIRE D'UPLOAD FLOTTANT & MODALES
         ───────────────────────────────────────────────────────────── */}
      <MediaUploadManager
        items={uploadItems}
        onDismiss={() => setUploadItems([])}
        onRemoveItem={(id) => setUploadItems((prev) => prev.filter((it) => it.id !== id))}
      />

      <CreateFolderModal
        isOpen={isCreateFolderOpen}
        onClose={() => setIsCreateFolderOpen(false)}
        onSubmit={handleCreateFolder}
        parentFolderName={breadcrumbs[breadcrumbs.length - 1]?.name}
      />

      <ImportFromUrlModal
        isOpen={isImportUrlOpen}
        onClose={() => setIsImportUrlOpen(false)}
        onSubmit={handleImportFromUrl}
        targetFolderName={breadcrumbs[breadcrumbs.length - 1]?.name}
      />

      <GenerateAiModal
        isOpen={isGenerateAiOpen}
        onClose={() => setIsGenerateAiOpen(false)}
        onSubmit={handleGenerateAi}
        targetFolderName={breadcrumbs[breadcrumbs.length - 1]?.name}
      />

      {connectProvider && (
        <ConnectProviderModal
          isOpen={Boolean(connectProvider)}
          onClose={() => setConnectProvider(null)}
          provider={connectProvider}
          currentStatus={
            connectProvider === 'CANVA' ? connections.canva.status : connections.googleDrive.status
          }
          currentEmail={
            connectProvider === 'CANVA'
              ? connections.canva.accountEmail
              : connections.googleDrive.accountEmail
          }
          onConnect={handleConnectProvider}
          onDisconnect={handleDisconnectProvider}
        />
      )}

      {inspectingAsset && (
        <AssetDetailsModal
          isOpen={Boolean(inspectingAsset)}
          onClose={() => setInspectingAsset(null)}
          asset={inspectingAsset}
          onUpdate={handleUpdateAsset}
          onDelete={async (id) => {
            await handleDeleteAsset(id, scope === 'TRASH');
            setInspectingAsset(null);
          }}
          onMoveRequest={(a) => {
            setInspectingAsset(null);
            setMovingItems({ assetIds: [a.id] });
          }}
        />
      )}

      {movingItems && (
        <MoveItemsModal
          isOpen={Boolean(movingItems)}
          onClose={() => setMovingItems(null)}
          availableFolders={folders}
          currentFolderId={currentFolderId}
          itemsCount={movingItems.assetIds.length}
          onConfirmMove={async (targetFolderId) => {
            await handleBulkAction('MOVE', targetFolderId);
            setMovingItems(null);
          }}
        />
      )}
    </div>
  );
}
