'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import { CalendarCheck, Plus, Pencil, Trash2, MapPin, Video } from 'lucide-react';

type Appointment = {
  id: string;
  title: string;
  description: string | null;
  startAt: string;
  endAt: string;
  status: string;
  contactId: string | null;
  contact: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    company: string | null;
  } | null;
  location: string | null;
  meetingUrl: string | null;
};
type Contact = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  company: string | null;
};

export function CalendarClient() {
  const [items, setItems] = useState<Appointment[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [deleting, setDeleting] = useState<Appointment | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [a, c] = await Promise.all([
        api<{ items: Appointment[] }>('/api/syncrolum/appointments'),
        api<{ items: Contact[] }>('/api/syncrolum/contacts?limit=200'),
      ]);
      setItems(a.items);
      setContacts(c.items);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/appointments/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      void load();
    } catch {
      /* silent */
    }
  }

  const upcoming = items.filter((a) => new Date(a.endAt) >= new Date());
  const past = items.filter((a) => new Date(a.endAt) < new Date());

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Calendrier</h1>
          <p className="mt-1 text-sm text-ink-600">Vos rendez-vous à venir et passés.</p>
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
          Nouveau rendez-vous
        </button>
      </div>

      {loading ? (
        <div className="card mt-6 p-12 text-center text-ink-500">Chargement…</div>
      ) : items.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <CalendarCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-ink-900">Aucun rendez-vous</h2>
          <p className="mt-2 text-sm text-ink-600">
            Planifiez votre premier rendez-vous pour démarrer.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          <section>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-500">
              À venir ({upcoming.length})
            </h2>
            <AppointmentList
              items={upcoming}
              onEdit={(a) => {
                setEditing(a);
                setShowForm(true);
              }}
              onDelete={setDeleting}
            />
          </section>
          {past.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-500">
                Passés ({past.length})
              </h2>
              <AppointmentList
                items={past}
                onEdit={(a) => {
                  setEditing(a);
                  setShowForm(true);
                }}
                onDelete={setDeleting}
                dim
              />
            </section>
          )}
        </div>
      )}

      <AppointmentForm
        open={showForm}
        onClose={() => setShowForm(false)}
        appointment={editing}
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
        itemLabel={deleting?.title || 'ce rendez-vous'}
      />
    </div>
  );
}

function AppointmentList({
  items,
  onEdit,
  onDelete,
  dim,
}: {
  items: Appointment[];
  onEdit: (a: Appointment) => void;
  onDelete: (a: Appointment) => void;
  dim?: boolean;
}) {
  return (
    <ul className={`mt-3 space-y-2 ${dim ? 'opacity-70' : ''}`}>
      {items.map((a) => (
        <li key={a.id} className="card group flex items-start gap-4 p-4">
          <div className="shrink-0 text-center">
            <div className="text-xs font-semibold uppercase tracking-wider text-brand-700">
              {new Date(a.startAt).toLocaleDateString('fr-FR', { month: 'short' })}
            </div>
            <div className="text-2xl font-bold text-ink-900">{new Date(a.startAt).getDate()}</div>
            <div className="text-xs text-ink-500">
              {new Date(a.startAt).toLocaleTimeString('fr-FR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink-900">{a.title}</p>
            {a.description && <p className="mt-1 text-xs text-ink-600">{a.description}</p>}
            <div className="mt-2 flex flex-wrap gap-3 text-xs text-ink-500">
              <span>
                {new Date(a.startAt).toLocaleTimeString('fr-FR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
                {' → '}
                {new Date(a.endAt).toLocaleTimeString('fr-FR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              {a.contact && (
                <span>
                  {[a.contact.firstName, a.contact.lastName].filter(Boolean).join(' ') ||
                    a.contact.company ||
                    '—'}
                </span>
              )}
              {a.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {a.location}
                </span>
              )}
              {a.meetingUrl && (
                <a
                  href={a.meetingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-brand-700 hover:underline"
                >
                  <Video className="h-3 w-3" /> Rejoindre
                </a>
              )}
            </div>
          </div>
          <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              type="button"
              onClick={() => onEdit(a)}
              className="rounded p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(a)}
              className="rounded p-1.5 text-ink-500 hover:bg-danger/10 hover:text-danger"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function AppointmentForm({
  open,
  onClose,
  appointment,
  contacts,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  appointment: Appointment | null;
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
    const startAt = String(f.get('startAt') || '');
    const endAt = String(f.get('endAt') || '');
    const payload = {
      title: String(f.get('title') || '').trim(),
      description: String(f.get('description') || '').trim() || null,
      startAt: new Date(startAt).toISOString(),
      endAt: new Date(endAt).toISOString(),
      contactId: String(f.get('contactId') || '') || null,
      location: String(f.get('location') || '').trim() || null,
      meetingUrl: String(f.get('meetingUrl') || '').trim() || null,
    };
    try {
      if (appointment) {
        await api(`/api/syncrolum/appointments/${appointment.id}`, {
          method: 'PATCH',
          body: payload,
        });
      } else {
        await api('/api/syncrolum/appointments', { method: 'POST', body: payload });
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
      title={appointment ? 'Modifier le rendez-vous' : 'Nouveau rendez-vous'}
      maxWidth="lg"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Titre *</label>
          <input required name="title" defaultValue={appointment?.title ?? ''} className="input" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Description</label>
          <textarea
            name="description"
            rows={2}
            defaultValue={appointment?.description ?? ''}
            className="input resize-y"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Début *</label>
            <input
              required
              type="datetime-local"
              name="startAt"
              defaultValue={
                appointment ? new Date(appointment.startAt).toISOString().slice(0, 16) : ''
              }
              className="input"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Fin *</label>
            <input
              required
              type="datetime-local"
              name="endAt"
              defaultValue={
                appointment ? new Date(appointment.endAt).toISOString().slice(0, 16) : ''
              }
              className="input"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Contact</label>
          <select name="contactId" defaultValue={appointment?.contactId ?? ''} className="input">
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
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Lieu</label>
            <input
              name="location"
              defaultValue={appointment?.location ?? ''}
              placeholder="Ex. Bureau, café, en ligne"
              className="input"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Lien visio</label>
            <input
              type="url"
              name="meetingUrl"
              defaultValue={appointment?.meetingUrl ?? ''}
              placeholder="https://meet.google.com/..."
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
            {saving ? 'Enregistrement…' : appointment ? 'Mettre à jour' : 'Créer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
