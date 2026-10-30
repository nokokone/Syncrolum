'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api';
import { ConfirmDelete } from '@/components/ui/Modal';
import {
  ArrowLeft,
  Loader2,
  Save,
  Trash2,
  Target,
  Trophy,
  XCircle,
  Building2,
  Mail,
  Phone,
  User as UserIcon,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

type Stage = {
  id: string;
  name: string;
  color: string | null;
  isWon: boolean;
  isLost: boolean;
};

type Deal = {
  id: string;
  title: string;
  valueCents: number | null;
  currency: string;
  probability: number;
  expectedCloseAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  stage: Stage;
  pipeline: { id: string; name: string; stages: Stage[] };
  contact: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    phone: string | null;
    company: string | null;
  } | null;
};

type Toast = { kind: 'success' | 'error'; text: string } | null;

export function DealDetailClient({ dealId }: { dealId: string }) {
  const [deal, setDeal] = useState<Deal | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const [draft, setDraft] = useState<{
    title: string;
    stageId: string;
    valueCents: string;
    currency: string;
    probability: number;
    expectedCloseAt: string;
  } | null>(null);

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ deal: Deal }>(`/api/syncrolum/deals/${dealId}`);
      setDeal(data.deal);
      setDraft({
        title: data.deal.title,
        stageId: data.deal.stage.id,
        valueCents: data.deal.valueCents != null ? String(data.deal.valueCents / 100) : '',
        currency: data.deal.currency,
        probability: data.deal.probability,
        expectedCloseAt: data.deal.expectedCloseAt ? data.deal.expectedCloseAt.slice(0, 10) : '',
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setDeal(null);
    } finally {
      setLoading(false);
    }
  }, [dealId]);
  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    if (!draft) return;
    setSaving(true);
    try {
      const value = draft.valueCents.trim();
      const valueCents = value ? Math.round(Number(value) * 100) : null;
      if (value && !Number.isFinite(valueCents)) {
        flash({ kind: 'error', text: 'Montant invalide.' });
        setSaving(false);
        return;
      }
      await api(`/api/syncrolum/deals/${dealId}`, {
        method: 'PATCH',
        body: {
          title: draft.title,
          stageId: draft.stageId,
          valueCents,
          currency: draft.currency.toUpperCase().slice(0, 3) || 'USD',
          probability: draft.probability,
          expectedCloseAt: draft.expectedCloseAt
            ? new Date(draft.expectedCloseAt).toISOString()
            : null,
        },
      });
      flash({ kind: 'success', text: 'Opportunité enregistrée.' });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Enregistrement impossible.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    try {
      await api(`/api/syncrolum/deals/${dealId}`, { method: 'DELETE' });
      window.location.assign('/app/pipeline');
    } catch {
      flash({ kind: 'error', text: 'Suppression impossible.' });
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[200px] items-center justify-center p-8 text-ink-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }
  if (!deal || !draft) {
    return (
      <div className="p-8">
        <div className="card p-6 text-center text-ink-700">
          Opportunité introuvable.{' '}
          <Link href="/app/pipeline" className="font-medium text-brand-700 hover:underline">
            Retour au pipeline
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <Link
        href="/app/pipeline"
        className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Pipeline
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-lg">
            {deal.stage.isWon ? (
              <Trophy className="h-7 w-7" />
            ) : deal.stage.isLost ? (
              <XCircle className="h-7 w-7" />
            ) : (
              <Target className="h-7 w-7" />
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink-900">{deal.title}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-500">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                style={{
                  backgroundColor: `${deal.stage.color ?? '#06b6d4'}20`,
                  color: deal.stage.color ?? '#0e7490',
                }}
              >
                {deal.stage.name}
              </span>
              <span>Pipeline : {deal.pipeline.name}</span>
              <span>Créée le {new Date(deal.createdAt).toLocaleDateString('fr-FR')}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setDeleting(true)} className="btn btn-secondary">
            <Trash2 className="h-4 w-4" />
            Supprimer
          </button>
          <button type="button" onClick={save} disabled={saving} className="btn btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Enregistrer
          </button>
        </div>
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

      <div className="mt-7 grid gap-6 lg:grid-cols-3">
        <section className="card p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold text-ink-900">Détails de l'opportunité</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-ink-800">Titre</label>
              <input
                type="text"
                className="input"
                value={draft.title}
                onChange={(e) => setDraft((d) => ({ ...d!, title: e.target.value }))}
                maxLength={200}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">Étape</label>
              <select
                className="input"
                value={draft.stageId}
                onChange={(e) => setDraft((d) => ({ ...d!, stageId: e.target.value }))}
              >
                {deal.pipeline.stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.isWon ? ' ✓' : s.isLost ? ' ✗' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">Probabilité (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                className="input"
                value={draft.probability}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d!,
                    probability: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                  }))
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">Montant</label>
              <input
                type="number"
                min={0}
                step="0.01"
                className="input"
                value={draft.valueCents}
                onChange={(e) => setDraft((d) => ({ ...d!, valueCents: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">Devise</label>
              <input
                type="text"
                maxLength={3}
                className="input uppercase"
                value={draft.currency}
                onChange={(e) =>
                  setDraft((d) => ({ ...d!, currency: e.target.value.toUpperCase() }))
                }
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-ink-800">
                Date de clôture prévue
              </label>
              <input
                type="date"
                className="input"
                value={draft.expectedCloseAt}
                onChange={(e) => setDraft((d) => ({ ...d!, expectedCloseAt: e.target.value }))}
              />
            </div>
          </div>
          {deal.closedAt && (
            <p className="mt-4 text-xs text-ink-500">
              Clôturée le {new Date(deal.closedAt).toLocaleDateString('fr-FR')}
            </p>
          )}
        </section>

        <section className="card p-6">
          <h2 className="text-lg font-semibold text-ink-900">Contact lié</h2>
          {deal.contact ? (
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center gap-2 text-ink-900">
                <UserIcon className="h-4 w-4 text-ink-400" />
                <Link
                  href={`/app/contacts/${deal.contact.id}`}
                  className="font-semibold hover:text-brand-700 hover:underline"
                >
                  {[deal.contact.firstName, deal.contact.lastName].filter(Boolean).join(' ') ||
                    deal.contact.email ||
                    'Sans nom'}
                </Link>
              </div>
              {deal.contact.email && (
                <div className="flex items-center gap-2 text-ink-700">
                  <Mail className="h-4 w-4 text-ink-400" />
                  <a href={`mailto:${deal.contact.email}`} className="hover:underline">
                    {deal.contact.email}
                  </a>
                </div>
              )}
              {deal.contact.phone && (
                <div className="flex items-center gap-2 text-ink-700">
                  <Phone className="h-4 w-4 text-ink-400" />
                  <a href={`tel:${deal.contact.phone}`} className="hover:underline">
                    {deal.contact.phone}
                  </a>
                </div>
              )}
              {deal.contact.company && (
                <div className="flex items-center gap-2 text-ink-700">
                  <Building2 className="h-4 w-4 text-ink-400" />
                  <span>{deal.contact.company}</span>
                </div>
              )}
            </div>
          ) : (
            <p className="mt-3 text-sm text-ink-500">Aucun contact lié.</p>
          )}
        </section>
      </div>

      <ConfirmDelete
        open={deleting}
        onClose={() => setDeleting(false)}
        onConfirm={handleDelete}
        itemLabel={deal.title}
      />
    </div>
  );
}
