'use client';

import { useState, useEffect } from 'react';
import {
  Rocket,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  ExternalLink,
  Loader2,
  X,
  Sparkles,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import type { PreflightCheckResult, DeploymentDTO } from '@/lib/ai-studio/deployment-engine/types';

interface AIStudioPublishModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  projectSlug: string;
  projectName: string;
  currentPublishedUrl?: string | null | undefined;
  onPublished?: ((deployment: DeploymentDTO) => void) | undefined;
}

export function AIStudioPublishModal({
  open,
  onClose,
  projectId,
  projectSlug,
  projectName,
  currentPublishedUrl,
  onPublished,
}: AIStudioPublishModalProps) {
  const { toast } = useToast();

  const [preflight, setPreflight] = useState<PreflightCheckResult | null>(null);
  const [loadingPreflight, setLoadingPreflight] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publicSlug, setPublicSlug] = useState(projectSlug || '');
  const [copied, setCopied] = useState(false);
  const [deployedResult, setDeployedResult] = useState<DeploymentDTO | null>(null);

  useEffect(() => {
    if (open) {
      setPublicSlug(projectSlug || '');
      setDeployedResult(null);
      runPreflight();
    }
  }, [open, projectId, projectSlug]);

  async function runPreflight() {
    setLoadingPreflight(true);
    try {
      const res = await api<{ success: boolean; preflight: PreflightCheckResult }>(
        `/api/syncrolum/ai-studio/projects/${projectId}/deploy/preflight`,
        { method: 'POST' },
      );
      if (res?.preflight) {
        setPreflight(res.preflight);
      }
    } catch (err: any) {
      toast(err?.message || 'Erreur lors du contrôle pré-vol', 'error');
    } finally {
      setLoadingPreflight(false);
    }
  }

  async function handlePublish() {
    setPublishing(true);
    try {
      const res = await api<{
        success: boolean;
        deployment: DeploymentDTO;
        preflight: PreflightCheckResult;
      }>(`/api/syncrolum/ai-studio/projects/${projectId}/deploy`, {
        method: 'POST',
        body: JSON.stringify({
          publicSlug: publicSlug.trim(),
          force: false,
        }),
      });

      if (res?.deployment) {
        setDeployedResult(res.deployment);
        if (onPublished) {
          onPublished(res.deployment);
        }
        toast(`Votre site v${res.deployment.versionNumber} est maintenant en ligne !`, 'success');
      }
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la publication', 'error');
    } finally {
      setPublishing(false);
    }
  }

  function handleCopyUrl() {
    const fullUrl = `${window.location.origin}${deployedResult?.publicUrl || currentPublishedUrl}`;
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    toast('Lien copié dans le presse-papier !', 'info');
    setTimeout(() => setCopied(false), 2500);
  }

  if (!open) return null;

  const hasBlockers = preflight && preflight.blockers && preflight.blockers.length > 0;
  const isAlreadyPublished = Boolean(currentPublishedUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* En-tête */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
              <Rocket className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {deployedResult
                  ? 'Déploiement en ligne confirmé'
                  : isAlreadyPublished
                    ? 'Mettre à jour la version publiée'
                    : 'Publier votre création sur le Web'}
              </h3>
              <p className="text-xs text-slate-500">
                {projectName} • Hébergement haute performance Syncrolum Edge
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

        {/* Corps */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {deployedResult ? (
            /* ÉCRAN DE SUCCÈS APRÈS PUBLICATION */
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-emerald-950">
                    Votre site est officiellement en ligne !
                  </h4>
                  <p className="text-xs text-emerald-800 mt-1">
                    Version v{deployedResult.versionNumber} déployée avec succès sur le réseau
                    mondial CDN.
                  </p>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-white border border-emerald-200 px-3 py-2 text-xs">
                  <span className="font-mono text-slate-700 font-semibold truncate">
                    {typeof window !== 'undefined'
                      ? `${window.location.origin}${deployedResult.publicUrl}`
                      : deployedResult.publicUrl}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="p-1 rounded text-slate-500 hover:text-emerald-700 transition"
                    title="Copier le lien"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row gap-2">
                  <a
                    href={deployedResult.publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 py-2.5 px-4 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs"
                  >
                    <span>Ouvrir le site en ligne</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-white py-2.5 px-4 text-xs font-bold text-emerald-800 hover:bg-emerald-50 transition"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copier l&apos;URL</span>
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs text-slate-600">
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                  <span>Règle d&apos;immutabilité garantie</span>
                </div>
                <p>
                  Les futures modifications apportées dans votre espace de travail ne modifieront
                  pas ce site en ligne tant que vous ne cliquerez pas à nouveau sur
                  &quot;Publier&quot;.
                </p>
              </div>
            </div>
          ) : (
            /* CONFIGURATION & CHECKLIST PRÉ-PUBLICATION */
            <div className="space-y-5">
              {/* Configuration de l'URL */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Adresse URL publique personnalisée
                </label>
                <div className="flex items-center rounded-xl border border-slate-300 bg-white px-3 py-2 focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-100 transition">
                  <span className="font-mono text-xs text-slate-400 select-none mr-1">
                    {typeof window !== 'undefined'
                      ? `${window.location.host}/p/`
                      : 'https://.../p/'}
                  </span>
                  <input
                    type="text"
                    value={publicSlug}
                    onChange={(e) => setPublicSlug(e.target.value)}
                    placeholder="mon-projet"
                    className="flex-1 bg-transparent text-xs font-mono font-bold text-slate-800 outline-hidden"
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  Lettres minuscules, chiffres et tirets uniquement.
                </p>
              </div>

              {/* Checklist Pré-Publication */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                    <span>Contrôles de qualité pré-publication</span>
                  </span>
                  {preflight && (
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        preflight.score >= 80
                          ? 'bg-emerald-100 text-emerald-800'
                          : preflight.score >= 50
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      Score : {preflight.score}/100
                    </span>
                  )}
                </div>

                {loadingPreflight ? (
                  <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-6 text-xs text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                    <span>Analyse pré-vol du projet en cours...</span>
                  </div>
                ) : preflight ? (
                  <div className="space-y-2">
                    {/* Bloqueurs */}
                    {preflight.blockers.map((blocker) => (
                      <div
                        key={blocker.id}
                        className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 space-y-1 text-xs"
                      >
                        <div className="flex items-center gap-2 font-bold text-rose-800">
                          <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                          <span>{blocker.title}</span>
                        </div>
                        <p className="text-rose-700 pl-6">{blocker.message}</p>
                        {blocker.fixSuggestion && (
                          <p className="text-[11px] text-rose-600 font-medium pl-6 italic">
                            Solution : {blocker.fixSuggestion}
                          </p>
                        )}
                      </div>
                    ))}

                    {/* Avertissements */}
                    {preflight.warnings.map((warning) => (
                      <div
                        key={warning.id}
                        className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-1 text-xs"
                      >
                        <div className="flex items-center gap-2 font-bold text-amber-800">
                          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                          <span>{warning.title}</span>
                        </div>
                        <p className="text-amber-700 pl-6">{warning.message}</p>
                        {warning.fixSuggestion && (
                          <p className="text-[11px] text-amber-700/80 font-medium pl-6 italic">
                            Conseil : {warning.fixSuggestion}
                          </p>
                        )}
                      </div>
                    ))}

                    {/* Validés */}
                    {preflight.passed.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span className="font-semibold text-slate-800">{item.title}</span>
                        <span className="text-slate-500 truncate">— {item.message}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>

        {/* Pied de page */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            {deployedResult ? 'Fermer' : 'Annuler'}
          </button>

          {!deployedResult && (
            <button
              type="button"
              disabled={Boolean(publishing || loadingPreflight || hasBlockers)}
              onClick={handlePublish}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {publishing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Publication en cours...</span>
                </>
              ) : (
                <>
                  <Rocket className="h-3.5 w-3.5" />
                  <span>
                    {isAlreadyPublished ? 'Mettre à jour la version' : 'Publier maintenant'}
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
