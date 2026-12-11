'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Globe, Plus, Trash2, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';

type DomainItem = {
  id: string;
  hostname: string;
  status: 'PENDING_DNS' | 'VERIFIED' | 'FAILED';
  sslEnabled: boolean;
  verifiedAt: string | null;
  createdAt: string;
  _count?: { projects: number };
};

export function DomainsView() {
  const { toast } = useToast();
  const [domains, setDomains] = useState<DomainItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [hostname, setHostname] = useState('');
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<DomainItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ domains?: DomainItem[]; items?: DomainItem[] }>(
        '/api/syncrolum/sites/domains',
      );
      setDomains(data.domains || data.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAddDomain(e: React.FormEvent) {
    e.preventDefault();
    if (!hostname) return;
    try {
      await api('/api/syncrolum/sites/domains', {
        method: 'POST',
        body: { hostname },
      });
      setShowNew(false);
      setHostname('');
      toast('Domaine ajouté. Configurez vos enregistrements DNS pour la validation.', 'success');
      void load();
    } catch {
      toast('Impossible d’ajouter ce domaine ou il existe déjà.', 'error');
    }
  }

  async function handleVerify(id: string) {
    setVerifyingId(id);
    try {
      await api(`/api/syncrolum/sites/domains/${id}`, { method: 'PATCH' });
      void load();
    } finally {
      setVerifyingId(null);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/sites/domains/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      void load();
    } catch {
      /* silent */
    }
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Domaines & Redirections
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Connectez vos noms de domaine personnalisés avec certificat SSL automatique pour vos
            tunnels et sites web.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNew(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition"
        >
          <Plus className="h-4 w-4" />
          Connecter un domaine
        </button>
      </div>

      {/* DNS Instructions Banner */}
      <div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-5 shadow-2xs space-y-3">
        <h3 className="text-xs font-bold text-teal-950 uppercase tracking-wider">
          Enregistrements DNS requis chez votre hébergeur (ex: Namecheap, OVH, Cloudflare)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3 bg-white rounded-xl border border-teal-200">
            <span className="font-bold text-teal-800">
              1. Pour un sous-domaine (ex: tunnel.votresite.com)
            </span>
            <div className="mt-1 font-mono text-[11px] text-slate-700 bg-slate-50 p-1.5 rounded">
              Type: CNAME | Nom: tunnel | Valeur: sites.syncrolum.com
            </div>
          </div>
          <div className="p-3 bg-white rounded-xl border border-teal-200">
            <span className="font-bold text-teal-800">
              2. Pour un domaine racine (ex: votresite.com)
            </span>
            <div className="mt-1 font-mono text-[11px] text-slate-700 bg-slate-50 p-1.5 rounded">
              Type: A | Nom: @ | Valeur: 76.76.21.21 (Syncrolum Edge)
            </div>
          </div>
        </div>
      </div>

      {/* Domains Table */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 text-xs">Chargement des domaines…</div>
      ) : domains.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-2xs">
          <Globe className="h-10 w-10 text-teal-600 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-900">Aucun domaine personnalisé</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Par défaut, vos tunnels sont accessibles sur le sous-domaine gratuit
            `app.syncrolum.com/s/[slug]`.
          </p>
          <button
            type="button"
            onClick={() => setShowNew(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            Ajouter un domaine
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Domaine</th>
                <th className="py-3 px-4">Statut DNS</th>
                <th className="py-3 px-4">SSL</th>
                <th className="py-3 px-4">Projets rattachés</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {domains.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/60 transition">
                  <td className="py-3.5 px-4 font-bold text-slate-900 flex items-center gap-2">
                    <Globe className="h-4 w-4 text-teal-600" />
                    <span>{d.hostname}</span>
                  </td>
                  <td className="py-3.5 px-4">
                    {d.status === 'VERIFIED' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="h-3 w-3" /> Actif & pointé
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 border border-amber-200">
                        <AlertCircle className="h-3 w-3" /> En attente de propagation
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="rounded bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800 border border-teal-200">
                      SSL Gratuit (Let&apos;s Encrypt)
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-600">
                    {d._count?.projects ?? 0} projet(s)
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleVerify(d.id)}
                        disabled={verifyingId === d.id}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${verifyingId === d.id ? 'animate-spin' : ''}`}
                        />
                        Vérifier
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(d)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition"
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

      {/* Modal Add Domain */}
      <Modal
        open={showNew}
        onClose={() => setShowNew(false)}
        title="Connecter un Domaine Personnalisé"
        maxWidth="md"
      >
        <form onSubmit={handleAddDomain} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Nom d&apos;hôte (Hostname)
            </label>
            <input
              type="text"
              required
              value={hostname}
              onChange={(e) => setHostname(e.target.value)}
              placeholder="ex: offre.monsite.com ou monsite.com"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500 font-mono"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Ne saisissez pas https:// au début. Entrez uniquement le nom de domaine.
            </p>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700"
            >
              Ajouter le domaine
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete */}
      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.hostname || 'ce domaine'}
      />
    </div>
  );
}
