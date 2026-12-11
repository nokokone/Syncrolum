'use client';

import React, { useState, useEffect } from 'react';
import {
  Globe,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  Trash2,
  RefreshCw,
  ExternalLink,
  Loader2,
  ArrowRight,
  ShieldCheck,
  Save,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

interface CustomDomain {
  id: string;
  hostname: string;
  type: string;
  status: 'PENDING' | 'VERIFIED' | 'ERROR';
  dnsRecords?: Array<{ type: string; name: string; value: string; status: string }> | null;
  verifiedAt?: string | null;
  createdAt: string;
}

interface UrlRedirect {
  id: string;
  sourcePath: string;
  targetUrl: string;
  statusCode: number;
  domain?: { id: string; hostname: string } | null;
  createdAt: string;
}

export function DomainsClient() {
  const { toast } = useToast();
  const [tab, setTab] = useState<'DOMAINS' | 'REDIRECTS'>('DOMAINS');
  const [search, setSearch] = useState('');

  const [domains, setDomains] = useState<CustomDomain[]>([]);
  const [redirects, setRedirects] = useState<UrlRedirect[]>([]);
  const [loading, setLoading] = useState(true);

  // New Domain Modal (Step 1 -> DNS Instructions)
  const [showDomainModal, setShowDomainModal] = useState(false);
  const [domainStep, setDomainStep] = useState<1 | 2>(1);
  const [newDomainName, setNewDomainName] = useState('');
  const [newDomainType, setNewDomainType] = useState('WEBSITE');
  const [createdDomain, setCreatedDomain] = useState<CustomDomain | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [savingDomain, setSavingDomain] = useState(false);

  // New Redirect Modal
  const [showRedirectModal, setShowRedirectModal] = useState(false);
  const [redirectForm, setRedirectForm] = useState({
    sourcePath: '',
    targetUrl: '',
    domainId: '',
    statusCode: 301,
  });
  const [savingRedirect, setSavingRedirect] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [dRes, rRes] = await Promise.all([
        api<{ domains: CustomDomain[] }>('/api/syncrolum/settings/domains'),
        api<{ redirects: UrlRedirect[] }>('/api/syncrolum/settings/redirects'),
      ]);
      setDomains(dRes?.domains || []);
      setRedirects(rRes?.redirects || []);
    } catch {
      toast('Impossible de charger les domaines et redirections', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleCreateDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomainName.trim()) return;
    setSavingDomain(true);
    try {
      const res = await api<{ success: boolean; domain: CustomDomain }>(
        '/api/syncrolum/settings/domains',
        {
          method: 'POST',
          body: { domain: newDomainName, type: newDomainType },
        },
      );
      if (res?.domain) {
        setCreatedDomain(res.domain);
        setDomainStep(2);
        toast('Domaine enregistré ! Vérifiez les enregistrements DNS.', 'success');
        void loadData();
      }
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la création du domaine', 'error');
    } finally {
      setSavingDomain(false);
    }
  };

  const handleVerifyDomain = async (id: string) => {
    setVerifyingId(id);
    try {
      const res = await api<{ success: boolean; domain: CustomDomain }>(
        `/api/syncrolum/settings/domains/${id}/verify`,
        { method: 'POST' },
      );
      if (res?.domain?.status === 'VERIFIED') {
        toast('Félicitations ! Domaine vérifié et actif.', 'success');
      } else {
        toast('La propagation DNS est en cours. Réessayez dans quelques minutes.', 'error');
      }
      void loadData();
    } catch (err: any) {
      toast(err?.message || 'Échec de la vérification DNS', 'error');
    } finally {
      setVerifyingId(null);
    }
  };

  const handleDeleteDomain = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir détacher ce domaine ?')) return;
    try {
      await api(`/api/syncrolum/settings/domains?id=${id}`, { method: 'DELETE' });
      toast('Domaine détaché avec succès', 'success');
      void loadData();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la suppression', 'error');
    }
  };

  const handleCreateRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!redirectForm.sourcePath.trim() || !redirectForm.targetUrl.trim()) return;
    setSavingRedirect(true);
    try {
      await api('/api/syncrolum/settings/redirects', {
        method: 'POST',
        body: {
          ...redirectForm,
          domainId: redirectForm.domainId || null,
        },
      });
      toast('Redirection URL créée avec succès !', 'success');
      setShowRedirectModal(false);
      setRedirectForm({ sourcePath: '', targetUrl: '', domainId: '', statusCode: 301 });
      void loadData();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la création de la redirection', 'error');
    } finally {
      setSavingRedirect(false);
    }
  };

  const handleDeleteRedirect = async (id: string) => {
    if (!confirm('Supprimer cette redirection ?')) return;
    try {
      await api(`/api/syncrolum/settings/redirects?id=${id}`, { method: 'DELETE' });
      toast('Redirection supprimée', 'success');
      void loadData();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la suppression', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Globe className="w-5 h-5 text-teal-700" />
            <span>Domaines Personnalisés & Redirections</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Connectez vos noms de domaine professionnels (CNAME, A record) pour héberger vos sites,
            tunnels et liens de marque.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {tab === 'DOMAINS' ? (
            <button
              type="button"
              onClick={() => {
                setDomainStep(1);
                setNewDomainName('');
                setCreatedDomain(null);
                setShowDomainModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>+ Connecter un domaine</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowRedirectModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>+ Nouvelle redirection</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab('DOMAINS')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition ${
            tab === 'DOMAINS'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Domaines connectés ({domains.length})
        </button>
        <button
          onClick={() => setTab('REDIRECTS')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition ${
            tab === 'REDIRECTS'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Redirections URL ({redirects.length})
        </button>
      </div>

      {/* Main Tab View */}
      {tab === 'DOMAINS' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          {loading ? (
            <div className="py-20 flex items-center justify-center text-teal-700">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : domains.length === 0 ? (
            <div className="py-16 text-center text-slate-500 text-xs">
              Aucun domaine personnalisé connecté. Cliquez sur « + Connecter un domaine » pour
              ajouter votre domaine.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-medium">
                    <th className="py-3 px-4">Nom de domaine / Sous-domaine</th>
                    <th className="py-3 px-4">Usage</th>
                    <th className="py-3 px-4">Statut DNS</th>
                    <th className="py-3 px-4">Date de configuration</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {domains.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50/60 transition">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Globe className="w-4 h-4 text-teal-700" />
                          <span className="font-bold text-slate-900">{d.hostname}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                          {d.type}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {d.status === 'VERIFIED' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Vérifié (Actif)</span>
                          </span>
                        ) : d.status === 'ERROR' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                            <AlertCircle className="w-3 h-3 text-red-600" />
                            <span>Erreur DNS</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3 h-3 text-amber-600" />
                            <span>En attente DNS</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-500">
                        {new Date(d.createdAt).toLocaleDateString('fr-FR')}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={verifyingId === d.id}
                            onClick={() => handleVerifyDomain(d.id)}
                            className="p-1.5 text-teal-700 hover:bg-teal-50 rounded-lg transition disabled:opacity-50"
                            title="Vérifier la configuration DNS"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${verifyingId === d.id ? 'animate-spin' : ''}`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDomain(d.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                            title="Détacher le domaine"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
      ) : (
        /* Redirects View */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          {loading ? (
            <div className="py-20 flex items-center justify-center text-teal-700">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : redirects.length === 0 ? (
            <div className="py-16 text-center text-slate-500 text-xs">
              Aucune redirection configurée. Cliquez sur « + Nouvelle redirection » pour router des
              URL anciennes vers de nouvelles pages.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-medium">
                    <th className="py-3 px-4">Chemin Source</th>
                    <th className="py-3 px-4">Destination</th>
                    <th className="py-3 px-4">Code HTTP</th>
                    <th className="py-3 px-4">Domaine Associé</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {redirects.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition">
                      <td className="py-3 px-4 font-mono text-slate-900 font-semibold">
                        {r.sourcePath}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 max-w-xs truncate">
                        {r.targetUrl}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 font-mono">
                          {r.statusCode}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {r.domain?.hostname || 'Tous les domaines'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteRedirect(r.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Connect Domain Wizard Modal */}
      {showDomainModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Globe className="w-4 h-4 text-teal-700" />
              <span>Connecter votre domaine ou sous-domaine</span>
            </h3>

            {domainStep === 1 ? (
              <form onSubmit={handleCreateDomain} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    URL du domaine ou sous-domaine *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: www.monentreprise.com ou app.monentreprise.com"
                    value={newDomainName}
                    onChange={(e) => setNewDomainName(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Ne saisissez pas « https:// », uniquement l'adresse de domaine.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Usage principal
                  </label>
                  <select
                    value={newDomainType}
                    onChange={(e) => setNewDomainType(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="WEBSITE">Site Web & Tunnels (Recommandé)</option>
                    <option value="FUNNEL">Tunnels de Vente Spécifiques</option>
                    <option value="BRANDED">Lien de Marque / Portails</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowDomainModal(false)}
                    className="px-3.5 py-2 border border-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-100"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={savingDomain}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50"
                  >
                    {savingDomain ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5" />
                    )}
                    <span>Continuer vers les DNS</span>
                  </button>
                </div>
              </form>
            ) : (
              /* Step 2: DNS Records Instructions */
              <div className="space-y-4">
                <div className="p-3 bg-teal-50 border border-teal-100 rounded-xl text-xs text-teal-800">
                  Ajoutez les enregistrements DNS suivants dans votre zone DNS (OVH, Cloudflare,
                  GoDaddy, Hostinger...) :
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                  <div className="grid grid-cols-3 bg-slate-50 font-bold p-2.5 text-slate-600 border-b border-slate-200">
                    <span>Type</span>
                    <span>Nom / Hôte</span>
                    <span>Valeur / Cible</span>
                  </div>
                  <div className="grid grid-cols-3 p-2.5 border-b border-slate-100 font-mono">
                    <span className="font-bold text-teal-700">A</span>
                    <span>@</span>
                    <span>76.76.21.21</span>
                  </div>
                  <div className="grid grid-cols-3 p-2.5 font-mono">
                    <span className="font-bold text-teal-700">CNAME</span>
                    <span>www</span>
                    <span>cname.syncrolum.com</span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowDomainModal(false)}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg"
                  >
                    J’ai ajouté les enregistrements
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* New Redirect Modal */}
      {showRedirectModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateRedirect}
            className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Globe className="w-4 h-4 text-teal-700" />
              <span>Créer une redirection URL</span>
            </h3>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Chemin source *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: /ancienne-page ou /promo"
                value={redirectForm.sourcePath}
                onChange={(e) => setRedirectForm({ ...redirectForm, sourcePath: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                URL de destination *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: https://votresite.com/nouvelle-page"
                value={redirectForm.targetUrl}
                onChange={(e) => setRedirectForm({ ...redirectForm, targetUrl: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Code statut</label>
                <select
                  value={redirectForm.statusCode}
                  onChange={(e) =>
                    setRedirectForm({ ...redirectForm, statusCode: parseInt(e.target.value) })
                  }
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value={301}>301 (Permanent)</option>
                  <option value={302}>302 (Temporaire)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Domaine spécifique
                </label>
                <select
                  value={redirectForm.domainId}
                  onChange={(e) => setRedirectForm({ ...redirectForm, domainId: e.target.value })}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">Tous les domaines</option>
                  {domains.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.hostname}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRedirectModal(false)}
                className="px-3 py-1.5 border border-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-100"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={savingRedirect}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                {savingRedirect ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Créer la redirection</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
