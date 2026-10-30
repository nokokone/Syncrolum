'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import {
  Handshake,
  Plus,
  Trash2,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  Users as UsersIcon,
  Power,
} from 'lucide-react';

type Affiliate = {
  id: string;
  slug: string;
  name: string;
  email: string;
  payoutEmail: string | null;
  commissionRate: number;
  isActive: boolean;
  totalClicks: number;
  totalConversions: number;
  totalEarnedCents: number;
  totalPaidCents: number;
  createdAt: string;
};

type Commission = {
  id: string;
  affiliateId: string;
  description: string;
  amountCents: number;
  currency: string;
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'CANCELLED';
  reference: string | null;
  createdAt: string;
  affiliate: { id: string; name: string; slug: string };
};

type Toast = { kind: 'success' | 'error'; text: string } | null;

function money(cents: number, currency = 'USD'): string {
  return `${(cents / 100).toFixed(2)} ${currency}`;
}

const STATUS_META: Record<Commission['status'], { label: string; color: string }> = {
  PENDING: { label: 'En attente', color: 'bg-amber-100 text-amber-700' },
  APPROVED: { label: 'Approuvée', color: 'bg-brand-50 text-brand-700' },
  PAID: { label: 'Payée', color: 'bg-success/10 text-success' },
  CANCELLED: { label: 'Annulée', color: 'bg-ink-100 text-ink-500' },
};

