'use client';

import { useState } from 'react';
import {
  History,
  RotateCcw,
  CheckCircle2,
  Calendar,
  Layers,
  FileCode,
  Loader2,
  X,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';

type ProjectVersion = {
  id: string;
  versionNumber: number;
  name: string | null;
  changelog: string | null;
  createdAt: string;
};

export function AIStudioVersionsModal({
  open,
  onClose,
  projectId,
  versions,
  currentVersionNumber,
  onRollbackComplete,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  versions: ProjectVersion[];
  currentVersionNumber: number;
  onRollbackComplete: (restoredProject: any) => void;
}) {
  const { toast } = useToast();
  const [restoringId, setRestoringId] = useState<string | null>(null);

  if (!open) return null;

  async function handleRollback(version: ProjectVersion) {
    setRestoringId(version.id);
    try {
      const res = await api<{ success: boolean; message: string; project: any }>(
        `/api/syncrolum/ai-studio/projects/${projectId}/rollback`,
        {
          method: 'POST',
          body: { versionId: version.id },
        }
      );

      toast(res?.message || 'Version restaurée avec succès !', 'success');
      onRollbackComplete(res.project);
      onClose();
    } catch {
      toast('Erreur lors de la restauration de la version.', 'error');
    } finally {
      setRestoringId(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Historique des Versions & Rollback</h3>
              <p className="text-xs text-slate-500">Restaurez votre projet à un état antérieur en 1 clic</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Versions List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3.5 scrollbar-thin">
          {versions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Aucune version antérieure enregistrée.
            </div>
          ) : (
            versions.map((v) => {
              const isCurrent = v.versionNumber === currentVersionNumber;
              const isRestoring = restoringId === v.id;

              return (
                <div
                  key={v.id}
                  className={`flex items-center justify-between rounded-xl border p-4 transition-all ${
                    isCurrent
                      ? 'border-teal-400 bg-teal-50/50 ring-1 ring-teal-200'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-teal-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        v{v.versionNumber}
                      </span>
                      <h4 className="text-xs font-bold text-slate-900">
                        {v.name || `Snapshot Version ${v.versionNumber}`}
                      </h4>
                      {isCurrent && (
                        <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[9px] font-bold">
                          Actuelle
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {v.changelog || 'Sauvegarde automatique lors de la génération ou publication.'}
                    </p>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400 pt-0.5">
                      <Calendar className="h-3 w-3" />
                      <span>{new Date(v.createdAt).toLocaleString('fr-FR')}</span>
                    </div>
                  </div>

                  {!isCurrent && (
                    <button
                      type="button"
                      disabled={isRestoring}
                      onClick={() => handleRollback(v)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-white px-3 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-50 hover:border-teal-300 transition shadow-2xs disabled:opacity-50"
                    >
                      {isRestoring ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Restauration...</span>
                        </>
                      ) : (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Restaurer</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
