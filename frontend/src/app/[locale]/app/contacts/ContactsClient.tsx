'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import Link from 'next/link';
import { Users, Plus, Search, Pencil, Trash2 } from 'lucide-react';

type Contact = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  jobTitle: string | null;
  stage: string;
  notes: string | null;
  createdAt: string;
};

const STAGES = ['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED'] as const;
const STAGE_COLORS: Record<string, string> = {
  LEAD: 'bg-ink-100 text-ink-700',
  PROSPECT: 'bg-brand-50 text-brand-700',
  CUSTOMER: 'bg-success/10 text-success',
  CHURNED: 'bg-danger/10 text-danger',
};

export function ContactsClient() {
  const [items, setItems] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);

  const load = useCallback(async (q = '') => {
    setLoading(true);
    try {
      const data = await api<{ items: Contact[] }>(
        '/api/syncrolum/contacts' + (q ? `?search=${encodeURIComponent(q)}` : ''),
      );
      setItems(data.items);
    } catch {
      /* silent — empty state will show */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const t = setTimeout(() => void load(search), 300);
    return () => clearTimeout(t);
  }, [search, load]);

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/contacts/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      void load(search);
    } catch {
      /* silent */
    }
  }

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Contacts</h1>
          <p className="mt-1 text-sm text-ink-600">Centralisez tous vos prospects et clients.</p>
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
          Ajouter un contact
        </button>
      </div>

      <div className="mt-6">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, email, entreprise…"
            className="input pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="card mt-6 p-12 text-center text-ink-500">Chargement…</div>
      ) : items.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <Users className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-ink-900">
            {search ? 'Aucun résultat' : 'Aucun contact pour le moment'}
          </h2>
          <p className="mt-2 max-w-sm text-sm text-ink-600">
            {search
              ? 'Essayez une autre recherche ou créez un nouveau contact.'
              : 'Importez vos contacts existants ou ajoutez-les un par un.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
            className="btn btn-primary mt-6"
          >
            <Plus className="h-4 w-4" />
            Ajouter un contact
          </button>
        </div>
      ) : (
        <div className="card mt-6 overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-ink-200 bg-ink-50 text-xs font-semibold uppercase tracking-wider text-ink-500">
              <tr>
                <th className="px-5 py-3 text-left">Nom</th>
                <th className="px-5 py-3 text-left">Email</th>
                <th className="px-5 py-3 text-left">Téléphone</th>
                <th className="px-5 py-3 text-left">Entreprise</th>
                <th className="px-5 py-3 text-left">Étape</th>
                <th className="px-5 py-3 text-left">Créé le</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100 text-sm">
              {items.map((c) => (
                <tr key={c.id} className="hover:bg-ink-50/60">
                  <td className="px-5 py-3 font-medium">
                    <Link
                      href={`/app/contacts/${c.id}`}
                      className="text-ink-900 hover:text-brand-700 hover:underline"
                    >
                      {[c.firstName, c.lastName].filter(Boolean).join(' ') || '—'}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-ink-700">{c.email ?? '—'}</td>
                  <td className="px-5 py-3 text-ink-700">{c.phone ?? '—'}</td>
                  <td className="px-5 py-3 text-ink-700">{c.company ?? '—'}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STAGE_COLORS[c.stage] || STAGE_COLORS.LEAD}`}
                    >
                      {c.stage}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-ink-500">
                    {new Date(c.createdAt).toISOString().slice(0, 10)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(c);
                          setShowForm(true);
                        }}
                        className="rounded p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                        aria-label="Éditer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(c)}
                        className="rounded p-1.5 text-ink-500 hover:bg-danger/10 hover:text-danger"
                        aria-label="Supprimer"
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

      <ContactForm
        open={showForm}
        onClose={() => setShowForm(false)}
        contact={editing}
        onSaved={() => {
          setShowForm(false);
          void load(search);
        }}
      />

      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={
          deleting
            ? [deleting.firstName, deleting.lastName].filter(Boolean).join(' ') ||
              deleting.email ||
              'ce contact'
            : ''
        }
      />
    </div>
  );
}

function ContactForm({
  open,
  onClose,
  contact,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  contact: Contact | null;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const payload = {
      firstName: String(f.get('firstName') || '').trim() || null,
      lastName: String(f.get('lastName') || '').trim() || null,
      email: String(f.get('email') || '').trim() || null,
      phone: String(f.get('phone') || '').trim() || null,
      company: String(f.get('company') || '').trim() || null,
      jobTitle: String(f.get('jobTitle') || '').trim() || null,
      stage: String(f.get('stage') || 'LEAD') as Contact['stage'],
      notes: String(f.get('notes') || '').trim() || null,
    };
    try {
      if (contact) {
        await api(`/api/syncrolum/contacts/${contact.id}`, { method: 'PATCH', body: payload });
      } else {
        await api('/api/syncrolum/contacts', { method: 'POST', body: payload });
      }
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CONTACT_EMAIL_EXISTS') {
        setError('Un contact avec cet email existe déjà.');
      } else if (err instanceof ApiError && err.code === 'EMPTY_CONTACT') {
        setError('Au moins un champ doit être renseigné.');
      } else {
        setError('Une erreur est survenue. Réessayez.');
      }
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={contact ? 'Modifier le contact' : 'Nouveau contact'}
      maxWidth="lg"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Prénom</label>
            <input name="firstName" defaultValue={contact?.firstName ?? ''} className="input" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Nom</label>
            <input name="lastName" defaultValue={contact?.lastName ?? ''} className="input" />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Email</label>
            <input
              type="email"
              name="email"
              defaultValue={contact?.email ?? ''}
              className="input"
              autoComplete="off"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Téléphone</label>
            <input
              name="phone"
              defaultValue={contact?.phone ?? ''}
              className="input"
              autoComplete="off"
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Entreprise</label>
            <input name="company" defaultValue={contact?.company ?? ''} className="input" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Poste</label>
            <input name="jobTitle" defaultValue={contact?.jobTitle ?? ''} className="input" />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Étape</label>
          <select name="stage" defaultValue={contact?.stage ?? 'LEAD'} className="input">
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Notes</label>
          <textarea
            name="notes"
            rows={3}
            defaultValue={contact?.notes ?? ''}
            className="input resize-y"
          />
        </div>

        {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? 'Enregistrement…' : contact ? 'Mettre à jour' : 'Créer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