export function AffiliatesClient() {
  const [affiliates, setAffiliates] = useState<Affiliate[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewAff, setShowNewAff] = useState(false);
  const [showNewCommission, setShowNewCommission] = useState(false);
  const [deleting, setDeleting] = useState<Affiliate | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [a, c] = await Promise.all([
        api<{ items: Affiliate[] }>('/api/syncrolum/affiliates'),
        api<{ items: Commission[] }>('/api/syncrolum/affiliates/commissions'),
      ]);
      setAffiliates(a.items);
      setCommissions(c.items);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(() => {
    const earned = affiliates.reduce((n, a) => n + a.totalEarnedCents, 0);
    const paid = affiliates.reduce((n, a) => n + a.totalPaidCents, 0);
    return {
      earned,
      paid,
      due: earned - paid,
      conv: affiliates.reduce((n, a) => n + a.totalConversions, 0),
    };
  }, [affiliates]);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  async function copyLink(a: Affiliate) {
    try {
      await navigator.clipboard.writeText(`${origin}/?a=${a.slug}`);
      setCopiedId(a.id);
      window.setTimeout(() => setCopiedId((id) => (id === a.id ? null : id)), 1600);
    } catch {
      /* silent */
    }
  }

  async function toggleActive(a: Affiliate) {
    setAffiliates((xs) => xs.map((x) => (x.id === a.id ? { ...x, isActive: !a.isActive } : x)));
    try {
      await api(`/api/syncrolum/affiliates/${a.id}`, {
        method: 'PATCH',
        body: { isActive: !a.isActive },
      });
    } catch {
      void load();
    }
  }

  async function updateCommissionStatus(c: Commission, status: Commission['status']) {
    try {
      await api(`/api/syncrolum/affiliates/commissions/${c.id}`, {
        method: 'PATCH',
        body: { status },
      });
      flash({ kind: 'success', text: 'Statut mis à jour.' });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Mise à jour impossible.' });
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/affiliates/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      flash({ kind: 'success', text: 'Affilié supprimé.' });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Suppression impossible.' });
    }
  }

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
              <Handshake className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-ink-900">Affiliate Manager</h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-ink-600">
            Vos partenaires affiliés et leurs commissions. Chaque affilié obtient un lien avec son
            slug <code>?a=&lt;slug&gt;</code>. Les commissions sont saisies manuellement en MVP, un
            futur sprint les créera auto sur chaque vente.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowNewCommission(true)}
            className="btn btn-secondary"
            disabled={affiliates.length === 0}
          >
            <DollarSign className="h-4 w-4" />
            Nouvelle commission
          </button>
          <button type="button" onClick={() => setShowNewAff(true)} className="btn btn-primary">
            <Plus className="h-4 w-4" />
            Nouvel affilié
          </button>
        </div>
      </div>

      {/* Summary tiles */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryTile
          label="Affiliés"
          value={affiliates.length.toString()}
          icon={<UsersIcon className="h-4 w-4" />}
        />
        <SummaryTile label="Conversions" value={summary.conv.toString()} />
        <SummaryTile label="Gagné total" value={money(summary.earned)} />
        <SummaryTile label="Dû" value={money(summary.due)} highlight />
      </div>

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
      ) : (
        <div className="mt-7 grid gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-500">
              Affiliés ({affiliates.length})
            </h2>
            {affiliates.length === 0 ? (
              <div className="card mt-3 p-8 text-center text-sm text-ink-600">
                Aucun affilié pour l'instant.
              </div>
            ) : (
              <ul className="mt-3 overflow-hidden rounded-xl border border-ink-200 bg-white">
                {affiliates.map((a) => (
                  <li
                    key={a.id}
                    className="flex flex-wrap items-center gap-3 border-b border-ink-100 px-4 py-3 last:border-b-0"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink-900">{a.name}</p>
                      <p className="truncate text-xs text-ink-500">{a.email}</p>
                    </div>
                    <code className="rounded bg-ink-100 px-2 py-0.5 text-xs text-ink-700">
                      ?a={a.slug}
                    </code>
                    <span className="text-xs text-ink-500">{a.commissionRate}%</span>
                    <span className="text-xs text-ink-500">
                      {a.totalConversions} vente{a.totalConversions > 1 ? 's' : ''}
                    </span>
                    <span className="text-xs font-semibold text-ink-800">
                      {money(a.totalEarnedCents)}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyLink(a)}
                      className="rounded p-1.5 text-ink-500 hover:bg-ink-100"
                      title="Copier le lien d'affilié"
                    >
                      {copiedId === a.id ? (
                        <Check className="h-4 w-4 text-success" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleActive(a)}
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        a.isActive ? 'bg-success/10 text-success' : 'bg-ink-100 text-ink-500'
                      }`}
                    >
                      <Power className="mr-0.5 inline h-3 w-3" />
                      {a.isActive ? 'Actif' : 'Inactif'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(a)}
                      className="rounded p-1.5 text-ink-400 hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-500">
              Commissions récentes ({commissions.length})
            </h2>
            {commissions.length === 0 ? (
              <div className="card mt-3 p-6 text-center text-sm text-ink-600">
                Pas encore de commission.
              </div>
            ) : (
              <ul className="mt-3 space-y-2">
                {commissions.slice(0, 20).map((c) => (
                  <li key={c.id} className="card p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink-900">{c.description}</p>
                        <p className="text-xs text-ink-500">
                          {c.affiliate.name} · {new Date(c.createdAt).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-ink-900">
                        {money(c.amountCents, c.currency)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${STATUS_META[c.status].color}`}
                      >
                        {STATUS_META[c.status].label}
                      </span>
                      <div className="flex gap-1">
                        {c.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => updateCommissionStatus(c, 'APPROVED')}
                            className="rounded border border-ink-200 px-1.5 py-0.5 text-[10px] text-ink-700 hover:bg-ink-50"
                          >
                            Approuver
                          </button>
                        )}
                        {c.status === 'APPROVED' && (
                          <button
                            type="button"
                            onClick={() => updateCommissionStatus(c, 'PAID')}
                            className="rounded border border-success/40 bg-success/10 px-1.5 py-0.5 text-[10px] text-success hover:bg-success/20"
                          >
                            Marquer payée
                          </button>
                        )}
                        {c.status !== 'CANCELLED' && c.status !== 'PAID' && (
                          <button
                            type="button"
                            onClick={() => updateCommissionStatus(c, 'CANCELLED')}
                            className="rounded border border-ink-200 px-1.5 py-0.5 text-[10px] text-ink-500 hover:bg-ink-50"
                          >
                            Annuler
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      <NewAffiliateModal
        open={showNewAff}
        onClose={() => setShowNewAff(false)}
        onDone={() => {
          setShowNewAff(false);
          flash({ kind: 'success', text: 'Affilié créé.' });
          void load();
        }}
      />
      <NewCommissionModal
        open={showNewCommission}
        onClose={() => setShowNewCommission(false)}
        affiliates={affiliates}
        onDone={() => {
          setShowNewCommission(false);
          flash({ kind: 'success', text: 'Commission enregistrée.' });
          void load();
        }}
      />
      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.name ?? ''}
      />
    </div>
  );
}

function SummaryTile({
  label,
  value,
  icon,
  highlight,
}: {
  label: string;
  value: string;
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
      <p className="mt-1 text-xl font-bold text-ink-900">{value}</p>
    </div>
  );
}

function NewAffiliateModal({
  open,
  onClose,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [commissionRate, setCommissionRate] = useState(20);
  const [slug, setSlug] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setEmail('');
      setCommissionRate(20);
      setSlug('');
    }
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/api/syncrolum/affiliates', {
        method: 'POST',
        body: {
          name: name.trim(),
          email: email.trim(),
          commissionRate,
          ...(slug.trim() ? { slug: slug.trim() } : {}),
        },
      });
      onDone();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Nouvel affilié">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Nom</label>
          <input
            required
            type="text"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Email</label>
          <input
            required
            type="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={200}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Taux de commission (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              className="input"
              value={commissionRate}
              onChange={(e) => setCommissionRate(Number(e.target.value) || 0)}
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
              placeholder="jean-dupont"
            />
          </div>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? 'Ajout…' : 'Ajouter'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function NewCommissionModal({
  open,
  onClose,
  affiliates,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  affiliates: Affiliate[];
  onDone: () => void;
}) {
  const [affiliateId, setAffiliateId] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [reference, setReference] = useState('');
  const [status, setStatus] = useState<'PENDING' | 'APPROVED'>('PENDING');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setAffiliateId(affiliates[0]?.id ?? '');
      setDescription('');
      setAmount('');
      setCurrency('USD');
      setReference('');
      setStatus('PENDING');
    }
  }, [open, affiliates]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const cents = Math.round(Number(amount) * 100);
      if (!Number.isFinite(cents) || cents < 0) {
        return;
      }
      await api('/api/syncrolum/affiliates/commissions', {
        method: 'POST',
        body: {
          affiliateId,
          description: description.trim(),
          amountCents: cents,
          currency: currency.toUpperCase().slice(0, 3),
          reference: reference.trim() || undefined,
          status,
        },
      });
      onDone();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Nouvelle commission">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Affilié</label>
          <select
            required
            className="input"
            value={affiliateId}
            onChange={(e) => setAffiliateId(e.target.value)}
          >
            {affiliates.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Description</label>
          <input
            required
            type="text"
            className="input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={400}
            placeholder="Vente du plan Growth"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Montant</label>
            <input
              required
              type="number"
              min={0}
              step="0.01"
              className="input"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Devise</label>
            <input
              type="text"
              maxLength={3}
              className="input uppercase"
              value={currency}
              onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Référence (optionnel)
            </label>
            <input
              type="text"
              className="input"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              maxLength={120}
              placeholder="order_123"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Statut initial</label>
            <select
              className="input"
              value={status}
              onChange={(e) => setStatus(e.target.value as 'PENDING' | 'APPROVED')}
            >
              <option value="PENDING">En attente</option>
              <option value="APPROVED">Approuvée</option>
            </select>
          </div>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
