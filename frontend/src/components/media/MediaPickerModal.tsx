/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  X,
  Search,
  UploadCloud,
  Folder,
  Image as ImageIcon,
  Video as VideoIcon,
  Music,
  FileText,
  Loader2,
  ChevronRight,
  Home,
  Check,
  Sparkles,
} from 'lucide-react';

export interface SelectedMediaItem {
  id: string;
  url: string;
  name: string;
  mimeType: string;
  kind?: string;
  sizeBytes?: number;
}

interface MediaPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (item: SelectedMediaItem) => void;
  filterKind?: 'ALL' | 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT';
  title?: string;
}

export function MediaPickerModal({
  isOpen,
  onClose,
  onSelect,
  filterKind = 'IMAGE',
  title = 'Sélectionner un média',
}: MediaPickerModalProps) {
  const [tab, setTab] = useState<'my_media' | 'stock'>('my_media');
  const [folderId, setFolderId] = useState<string | null>(null);
  const [folders, setFolders] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<Array<{ id: string; name: string }>>([]);
  const [stockItems, setStockItems] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (folderId) params.set('folderId', folderId);
      if (filterKind !== 'ALL') params.set('kind', filterKind);
      if (searchQuery) params.set('q', searchQuery);

      const res = await fetch(`/api/syncrolum/media?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setFolders(data.folders || []);
        setAssets(data.assets || []);
        setBreadcrumbs(data.breadcrumbs || []);
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, [folderId, filterKind, searchQuery]);

  const loadStock = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set('q', searchQuery);
      const res = await fetch(`/api/syncrolum/media/stock?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setStockItems(data.items || []);
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, [searchQuery]);

  useEffect(() => {
    if (!isOpen) return;
    if (tab === 'my_media') {
      void loadMedia();
    } else {
      void loadStock();
    }
  }, [isOpen, tab, loadMedia, loadStock]);

  if (!isOpen) return null;

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      if (folderId) form.append('folderId', folderId);

      const res = await fetch('/api/syncrolum/media/upload', {
        method: 'POST',
        body: form,
      });
      if (res.ok) {
        const data = await res.json();
        const newAsset = data.assets?.[0];
        if (newAsset) {
          onSelect({
            id: newAsset.id,
            url: newAsset.url,
            name: newAsset.name,
            mimeType: newAsset.mimeType,
            kind: newAsset.kind,
            sizeBytes: newAsset.sizeBytes,
          });
          onClose();
        }
      }
    } catch {
      /* ignore */
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleImportStock(item: any) {
    setLoading(true);
    try {
      const res = await fetch('/api/syncrolum/media/stock/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: item.url,
          title: item.title,
          folderId,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        onSelect({
          id: data.asset.id,
          url: data.asset.url,
          name: data.asset.name,
          mimeType: data.asset.mimeType,
          kind: data.asset.kind,
          sizeBytes: data.asset.sizeBytes,
        });
        onClose();
      }
    } finally {
      setLoading(false);
    }
  }

  const selectedAsset = assets.find((a) => a.id === selectedAssetId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="flex flex-col w-full max-w-4xl h-[85vh] rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-bold text-slate-900">{title}</h2>
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setTab('my_media')}
                className={`rounded-md px-3 py-1 transition-colors ${
                  tab === 'my_media' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                Mes médias
              </button>
              <button
                type="button"
                onClick={() => setTab('stock')}
                className={`rounded-md px-3 py-1 transition-colors ${
                  tab === 'stock' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                Banque d&apos;images
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input ref={fileInputRef} type="file" onChange={handleFileUpload} className="hidden" />
            {tab === 'my_media' && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors disabled:opacity-50"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UploadCloud className="h-3.5 w-3.5" />
                )}
                <span>Téléverser</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-6 py-2.5 text-xs">
          {tab === 'my_media' ? (
            <div className="flex items-center gap-1.5 text-slate-600 overflow-x-auto">
              <button
                type="button"
                onClick={() => setFolderId(null)}
                className={`inline-flex items-center gap-1 hover:text-teal-700 ${
                  folderId === null ? 'font-semibold text-teal-800' : ''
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
                    onClick={() => setFolderId(b.id)}
                    className="hover:text-teal-700 font-medium truncate max-w-[120px]"
                  >
                    {b.name}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <span className="text-slate-500 font-medium">
              Photos libres de droits haute résolution
            </span>
          )}

          <div className="relative w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-teal-600"
            />
          </div>
        </div>

        {/* Content Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
            </div>
          ) : tab === 'my_media' ? (
            <div className="space-y-6">
              {/* Folders */}
              {folders.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                    Dossiers
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {folders.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFolderId(f.id)}
                        className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-teal-600 hover:bg-teal-50/30 transition-colors group"
                      >
                        <Folder className="h-5 w-5 text-teal-600 shrink-0 group-hover:scale-105 transition-transform" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-800 truncate">{f.name}</p>
                          <p className="text-[10px] text-slate-400">{f.itemCount} éléments</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Assets */}
              <div>
                {folders.length > 0 && assets.length > 0 && (
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                    Fichiers
                  </h3>
                )}
                {assets.length === 0 && folders.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-48 text-center text-slate-500">
                    <ImageIcon className="h-10 w-10 text-slate-300 mb-2" />
                    <p className="text-sm font-medium">Aucun média trouvé</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Téléversez un fichier ou explorez la banque d&apos;images.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3.5">
                    {assets.map((asset) => {
                      const isSelected = selectedAssetId === asset.id;
                      return (
                        <div
                          key={asset.id}
                          onClick={() => setSelectedAssetId(asset.id)}
                          onDoubleClick={() => {
                            onSelect({
                              id: asset.id,
                              url: asset.url,
                              name: asset.name,
                              mimeType: asset.mimeType,
                              kind: asset.kind,
                              sizeBytes: asset.sizeBytes,
                            });
                            onClose();
                          }}
                          className={`group relative flex flex-col rounded-xl border overflow-hidden cursor-pointer transition-all ${
                            isSelected
                              ? 'border-teal-600 ring-2 ring-teal-600/30 bg-teal-50/20'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                          }`}
                        >
                          <div className="aspect-square w-full bg-slate-100 relative flex items-center justify-center overflow-hidden">
                            {asset.kind === 'IMAGE' ? (
                              <img
                                src={asset.url}
                                alt={asset.altText || asset.name}
                                className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : asset.kind === 'VIDEO' ? (
                              <VideoIcon className="h-8 w-8 text-teal-600" />
                            ) : asset.kind === 'AUDIO' ? (
                              <Music className="h-8 w-8 text-emerald-600" />
                            ) : (
                              <FileText className="h-8 w-8 text-slate-600" />
                            )}
                            {isSelected && (
                              <div className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full bg-teal-600 text-white flex items-center justify-center shadow">
                                <Check className="h-3 w-3 stroke-[3]" />
                              </div>
                            )}
                          </div>
                          <div className="p-2">
                            <p
                              className="text-[11px] font-medium text-slate-800 truncate"
                              title={asset.name}
                            >
                              {asset.name}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Stock Tab */
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
              {stockItems.map((item) => (
                <div
                  key={item.id}
                  className="group relative flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden hover:border-teal-600 hover:shadow-md transition-all"
                >
                  <div className="aspect-video w-full bg-slate-100 overflow-hidden relative">
                    <img
                      src={item.thumbUrl}
                      alt={item.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-2.5 flex items-center justify-between gap-2">
                    <p
                      className="text-xs font-medium text-slate-800 truncate flex-1"
                      title={item.title}
                    >
                      {item.title}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleImportStock(item)}
                      className="shrink-0 rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 hover:bg-teal-600 hover:text-white transition-colors"
                    >
                      Choisir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-6 py-3">
          <div className="text-xs text-slate-500">
            {selectedAsset ? (
              <span className="font-medium text-slate-900 truncate max-w-xs block">
                Sélectionné : {selectedAsset.name}
              </span>
            ) : (
              <span>Double-cliquez sur un élément pour l&apos;insérer immédiatement.</span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-white transition-colors"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={!selectedAsset}
              onClick={() => {
                if (selectedAsset) {
                  onSelect({
                    id: selectedAsset.id,
                    url: selectedAsset.url,
                    name: selectedAsset.name,
                    mimeType: selectedAsset.mimeType,
                    kind: selectedAsset.kind,
                    sizeBytes: selectedAsset.sizeBytes,
                  });
                  onClose();
                }
              }}
              className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-teal-700 transition-colors disabled:opacity-50"
            >
              Insérer ce média
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
