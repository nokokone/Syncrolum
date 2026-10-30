'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import {
  Building2,
  Plus,
  Users,
  Globe2,
  LayoutGrid,
  Target,
  Loader2,
  ArrowRight,
  Package,
  AlertCircle,
  CheckCircle2,
  Rocket,
} from 'lucide-react';

type SubAccount = {
  id: string;
  slug: string;
  name: string;
  plan: string;
  billingStatus: string;
  createdAt: string;
  _count: { contacts: number; deals: number; forms: number; sites: number };
};

type Snapshot = {
  id: string;
  name: string;
  itemCount: number;
  createdAt: string;
};

type Toast = { kind: 'success' | 'error'; text: string } | null;

export function AgencyClient() {
  const [agency, setAgency] = useState<{ id: string; name: string } | null>(null);
  const [subs, setSubs] = useState<SubAccount[]>([]);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [deploying, setDeploying] = useState<SubAccount | null>(null);
  const [switching, setSwitching] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 4000);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [subRes, snapRes] = await Promise.all([
        api<{ agency: { id: string; name: string } | null; items: SubAccount[] }>(
          '/api/syncrolum/sub-accounts',
        ),
        api<{ items: Snapshot[] }>('/api/syncrolum/snapshots').catch(() => ({ items: [] })),
      ]);
      setAgency(subRes.agency);
      setSubs(subRes.items);
      setSnapshots(snapRes.items);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function switchTo(sub: SubAccount) {
    setSwitching(sub.id);
    try {
      await api('/api/syncrolum/active-org', {
        method: 'POST',
        body: { organizationId: sub.id },
      });
      window.location.href = '/app/dashboard';
    } catch {
      setSwitching(null);
      flash({ kind: 'error', text: 'Impossible de basculer sur ce sous-compte.' });
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center p-8 text-ink-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (!agency) {
    return (
      <div className="p-8">
        <div className="flex items-start gap-4 border-b border-ink-200 pb-6">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-700 text-white shadow-lg">
            <Building2 className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink-900">Mode Agence</h1>
            <p className="mt-1 max-w-2xl text-sm text-ink-600">
              Vous devez posséder un compte principal pour accéder au mode Agence.
            </p>
          </div>
        </div>
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Aucun compte principal détecté.</strong> Vous êtes actuellement sur un
          sous-compte. Repassez sur votre compte principal depuis le switcher pour gérer vos
          clients.
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-200 pb-6">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-700 text-white shadow-lg">
            <Building2 className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink-900">Mode Agence</h1>
            <p className="mt-1 max-w-2xl text-sm text-ink-600">
              Vous gérez <strong>{agency.name}</strong> comme compte principal. Créez un sous-compte
              isolé par client ; chaque sous-compte a son propre CRM, pipeline, sites et
              automatisations.
            </p>
          </div>
        </div>
        <button type="button" onClick={() => setShowNew(true)} className="btn btn-primary">
          <Plus className="h-4 w-4" />
          Nouveau sous-compte
        </button>
      </div>

      {toast && (
        <div
          role="status"
          className={`mt-5 flex items-start gap-2 rounded-md px-3 py-2 text-sm ${
            toast.kind === 'success' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
          }`}
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Stats row */}
      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        <StatTile label="Sous-comptes" value={subs.length} icon={<Users className="h-4 w-4" />} />
        <StatTile
          label="Contacts cumulés"
          value={subs.reduce((n, s) => n + s._count.contacts, 0)}
        />
        <StatTile label="Deals cumulés" value={subs.reduce((n, s) => n + s._count.deals, 0)} />
        <StatTile
          label="Sites publiés"
          value={subs.reduce((n, s) => n + s._count.sites, 0)}
          highlight
        />
      </div>

      {subs.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-ink-300 bg-ink-50 p-10 text-center">
          <Building2 className="mx-auto h-10 w-10 text-ink-400" />
          <p className="mt-4 text-sm font-medium text-ink-900">Aucun sous-compte</p>
          <p className="mt-1 max-w-md mx-auto text-sm text-ink-600">
            Créez un sous-compte pour chaque client. Déployez votre snapshot "config parfaite"
            dessus en un clic pour un setup instantané.
          </p>
          <button type="button" onClick={() => setShowNew(true)} className="btn btn-primary mt-4">
            <Plus className="h-4 w-4" />
            Créer le premier sous-compte
          </button>
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {subs.map((sub) => (
            <li key={sub.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                    <Users className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink-900">{sub.name}</p>
                    <p className="truncate text-xs text-ink-500">
                      <code>{sub.slug}</code> · plan {sub.plan}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-4 gap-2 border-t border-ink-100 pt-3 text-center">
                <MiniStat
                  label="Contacts"
                  value={sub._count.contacts}
                  icon={<Users className="h-3 w-3" />}
                />
                <MiniStat
                  label="Deals"
                  value={sub._count.deals}
                  icon={<Target className="h-3 w-3" />}
                />
                <MiniStat
                  label="Forms"
                  value={sub._count.forms}
                  icon={<LayoutGrid className="h-3 w-3" />}
                />
                <MiniStat
                  label="Sites"
                  value={sub._count.sites}
                  icon={<Globe2 className="h-3 w-3" />}
                />
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => switchTo(sub)}
                  disabled={switching === sub.id}
                  className="btn btn-primary flex-1"
                >
                  {switching === sub.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowRight className="h-4 w-4" />
                  )}
                  Ouvrir
                </button>
                {snapshots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDeploying(sub)}
                    className="btn btn-secondary"
                    title="Déployer un snapshot"
                  >
                    <Package className="h-4 w-4" />
                    Snapshot
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <NewSubAccountModal
        open={showNew}
        onClose={() => setShowNew(false)}
        snapshots={snapshots}
        onDone={(msg) => {
          setShowNew(false);
          flash({ kind: 'success', text: msg });
          void load();
        }}
      />
      <DeploySnapshotModal
        open={!!deploying}
        onClose={() => setDeploying(null)}
        subAccount={deploying}
        snapshots={snapshots}
        onDone={(msg) => {
          setDeploying(null);
          flash({ kind: 'success', text: msg });
        }}
        onFail={(msg) => flash({ kind: 'error', text: msg })}
      />
    </div>
  );
}

function StatTile({
  label,
  value,
  icon,
  highlight,
}: {
  label: string;
  value: number;
  icon?: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        highlight ? 'border-brand-500 bg-brand-50/40' : 'border-ink-200 bg-white'
      }`}
    >
      <p className="flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-ink-500">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold text-ink-900">{value}</p>
    </div>
  );
}

function MiniStat({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return (
    <div>
      <div className="mx-auto flex h-5 w-5 items-center justify-center rounded text-ink-400">
        {icon}
      </div>
      <p className="text-xs font-semibold text-ink-900">{value}</p>
      <p className="text-[10px] text-ink-500">{label}</p>
    </div>
  );
}

function NewSubAccountModal({
  open,
  onClose,
  snapshots,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  snapshots: Snapshot[];
  onDone: (msg: string) => void;
}) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [snapshotId, setSnapshotId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setSlug('');
      setSnapshotId('');
    }
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api<{
        deployed: boolean;
        deployWarning: string | null;
        subAccount: { name: string };
      }>('/api/syncrolum/sub-accounts', {
        method: 'POST',
        body: {
          name: name.trim(),
          ...(slug.trim() ? { slug: slug.trim() } : {}),
          ...(snapshotId ? { snapshotId } : {}),
        },
      });
      if (res.deployed) {
        onDone(`${res.subAccount.name} créé et snapshot déployé.`);
      } else if (res.deployWarning) {
        onDone(`${res.subAccount.name} créé mais le snapshot n'a pas pu être déployé.`);
      } else {
        onDone(`${res.subAccount.name} créé.`);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Nouveau sous-compte" maxWidth="lg">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-ink-700">
          Chaque sous-compte est entièrement isolé. Déployez un snapshot pour pré-remplir toute la
          config en un clic.
        </p>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Nom du sous-compte</label>
          <input
            required
            type="text"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            placeholder="Client Dupont & Co"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Slug (optionnel)</label>
          <input
            type="text"
            className="input"
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
            maxLength={32}
            placeholder="dupont-co"
          />
        </div>
        {snapshots.length > 0 && (
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Déployer un snapshot (optionnel)
            </label>
            <select
              className="input"
              value={snapshotId}
              onChange={(e) => setSnapshotId(e.target.value)}
            >
              <option value="">— Créer vide —</option>
              {snapshots.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.itemCount} éléments)
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-ink-500">
              Pipelines, forms, sites, automatisations… tout sera recréé dans ce sous-compte.
            </p>
          </div>
        )}
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
            Créer
          </button>
        </div>
      </form>
    </Modal>
  );
}

function DeploySnapshotModal({
  open,
  onClose,
  subAccount,
  snapshots,
  onDone,
  onFail,
}: {
  open: boolean;
  onClose: () => void;
  subAccount: SubAccount | null;
  snapshots: Snapshot[];
  onDone: (msg: string) => void;
  onFail: (msg: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>('');
  const [deploying, setDeploying] = useState(false);

  useEffect(() => {
    if (open) setSelectedId(snapshots[0]?.id ?? '');
  }, [open, snapshots]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!subAccount || !selectedId) return;
    setDeploying(true);
    try {
      type DeployCounts = {
        pipelines: number;
        customFields: number;
        forms: number;
        snippets: number;
        triggerLinks: number;
        automations: number;
        sites: number;
        sitePages: number;
        bookingSettings: number;
        skipped: number;
      };
      const res = await api<{ counts: DeployCounts }>(
        `/api/syncrolum/snapshots/${selectedId}/deploy`,
        {
          method: 'POST',
          body: { targetOrganizationId: subAccount.id },
        },
      );
      const c = res.counts;
      const total =
        c.pipelines +
        c.customFields +
        c.forms +
        c.snippets +
        c.triggerLinks +
        c.automations +
        c.sites +
        c.sitePages +
        c.bookingSettings;
      onDone(`Snapshot déployé sur ${subAccount.name} : ${total} éléments créés.`);
    } catch (err) {
      let msg = 'Déploiement impossible.';
      if (err instanceof ApiError && err.code === 'UNSUPPORTED_SNAPSHOT_VERSION') {
        msg = 'Version de snapshot incompatible.';
      } else if (err instanceof ApiError && err.code === 'FORBIDDEN') {
        msg = "Vous n'avez pas accès à ce sous-compte.";
      }
      onFail(msg);
    } finally {
      setDeploying(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={subAccount ? `Déployer un snapshot sur ${subAccount.name}` : 'Déployer'}
    >
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-ink-700">
          Choisissez un snapshot. Sa config sera appliquée au sous-compte en une transaction.
        </p>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Snapshot</label>
          <select
            required
            className="input"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            <option value="">— Choisir —</option>
            {snapshots.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.itemCount} éléments)
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button
            type="submit"
            disabled={deploying || !selectedId}
            className="btn btn-primary flex-1"
          >
            {deploying ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Rocket className="h-4 w-4" />
            )}
            Déployer
          </button>
        </div>
      </form>
    </Modal>
  );
}
