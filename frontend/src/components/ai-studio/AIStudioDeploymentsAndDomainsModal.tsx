'use client';

import { useState, useEffect } from 'react';
import {
  Globe,
  History,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ExternalLink,
  Plus,
  Trash2,
  RefreshCw,
  Copy,
  Check,
  ShieldCheck,
  Eye,
  PowerOff,
  Loader2,
  X,
  Radio,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import type {
  DeploymentDTO,
  DomainDTO,
  DomainVerificationResult,
} from '@/lib/ai-studio/deployment-engine/types';

interface AIStudioDeploymentsAndDomainsModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  projectName: string;
  onProjectUpdated?: ((updatedProject?: any) => void) | undefined;
}

export function AIStudioDeploymentsAndDomainsModal({
  open,
  onClose,
  projectId,
  projectName,
  onProjectUpdated,
}: AIStudioDeploymentsAndDomainsModalProps) {
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'DEPLOYMENTS' | 'DOMAINS'>('DEPLOYMENTS');

  // État Déploiements
  const [deployments, setDeployments] = useState<DeploymentDTO[]>([]);
  const [liveDeployment, setLiveDeployment] = useState<DeploymentDTO | null>(null);
  const [loadingDeployments, setLoadingDeployments] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [unpublishing, setUnpublishing] = useState(false);

  // État Domaines
  const [domains, setDomains] = useState<DomainDTO[]>([]);
  const [loadingDomains, setLoadingDomains] = useState(false);
  const [newHostname, setNewHostname] = useState('');
  const [addingDomain, setAddingDomain] = useState(false);
  const [verifyingDomainId, setVerifyingDomainId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      loadDeployments();
      loadDomains();
    }
  }, [open, projectId]);

  async function loadDeployments() {
    setLoadingDeployments(true);
    try {
      const res = await api<{
        success: boolean;
        deployments: DeploymentDTO[];
        liveDeployment: DeploymentDTO | null;
      }>(`/api/syncrolum/ai-studio/projects/${projectId}/deploy`);

      if (res?.deployments) {
        setDeployments(res.deployments);
        setLiveDeployment(res.liveDeployment || null);
      }
    } catch {
      // ignore
    } finally {
      setLoadingDeployments(false);
    }
  }

  async function loadDomains() {
    setLoadingDomains(true);
    try {
      const res = await api<{ success: boolean; domains: DomainDTO[] }>(
        `/api/syncrolum/ai-studio/projects/${projectId}/domains`,
      );
      if (res?.domains) {
        setDomains(res.domains);
      }
    } catch {
      // ignore
    } finally {
      setLoadingDomains(false);
    }
  }

  async function handleRollback(deployment: DeploymentDTO) {
    if (
      !confirm(`Voulez-vous vraiment restaurer la version v${deployment.versionNumber} en ligne ?`)
    ) {
      return;
    }

    setRestoringId(deployment.id);
    try {
      const res = await api<{ success: boolean; deployment: DeploymentDTO; message: string }>(
        `/api/syncrolum/ai-studio/projects/${projectId}/deploy/rollback`,
        {
          method: 'POST',
          body: JSON.stringify({ deploymentId: deployment.id }),
        },
      );

      if (res?.success) {
        toast(res.message || `Version v${deployment.versionNumber} restaurée !`, 'success');
        await loadDeployments();
        if (onProjectUpdated) onProjectUpdated();
      }
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la restauration', 'error');
    } finally {
      setRestoringId(null);
    }
  }

  async function handleUnpublish() {
    if (
      !confirm(
        'Voulez-vous retirer ce projet de la mise en ligne ? Le lien public renverra un code 404.',
      )
    ) {
      return;
    }

    setUnpublishing(true);
    try {
      const res = await api<{ success: boolean; message: string }>(
        `/api/syncrolum/ai-studio/projects/${projectId}/deploy/unpublish`,
        { method: 'POST' },
      );

      if (res?.success) {
        toast(res.message, 'info');
        await loadDeployments();
        if (onProjectUpdated) onProjectUpdated();
      }
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la dépublication', 'error');
    } finally {
      setUnpublishing(false);
    }
  }

  async function handleAddDomain(e: React.FormEvent) {
    e.preventDefault();
    if (!newHostname.trim()) return;

    setAddingDomain(true);
    try {
      const res = await api<{ success: boolean; domain: DomainDTO; message: string }>(
        `/api/syncrolum/ai-studio/projects/${projectId}/domains`,
        {
          method: 'POST',
          body: JSON.stringify({ hostname: newHostname.trim() }),
        },
      );

      if (res?.success && res.domain) {
        toast(res.message || 'Domaine ajouté avec succès !', 'success');
        setNewHostname('');
        await loadDomains();
      }
    } catch (err: any) {
      toast(err?.message || "Erreur lors de l'ajout du domaine", 'error');
    } finally {
      setAddingDomain(false);
    }
  }

  async function handleVerifyDomain(domainId: string) {
    setVerifyingDomainId(domainId);
    try {
      const res = await api<{ success: boolean; result: DomainVerificationResult }>(
        `/api/syncrolum/ai-studio/projects/${projectId}/domains/${domainId}/verify`,
        { method: 'POST' },
      );

      if (res?.result) {
        if (res.result.success) {
          toast(res.result.message, 'success');
        } else {
          toast(res.result.message, 'info');
        }
        await loadDomains();
      }
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la vérification DNS', 'error');
    } finally {
      setVerifyingDomainId(null);
    }
  }

  async function handleDeleteDomain(domainId: string) {
    if (!confirm('Voulez-vous détacher ce domaine personnalisé ?')) return;

    try {
      await api(`/api/syncrolum/ai-studio/projects/${projectId}/domains/${domainId}`, {
        method: 'DELETE',
      });
      toast('Domaine détaché.', 'info');
      await loadDomains();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la suppression', 'error');
    }
  }

  function handleCopyText(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* En-tête avec onglets */}
        <div className="border-b border-slate-200 bg-slate-50/80 px-6 pt-4 pb-0">
          <div className="flex items-center justify-between pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Déploiements, Versions & Domaines
              </h3>
              <p className="text-xs text-slate-500">
                {projectName} • Gestion du cycle de vie en ligne
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('DEPLOYMENTS')}
              className={`flex items-center gap-2 border-b-2 px-4 py-2 text-xs font-bold transition ${
                activeTab === 'DEPLOYMENTS'
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <History className="h-4 w-4" />
              <span>Historique des Déploiements ({deployments.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('DOMAINS')}
              className={`flex items-center gap-2 border-b-2 px-4 py-2 text-xs font-bold transition ${
                activeTab === 'DOMAINS'
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Globe className="h-4 w-4" />
              <span>Domaines personnalisés ({domains.length})</span>
            </button>
          </div>
        </div>

        {/* Corps */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'DEPLOYMENTS' ? (
            /* ======================================================== */
            /* ONGLET 1 : DÉPLOIEMENTS & VERSIONS                       */
            /* ======================================================== */
            <div className="space-y-6">
              {/* Carte État Actuel */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    {liveDeployment ? (
                      <span className="flex h-3 w-3 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                      </span>
                    ) : (
                      <span className="inline-flex h-3 w-3 rounded-full bg-slate-300"></span>
                    )}
                    <div>
                      <span className="text-xs font-bold text-slate-900">
                        {liveDeployment
                          ? `Site en ligne (Version v${liveDeployment.versionNumber})`
                          : 'Projet en mode Brouillon (Non publié)'}
                      </span>
                      {liveDeployment && (
                        <p className="text-[11px] text-slate-500">
                          Mis en ligne le{' '}
                          {new Date(liveDeployment.publishedAt).toLocaleDateString('fr-FR', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={`/api/public/ai-studio/preview/${projectId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition shadow-2xs"
                    >
                      <Eye className="h-3.5 w-3.5 text-slate-500" />
                      <span>Aperçu brouillon</span>
                    </a>

                    {liveDeployment && (
                      <button
                        type="button"
                        disabled={unpublishing}
                        onClick={handleUnpublish}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition shadow-2xs disabled:opacity-50"
                      >
                        <PowerOff className="h-3.5 w-3.5 text-rose-600" />
                        <span>{unpublishing ? 'Dépublication...' : 'Dépublier'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {liveDeployment && (
                  <div className="flex items-center justify-between rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs">
                    <span className="font-mono text-teal-800 font-bold truncate">
                      {typeof window !== 'undefined'
                        ? `${window.location.origin}${liveDeployment.publicUrl}`
                        : liveDeployment.publicUrl}
                    </span>
                    <a
                      href={liveDeployment.publicUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-teal-700 hover:text-teal-900 font-semibold transition"
                    >
                      <span>Ouvrir</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </div>

              {/* Historique chronologique des versions */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Historique des versions publiées
                </h4>

                {loadingDeployments ? (
                  <div className="flex items-center justify-center p-8 text-xs text-slate-500 gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                    <span>Chargement de l&apos;historique...</span>
                  </div>
                ) : deployments.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-400">
                    Aucun déploiement n&apos;a encore été effectué pour ce projet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 overflow-hidden bg-white">
                    {deployments.map((d) => {
                      const isLive = d.status === 'LIVE';
                      const isRestoring = restoringId === d.id;

                      return (
                        <div
                          key={d.id}
                          className={`flex items-center justify-between p-4 transition ${
                            isLive ? 'bg-emerald-50/40' : 'hover:bg-slate-50/70'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="rounded-lg bg-teal-50 px-2 py-0.5 font-mono text-xs font-bold text-teal-800 border border-teal-200">
                                v{d.versionNumber}
                              </span>

                              {isLive ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                  <span>En ligne (Actif)</span>
                                </span>
                              ) : d.status === 'UNPUBLISHED' ? (
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                                  Dépublié
                                </span>
                              ) : (
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                                  Archivé
                                </span>
                              )}

                              <span className="text-xs text-slate-500">
                                {new Date(d.publishedAt).toLocaleDateString('fr-FR', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>

                            <p className="text-xs text-slate-500">
                              {d.pageCount} page(s) • {d.fileCount} fichier(s) • Slug :{' '}
                              {d.publicSlug}
                            </p>
                          </div>

                          <div>
                            {isLive ? (
                              <a
                                href={d.publicUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 transition"
                              >
                                <span>Visiter</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              <button
                                type="button"
                                disabled={isRestoring}
                                onClick={() => handleRollback(d)}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs disabled:opacity-50"
                              >
                                {isRestoring ? (
                                  <>
                                    <Loader2 className="h-3 w-3 animate-spin text-teal-600" />
                                    <span>Restauration...</span>
                                  </>
                                ) : (
                                  <>
                                    <RotateCcw className="h-3 w-3 text-slate-500" />
                                    <span>Restaurer en ligne</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* ======================================================== */
            /* ONGLET 2 : DOMAINES PERSONNALISÉS                        */
            /* ======================================================== */
            <div className="space-y-6">
              {/* Formulaire ajout domaine */}
              <form onSubmit={handleAddDomain} className="space-y-3">
                <label className="block text-xs font-bold text-slate-700">
                  Connecter votre propre nom de domaine
                </label>
                <div className="flex gap-2">
                  <div className="flex-1 flex items-center rounded-xl border border-slate-300 bg-white px-3 py-2 focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-100 transition">
                    <Globe className="h-4 w-4 text-slate-400 mr-2 shrink-0" />
                    <input
                      type="text"
                      value={newHostname}
                      onChange={(e) => setNewHostname(e.target.value)}
                      placeholder="exemple.com ou app.monentreprise.fr"
                      className="w-full text-xs font-medium text-slate-900 outline-hidden"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={addingDomain || !newHostname.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs disabled:opacity-50"
                  >
                    {addingDomain ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    <span>Ajouter</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  Exemples : mon-agence.com, boutique.formation-pro.ci. Ne saisissez pas https://.
                </p>
              </form>

              {/* Liste des domaines configurés */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Domaines rattachés ({domains.length})
                </h4>

                {loadingDomains ? (
                  <div className="flex items-center justify-center p-8 text-xs text-slate-500 gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                    <span>Chargement des domaines...</span>
                  </div>
                ) : domains.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-400">
                    Aucun domaine personnalisé n&apos;est rattaché pour le moment.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {domains.map((dom) => {
                      const isVerified = dom.status === 'VERIFIED' || dom.status === 'SSL_ACTIVE';
                      const isVerifying = verifyingDomainId === dom.id;

                      return (
                        <div
                          key={dom.id}
                          className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4 shadow-2xs"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Globe className="h-4 w-4 text-teal-600" />
                              <span className="font-mono text-sm font-bold text-slate-900">
                                {dom.hostname}
                              </span>

                              {isVerified ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                  <span>Vérifié & Actif</span>
                                </span>
                              ) : dom.status === 'ERROR' ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                                  <XCircle className="h-3 w-3 text-rose-600" />
                                  <span>Erreur DNS</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                  <AlertTriangle className="h-3 w-3 text-amber-600" />
                                  <span>En attente DNS</span>
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isVerifying}
                                onClick={() => handleVerifyDomain(dom.id)}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs disabled:opacity-50"
                              >
                                {isVerifying ? (
                                  <>
                                    <Loader2 className="h-3 w-3 animate-spin text-teal-600" />
                                    <span>Vérification...</span>
                                  </>
                                ) : (
                                  <>
                                    <RefreshCw className="h-3 w-3 text-slate-500" />
                                    <span>Vérifier les DNS</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteDomain(dom.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                                title="Supprimer ce domaine"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          {/* Message d'erreur s'il existe */}
                          {dom.lastError && (
                            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-800">
                              <span className="font-bold">Diagnostic DNS :</span> {dom.lastError}
                            </div>
                          )}

                          {/* Tableau des enregistrements DNS à copier */}
                          <div className="space-y-2">
                            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                              Enregistrements DNS requis chez votre registraire (OVH, GoDaddy,
                              Hostinger...)
                            </span>
                            <div className="rounded-xl border border-slate-200 overflow-hidden text-xs">
                              <table className="w-full text-left">
                                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                                  <tr>
                                    <th className="px-3 py-2">Type</th>
                                    <th className="px-3 py-2">Nom / Hôte</th>
                                    <th className="px-3 py-2">Valeur cible</th>
                                    <th className="px-3 py-2 text-right">Copier</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                                  {dom.dnsRecords.map((record, idx) => {
                                    const copyId = `${dom.id}-${idx}`;
                                    return (
                                      <tr key={idx} className="hover:bg-slate-50/50">
                                        <td className="px-3 py-2 font-bold text-teal-800">
                                          {record.type}
                                        </td>
                                        <td className="px-3 py-2 text-slate-700">{record.host}</td>
                                        <td className="px-3 py-2 text-slate-700 max-w-xs truncate">
                                          {record.value}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                          <button
                                            type="button"
                                            onClick={() => handleCopyText(record.value, copyId)}
                                            className="p-1 rounded text-slate-400 hover:text-teal-700 transition"
                                            title="Copier la valeur"
                                          >
                                            {copiedKey === copyId ? (
                                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                                            ) : (
                                              <Copy className="h-3.5 w-3.5" />
                                            )}
                                          </button>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Pied de page */}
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
