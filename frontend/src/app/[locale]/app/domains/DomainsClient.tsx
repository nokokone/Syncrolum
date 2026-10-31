'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import {
  Globe,
  Plus,
  Trash2,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
} from 'lucide-react';

type Domain = {
  id: string;
  hostname: string;
  status: 'PENDING_DNS' | 'VERIFIED' | 'FAILED';
  verificationToken: string;
  verifiedAt: string | null;
  errorMessage: string | null;
  createdAt: string;
};

type Toast = { kind: 'success' | 'error'; text: string } | null;

const STATUS_META: Record<
  Domain['status'],
  { label: string; color: string; icon: React.ComponentType<{ className?: string }> }
> = {
  PENDING_DNS: { label: 'DNS en attente', color: 'bg-amber-100 text-amber-700', icon: Clock },
  VERIFIED: { label: 'Vérifié', color: 'bg-success/10 text-success', icon: CheckCircle2 },
  FAILED: { label: 'Échec', color: 'bg-danger/10 text-danger', icon: XCircle },
};

export function DomainsClient({ vercelConfigured }: { vercelConfigured: boolean }) {
  const [items, setItems] = useState<Domain[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [deleting, setDeleting] = useState<Domain | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [verifying, setVerifying] = useState<string | null>(null);

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: Domain[] }>('/api/syncrolum/custom-domains');
      setItems(data.items);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1600);
    } catch {
      /* silent */
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/custom-domains/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      flash({ kind: 'success', text: 'Domaine supprimé.' });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Suppression impossible.' });
    }
  }

  async function verifyNow(d: Domain) {
    setVerifying(d.id);
    try {
      const res = await api<{ domain: Domain; result: { verified: boolean; error?: string } }>(
        `/api/syncrolum/custom-domains/${d.id}/verify`,
        { method: 'POST' },
      );
      if (res.result.verified) {
        flash({ kind: 'success', text: 'Domaine vérifié ✓' });
      } else {
        flash({
          kind: 'error',
          text: res.result.error ?? 'DNS pas encore propagé — réessayez dans quelques minutes.',
        });
      }
      void load();
    } catch {
      flash({ kind: 'error', text: 'Vérification impossible.' });
    } finally {
      setVerifying(null);
    }
  }

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
              <Globe className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-ink-900">Domaines personnalisés</h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-ink-600">
            Branchez votre propre domaine à votre espace Syncrolum. Vos sites, votre page de
            réservation et votre app seront accessibles sous votre URL.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNew(true)}
          disabled={!vercelConfigured}
          className="btn btn-primary"
        >
          <Plus className="h-4 w-4" />
          Ajouter un domaine
        </button>
      </div>

      {!vercelConfigured && (
        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Mode manuel :</strong> définissez <code>VERCEL_API_TOKEN</code> +{' '}
          <code>VERCEL_PROJECT_ID</code> (+ <code>VERCEL_TEAM_ID</code> pour un projet d'équipe)
          pour l'attachement + vérification automatiques (SSL inclus). Sans ces clés, vous pouvez
          enregistrer vos hostnames mais vous devez attacher les domaines à la main depuis le
          dashboard Vercel.
        </div>
      )}

      {toast && (
        <div
          role="status"
          className={`mt-5 flex items-center gap-2 rounded-md px-3 py-2 text-sm ${
            toast.kind === 'success' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
          }`}
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          {toast.text}
        </div>
      )}

      {loading ? (
        <div className="mt-10 flex items-center justify-center text-ink-500">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-ink-300 bg-ink-50 p-10 text-center">
          <Globe className="mx-auto h-10 w-10 text-ink-400" />
          <p className="mt-4 text-sm font-medium text-ink-900">Aucun domaine personnalisé</p>
          <p className="mt-1 text-sm text-ink-600">
            Vos sites restent accessibles sous syncrolum.com/s/… tant que vous n'avez pas branché
            votre domaine.
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {items.map((d) => {
            const S = STATUS_META[d.status].icon;
            return (
              <li key={d.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink-900">{d.hostname}</p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${STATUS_META[d.status].color}`}
                      >
                        <S className="h-3 w-3" />
                        {STATUS_META[d.status].label}
                      </span>
                    </p>
                    {d.errorMessage && <p className="mt-1 text-xs text-danger">{d.errorMessage}</p>}
                  </div>
                  <div className="flex gap-1">
                    {vercelConfigured && d.status !== 'VERIFIED' && (
                      <button
                        type="button"
                        onClick={() => verifyNow(d)}
                        disabled={verifying === d.id}
                        className="rounded p-1.5 text-brand-700 hover:bg-brand-50"
                        title="Re-vérifier via Vercel"
                      >
                        {verifying === d.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleting(d)}
                      className="rounded p-1.5 text-ink-400 hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {d.status === 'PENDING_DNS' && (
                  <div className="mt-4 rounded-lg border border-ink-200 bg-ink-50 p-4 text-xs text-ink-700">
                    <p className="font-semibold text-ink-900">Configuration DNS requise</p>
                    <p className="mt-1.5">
                      Chez votre bureau d'enregistrement, créez ces 2 enregistrements :
                    </p>
                    <div className="mt-3 space-y-2">
                      <RecordRow
                        label="Enregistrement A"
                        name={`@ (ou ${d.hostname.split('.')[0]})`}
                        value="76.76.21.21"
                        rowKey={`${d.id}-a`}
                        copied={copiedKey === `${d.id}-a`}
                        onCopy={(v) => copy(v, `${d.id}-a`)}
                      />
                      <RecordRow
                        label="Enregistrement TXT (vérification)"
                        name={`_syncrolum.${d.hostname}`}
                        value={d.verificationToken}
                        rowKey={`${d.id}-txt`}
                        copied={copiedKey === `${d.id}-txt`}
                        onCopy={(v) => copy(v, `${d.id}-txt`)}
                      />
                    </div>
                    <p className="mt-3 text-xs text-ink-500">
                      La propagation DNS prend 5 min à 24h. Nous rechercherons l'enregistrement TXT
                      à chaque chargement de cette page.
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <NewDomainModal
        open={showNew}
        onClose={() => setShowNew(false)}
        onDone={() => {
          setShowNew(false);
          flash({ kind: 'success', text: 'Domaine ajouté. Configurez le DNS pour terminer.' });
          void load();
        }}
      />
      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.hostname ?? ''}
      />
    </div>
  );
}

function RecordRow({
  label,
  name,
  value,
  rowKey,
  copied,
  onCopy,
}: {
  label: string;
  name: string;
  value: string;
  rowKey: string;
  copied: boolean;
  onCopy: (v: string) => void;
}) {
  void rowKey;
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-500">{label}</p>
      <div className="mt-1 grid gap-2 sm:grid-cols-[1fr,2fr]">
        <code className="rounded bg-white px-2 py-1.5 text-xs text-ink-800">{name}</code>
        <div className="flex gap-1">
          <code className="flex-1 truncate rounded bg-white px-2 py-1.5 text-xs text-ink-800">
            {value}
          </code>
          <button
            type="button"
            onClick={() => onCopy(value)}
            className="rounded border border-ink-200 bg-white p-1.5 text-ink-500 hover:bg-ink-50"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-success" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function NewDomainModal({
  open,
  onClose,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [hostname, setHostname] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setHostname('');
      setError(null);
    }
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api('/api/syncrolum/custom-domains', {
        method: 'POST',
        body: { hostname: hostname.trim().toLowerCase() },
      });
      onDone();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'HOSTNAME_ALREADY_USED') {
        setError('Ce domaine est déjà enregistré.');
      } else if (err instanceof ApiError && err.code === 'VALIDATION_FAILED') {
        setError('Format de domaine invalide.');
      } else {
        setError('Ajout impossible.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Nouveau domaine">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">
            Hostname (ex : app.mon-agence.com)
          </label>
          <input
            required
            type="text"
            className="input"
            value={hostname}
            onChange={(e) => setHostname(e.target.value.toLowerCase())}
            placeholder="app.mon-agence.com"
            maxLength={253}
          />
          <p className="mt-1 text-xs text-ink-500">
            Vous obtiendrez les enregistrements DNS à copier chez votre registrar après la création.
          </p>
        </div>
        {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? 'Enregistrement…' : 'Ajouter'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
