'use client';

import { useState, useEffect } from 'react';
import {
  History,
  RotateCcw,
  CheckCircle2,
  Calendar,
  Layers,
  FileCode,
  Loader2,
  X,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';

export type ProjectVersion = {
  id: string;
  versionNumber: number;
  name: string | null;
  label?: string | null;
  commitMessage?: string | null;
  changelog?: string | null;
  createdAt: string;
  createdBy?: string | null;
};

export function AIStudioVersionsModal({
  open,
  onClose,
  projectId,
  versions: initialVersions = [],
  currentVersionNumber,
  onRollbackComplete,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  versions?: ProjectVersion[];
  currentVersionNumber?: number;
  onRollbackComplete: (restoredProject: any) => void;
}) {
  const { toast } = useToast();
  const [versions, setVersions] = useState<ProjectVersion[]>(initialVersions);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open) {
      loadVersions();
    }
  }, [open, projectId]);

  async function loadVersions() {
    setIsLoading(true);
    try {
      const res = await api<{ versions: ProjectVersion[] }>(
        `/api/syncrolum/ai-studio/projects/${projectId}/versions`,
      );
      if (res?.versions && Array.isArray(res.versions)) {
        setVersions(res.versions);
      }
    } catch {
      // Fallback sur initialVersions
      setVersions(initialVersions);
    } finally {
      setIsLoading(false);
    }
  }

  if (!open) return null;

  async function handleRollback(version: ProjectVersion) {
    setRestoringId(version.id);
    try {
      const res = await api<{ success: boolean; message: string; project: any }>(
        `/api/syncrolum/ai-studio/projects/${projectId}/versions/${version.id}/restore`,
        {
          method: 'POST',
        },
      );

      toast(res?.message || `Version v${version.versionNumber} restaurée avec succès !`, 'success');
      if (res?.project) {
        onRollbackComplete(res.project);
      }
      onClose();
    } catch {
      // Fallback route de compatibilité
      try {
        const fallbackRes = await api<{ success: boolean; message: string; project: any }>(
          `/api/syncrolum/ai-studio/projects/${projectId}/rollback`,
          {
            method: 'POST',
            body: { versionId: version.id },
          },
        );
        toast(fallbackRes?.message || 'Version restaurée avec succès !', 'success');
        if (fallbackRes?.project) {
          onRollbackComplete(fallbackRes.project);
        }
        onClose();
      } catch {
        toast('Erreur lors de la restauration de la version.', 'error');
      }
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
              <h3 className="text-sm font-bold text-slate-900">
                Historique des Versions & Rollback
              </h3>
              <p className="text-xs text-slate-500">
                Restaurez votre projet à un état antérieur en 1 clic
              </p>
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
          {isLoading ? (
            <div className="flex items-center justify-center py-10 gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
              Chargement des versions...
            </div>
          ) : versions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Aucune version antérieure enregistrée pour le moment.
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
                        {v.name || `Version ${v.versionNumber}`}
                      </h4>
                      {isCurrent && (
                        <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[9px] font-bold">
                          Actuelle
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">
                      {v.commitMessage || v.changelog || 'Génération automatique Syncrolum'}
                    </p>
                    <div className="flex items-center gap-3 pt-1 text-[10px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(v.createdAt).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      {v.createdBy && <span>• {v.createdBy}</span>}
                    </div>
                  </div>

                  <div className="ml-4 shrink-0">
                    {isCurrent ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
                        <CheckCircle2 className="h-4 w-4" />
                        Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRollback(v)}
                        disabled={isRestoring || restoringId !== null}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-teal-50 hover:border-teal-300 hover:text-teal-700 transition disabled:opacity-50"
                      >
                        {isRestoring ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" />
                        ) : (
                          <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                        )}
                        Restaurer
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-3.5 flex items-center justify-between">
          <p className="text-[11px] text-slate-500">
            Chaque restauration crée un nouveau snapshot traçable sans écraser votre historique.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-200 px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-300 transition"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
