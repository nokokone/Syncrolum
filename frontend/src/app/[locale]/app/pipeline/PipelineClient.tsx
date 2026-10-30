'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import { Plus, Pencil, Trash2, ExternalLink } from 'lucide-react';

type Stage = {
  id: string;
  name: string;
  color: string;
  position: number;
  isWon: boolean;
  isLost: boolean;
};
type Deal = {
  id: string;
  title: string;
  valueCents: number | null;
  currency: string;
  probability: number;
  stageId: string;
  contactId: string | null;
  contact: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    company: string | null;
  } | null;
  stage: { id: string; name: string; color: string };
};
type Contact = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  company: string | null;
};

export function PipelineClient({ stages }: { stages: Stage[] }) {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [dealsRes, contactsRes] = await Promise.all([
        api<{ items: Deal[] }>('/api/syncrolum/deals'),
        api<{ items: Contact[] }>('/api/syncrolum/contacts?limit=200'),
      ]);
      setDeals(dealsRes.items);
      setContacts(contactsRes.items);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function moveDeal(dealId: string, stageId: string) {
    const original = deals;
    setDeals(deals.map((d) => (d.id === dealId ? { ...d, stageId } : d)));
    try {
      await api(`/api/syncrolum/deals/${dealId}`, { method: 'PATCH', body: { stageId } });
    } catch {
      setDeals(original);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/deals/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      void load();
    } catch {
      /* silent */
    }
  }

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Pipeline de ventes</h1>
          <p className="mt-1 text-sm text-ink-600">
            Visualisez et faites avancer vos opportunités.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="btn btn-primary"
        >
          <Plus className="h-4 w-4" />
          Nouvelle opportunité
        </button>
      </div>

      {loading ? (
        <div className="card mt-7 p-12 text-center text-ink-500">Chargement…</div>
      ) : (
        <div className="mt-7 flex gap-4 overflow-x-auto pb-4">
          {stages.map((stage) => {
            const stageDeals = deals.filter((d) => d.stageId === stage.id);
            const total = stageDeals.reduce((sum, d) => sum + (d.valueCents ?? 0), 0);
            return (
              <div
                key={stage.id}
                className="flex w-72 shrink-0 flex-col rounded-xl border border-ink-200 bg-white"
              >
                <div className="flex items-center justify-between border-b border-ink-200 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: stage.color }}
                    />
                    <h3 className="text-sm font-semibold text-ink-900">{stage.name}</h3>
                  </div>
                  <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-600">
                    {stageDeals.length}
                  </span>
                </div>
                <div className="px-4 py-2 text-xs text-ink-500">
                  Total&nbsp;: ${(total / 100).toFixed(0)}
                </div>
                <ul className="flex-1 space-y-2 overflow-y-auto p-3">
                  {stageDeals.length === 0 ? (
                    <li className="rounded-md border border-dashed border-ink-200 bg-ink-50/40 p-4 text-center text-xs text-ink-500">
                      Aucune opportunité à cette étape.
                    </li>
                  ) : (
                    stageDeals.map((deal) => (
                      <li
                        key={deal.id}
                        className="group rounded-lg border border-ink-200 bg-white p-3 shadow-sm transition hover:border-brand-300 hover:shadow"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/app/pipeline/${deal.id}`}
                            className="text-sm font-medium text-ink-900 hover:text-brand-700"
                          >
                            {deal.title}
                          </Link>
                          <div className="flex gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                            <Link
                              href={`/app/pipeline/${deal.id}`}
                              className="rounded p-1 text-ink-500 hover:bg-ink-100"
                              aria-label="Ouvrir la fiche"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(deal);
                                setShowForm(true);
                              }}
                              className="rounded p-1 text-ink-500 hover:bg-ink-100"
                              aria-label="Éditer"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleting(deal)}
                              className="rounded p-1 text-ink-500 hover:bg-danger/10 hover:text-danger"
                              aria-label="Supprimer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        {deal.contact && (
                          <p className="mt-0.5 text-xs text-ink-500">
                            {[deal.contact.firstName, deal.contact.lastName]
                              .filter(Boolean)
                              .join(' ') ||
                              deal.contact.company ||
                              '—'}
                          </p>
                        )}
                        {deal.valueCents != null && (
                          <p className="mt-2 text-xs font-semibold text-brand-700">
                            ${(deal.valueCents / 100).toFixed(2)} {deal.currency}
                          </p>
                        )}
                        <div className="mt-2">
                          <select
                            value={deal.stageId}
                            onChange={(e) => moveDeal(deal.id, e.target.value)}
                            className="w-full rounded-md border border-ink-200 bg-ink-50 px-2 py-1 text-xs font-medium text-ink-700"
                          >
                            {stages.map((s) => (
                              <option key={s.id} value={s.id}>
                                → {s.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      <DealForm
        open={showForm}
        onClose={() => setShowForm(false)}
        deal={editing}
        stages={stages}
        contacts={contacts}
        onSaved={() => {
          setShowForm(false);
          void load();
        }}
      />
      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.title || 'cette opportunité'}
      />
    </div>
  );
}

function DealForm({
  open,
  onClose,
  deal,
  stages,
  contacts,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  deal: Deal | null;
  stages: Stage[];
  contacts: Contact[];
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const value = String(f.get('value') || '').trim();
    const valueCents = value ? Math.round(parseFloat(value) * 100) : null;
    const payload = {
      title: String(f.get('title') || '').trim(),
      stageId: String(f.get('stageId') || stages[0]?.id || ''),
      contactId: String(f.get('contactId') || '') || null,
      valueCents,
      currency: String(f.get('currency') || 'USD'),
      probability: Number(f.get('probability') || 50),
    };
    try {
      if (deal) {
        await api(`/api/syncrolum/deals/${deal.id}`, { method: 'PATCH', body: payload });
      } else {
        await api('/api/syncrolum/deals', { method: 'POST', body: payload });
      }
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? `Erreur: ${err.code}` : 'Une erreur est survenue.');
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={deal ? "Modifier l'opportunité" : 'Nouvelle opportunité'}
      maxWidth="lg"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Titre *</label>
          <input required name="title" defaultValue={deal?.title ?? ''} className="input" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Étape</label>
            <select name="stageId" defaultValue={deal?.stageId ?? stages[0]?.id} className="input">
              {stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Contact</label>
            <select name="contactId" defaultValue={deal?.contactId ?? ''} className="input">
              <option value="">— aucun —</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {[c.firstName, c.lastName].filter(Boolean).join(' ') ||
                    c.company ||
                    c.id.slice(0, 8)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Valeur</label>
            <input
              type="number"
              step="0.01"
              name="value"
              defaultValue={deal?.valueCents != null ? (deal.valueCents / 100).toFixed(2) : ''}
              className="input"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Devise</label>
            <select name="currency" defaultValue={deal?.currency ?? 'USD'} className="input">
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="XOF">XOF</option>
              <option value="XAF">XAF</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Probabilité (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              name="probability"
              defaultValue={deal?.probability ?? 50}
              className="input"
            />
          </div>
        </div>

        {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? 'Enregistrement…' : deal ? 'Mettre à jour' : 'Créer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
