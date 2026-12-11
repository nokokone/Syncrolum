'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  X,
  FileText,
  Image as ImageIcon,
  Video as VideoIcon,
  Music,
  Loader2,
} from 'lucide-react';

export interface UploadProgressItem {
  id: string;
  filename: string;
  sizeBytes: number;
  progress: number; // 0 to 100
  status: 'pending' | 'uploading' | 'completed' | 'error';
  url?: string;
  errorMessage?: string;
}

interface MediaUploadManagerProps {
  items: UploadProgressItem[];
  onDismiss: () => void;
  onRemoveItem: (id: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Ko';
  const k = 1024;
  const sizes = ['Octets', 'Ko', 'Mo', 'Go'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i] || 'Mo'}`;
}

function getFileIcon(filename: string) {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'avif'].includes(ext)) {
    return <ImageIcon className="h-4 w-4 text-teal-600" />;
  }
  if (['mp4', 'webm', 'mov', 'avi', 'mkv'].includes(ext)) {
    return <VideoIcon className="h-4 w-4 text-teal-700" />;
  }
  if (['mp3', 'wav', 'ogg', 'aac', 'm4a'].includes(ext)) {
    return <Music className="h-4 w-4 text-emerald-600" />;
  }
  return <FileText className="h-4 w-4 text-slate-600" />;
}

export function MediaUploadManager({ items, onDismiss, onRemoveItem }: MediaUploadManagerProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (items.length === 0) return null;

  const completedCount = items.filter((i) => i.status === 'completed').length;
  const isAllDone = completedCount === items.length;
  const totalCount = items.length;

  const copyUrl = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <aside
      role="region"
      aria-label="Gestionnaire d'importation"
      className="fixed bottom-4 right-4 z-50 w-96 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white shadow-2xl transition-all duration-300"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3 rounded-t-xl">
        <div className="flex items-center gap-2">
          {isAllDone ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
          )}
          <span className="text-sm font-semibold text-slate-900">
            {isAllDone
              ? `Importation terminée (${completedCount}/${totalCount})`
              : `Importation ${completedCount}/${totalCount} éléments`}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={
              collapsed
                ? "Agrandir le gestionnaire d'importation"
                : "Réduire le gestionnaire d'importation"
            }
            className="rounded p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
          >
            {collapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Fermer le gestionnaire d'importation"
            className="rounded p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Body */}
      {!collapsed && (
        <div className="max-h-64 overflow-y-auto p-3 space-y-2.5">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/40 p-2 text-xs"
            >
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50">
                  {getFileIcon(item.filename)}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-800" title={item.filename}>
                    {item.filename}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {formatBytes(item.sizeBytes)} •{' '}
                    {item.status === 'uploading' && `${item.progress}%`}
                    {item.status === 'completed' && 'Prêt'}
                    {item.status === 'error' && (item.errorMessage || 'Erreur')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {item.status === 'uploading' && (
                  <div className="h-1.5 w-12 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-teal-600 transition-all duration-300"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                )}

                {item.status === 'completed' && item.url && (
                  <>
                    <button
                      type="button"
                      onClick={() => copyUrl(item.id, item.url!)}
                      className="inline-flex items-center gap-1 rounded bg-teal-50 px-2 py-1 text-[11px] font-medium text-teal-700 hover:bg-teal-100 transition-colors"
                      title="Copier le lien direct du média"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          <span className="text-emerald-700">Copié</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copier</span>
                        </>
                      )}
                    </button>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  </>
                )}

                {item.status === 'error' && (
                  <span title={item.errorMessage || 'Erreur lors de l’importation'}>
                    <AlertCircle className="h-4 w-4 text-red-600" />
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => onRemoveItem(item.id)}
                  aria-label="Retirer l'élément de la liste"
                  className="rounded p-0.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
