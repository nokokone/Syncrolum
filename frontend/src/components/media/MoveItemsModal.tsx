'use client';

import { useState } from 'react';
import { FolderInput, Folder, Home, X, Loader2 } from 'lucide-react';

interface FolderChoice {
  id: string;
  name: string;
  parentId?: string | null;
}

interface MoveItemsModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableFolders: FolderChoice[];
  currentFolderId?: string | null;
  itemsCount: number;
  onConfirmMove: (targetFolderId: string | null) => Promise<void>;
}

export function MoveItemsModal({
  isOpen,
  onClose,
  availableFolders,
  currentFolderId,
  itemsCount,
  onConfirmMove,
}: MoveItemsModalProps) {
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleMove() {
    setMoving(true);
    setError(null);
    try {
      await onConfirmMove(selectedFolderId);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Erreur lors du déplacement');
    } finally {
      setMoving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <FolderInput className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Déplacer {itemsCount} élément(s)
              </h2>
              <p className="text-xs text-slate-500">Sélectionnez le dossier de destination</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 max-h-60 overflow-y-auto space-y-1 p-1">
          {/* Root option */}
          <button
            type="button"
            onClick={() => setSelectedFolderId(null)}
            className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium text-left transition-all ${
              selectedFolderId === null
                ? 'bg-teal-50 text-teal-900 border border-teal-200'
                : 'text-slate-700 hover:bg-slate-50 border border-transparent'
            }`}
          >
            <Home className="h-4 w-4 text-teal-600 shrink-0" />
            <div className="flex-1">
              <span>Racine des médias</span>
              {currentFolderId === null && (
                <span className="ml-2 text-[10px] text-slate-400">(Emplacement actuel)</span>
              )}
            </div>
          </button>

          {/* Folder list */}
          {availableFolders.map((f) => {
            const isCurrent = f.id === currentFolderId;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedFolderId(f.id)}
                disabled={isCurrent}
                className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium text-left transition-all ${
                  selectedFolderId === f.id
                    ? 'bg-teal-50 text-teal-900 border border-teal-200'
                    : isCurrent
                      ? 'opacity-40 cursor-not-allowed text-slate-400'
                      : 'text-slate-700 hover:bg-slate-50 border border-transparent'
                }`}
              >
                <Folder className="h-4 w-4 text-teal-600 shrink-0" />
                <div className="flex-1 truncate">
                  <span>{f.name}</span>
                  {isCurrent && (
                    <span className="ml-2 text-[10px] text-slate-400">(Emplacement actuel)</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {error && <p className="mt-2 text-xs text-red-600 font-medium">{error}</p>}

        <div className="flex items-center justify-end gap-2.5 pt-4 mt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={moving}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleMove}
            disabled={moving || selectedFolderId === currentFolderId}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-teal-700 transition-colors disabled:opacity-50"
          >
            {moving && <Loader2 className="h-4 w-4 animate-spin" />}
            Déplacer ici
          </button>
        </div>
      </div>
    </div>
  );
}
