/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Download,
  Trash2,
  FolderInput,
  FileText,
  Image as ImageIcon,
  Video as VideoIcon,
  Music,
  Calendar,
  HardDrive,
  Tag,
  ExternalLink,
  Loader2,
} from 'lucide-react';

export interface MediaAssetItem {
  id: string;
  name: string;
  originalName: string;
  url: string;
  mimeType: string;
  kind: 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT' | 'OTHER';
  sizeBytes: number;
  width?: number | null;
  height?: number | null;
  source: string;
  altText?: string | null;
  tags?: string[];
  folderId?: string | null;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AssetDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  asset: MediaAssetItem | null;
  onUpdate: (id: string, data: { name?: string; altText?: string }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onMoveRequest?: (asset: MediaAssetItem) => void;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Ko';
  const k = 1024;
  const sizes = ['Octets', 'Ko', 'Mo', 'Go'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i] || 'Mo'}`;
}

export function AssetDetailsModal({
  isOpen,
  onClose,
  asset,
  onUpdate,
  onDelete,
  onMoveRequest,
}: AssetDetailsModalProps) {
  const [name, setName] = useState(asset?.name || '');
  const [altText, setAltText] = useState(asset?.altText || '');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen || !asset) return null;

  const copyUrl = () => {
    navigator.clipboard.writeText(asset.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);
    try {
      await onUpdate(asset.id, { name: name.trim(), altText: altText.trim() });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Confirmez-vous la mise à la corbeille de ce média ?')) return;
    setDeleting(true);
    try {
      await onDelete(asset.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="flex flex-col md:flex-row w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        {/* Preview Left / Top */}
        <div className="flex-1 bg-slate-900/95 flex flex-col items-center justify-center p-6 relative min-h-[280px]">
          <button
            type="button"
            onClick={onClose}
            className="md:hidden absolute top-4 right-4 rounded-lg bg-black/40 p-2 text-white hover:bg-black/60"
          >
            <X className="h-5 w-5" />
          </button>

          {asset.kind === 'IMAGE' && (
            <img
              src={asset.url}
              alt={asset.altText || asset.name}
              className="max-h-[70vh] max-w-full rounded-lg object-contain shadow-md"
            />
          )}

          {asset.kind === 'VIDEO' && (
            <video
              src={asset.url}
              controls
              className="max-h-[70vh] max-w-full rounded-lg shadow-md"
            />
          )}

          {asset.kind === 'AUDIO' && (
            <div className="flex flex-col items-center gap-4 w-full max-w-md p-6 bg-slate-800/80 rounded-2xl">
              <div className="h-16 w-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <Music className="h-8 w-8" />
              </div>
              <p className="text-white font-medium text-center">{asset.name}</p>
              <audio src={asset.url} controls className="w-full" />
            </div>
          )}

          {asset.kind === 'DOCUMENT' && (
            <div className="flex flex-col items-center gap-3 p-8 text-center text-slate-300">
              <FileText className="h-20 w-20 text-teal-400" />
              <p className="font-semibold text-white">{asset.originalName}</p>
              <a
                href={asset.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-medium text-white hover:bg-teal-700"
              >
                <ExternalLink className="h-4 w-4" /> Ouvrir le document
              </a>
            </div>
          )}
        </div>

        {/* Details & Actions Right */}
        <div className="w-full md:w-96 flex flex-col justify-between border-t md:border-t-0 md:border-l border-slate-200 bg-white p-6 overflow-y-auto">
          <div>
            <div className="hidden md:flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Détails du média
              </span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Nom du fichier
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20"
                />
              </div>

              {asset.kind === 'IMAGE' && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Texte alternatif (SEO / A11y)
                  </label>
                  <input
                    type="text"
                    value={altText}
                    onChange={(e) => setAltText(e.target.value)}
                    placeholder="Description de l'image..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Enregistrement...' : 'Sauvegarder'}
                </button>
                {savedSuccess && (
                  <span className="text-xs text-emerald-600 font-medium">
                    Modifications enregistrées !
                  </span>
                )}
              </div>
            </form>

            <div className="mt-5 space-y-2.5 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span className="text-slate-400">Poids :</span>
                <span className="font-medium text-slate-800">{formatBytes(asset.sizeBytes)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Format MIME :</span>
                <span className="font-mono text-slate-800">{asset.mimeType}</span>
              </div>
              {asset.width && asset.height && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Dimensions :</span>
                  <span className="font-medium text-slate-800">
                    {asset.width} × {asset.height} px
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-400">Source :</span>
                <span className="inline-flex items-center rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700">
                  {asset.source}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Date d&apos;ajout :</span>
                <span className="text-slate-800">
                  {new Date(asset.createdAt).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 space-y-2">
            <button
              type="button"
              onClick={copyUrl}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  <span>URL copiée dans le presse-papier !</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copier le lien public direct</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-2">
              <a
                href={asset.url}
                download={asset.originalName}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Download className="h-3.5 w-3.5" /> Télécharger
              </a>

              {onMoveRequest && (
                <button
                  type="button"
                  onClick={() => onMoveRequest(asset)}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  title="Déplacer vers un autre dossier"
                >
                  <FolderInput className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-red-50/50 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50"
                title="Mettre à la corbeille"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
