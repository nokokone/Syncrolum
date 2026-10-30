'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import {
  Timer,
  Plus,
  Trash2,
  Pencil,
  Copy,
  Check,
  Loader2,
  Clock3,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

type Timer = {
  id: string;
  name: string;
  kind: 'FIXED' | 'EVERGREEN';
  targetAt: string | null;
  evergreenMinutes: number | null;
  onExpire: 'HIDE' | 'SHOW_MESSAGE' | 'REDIRECT';
  expireMessage: string | null;
  redirectUrl: string | null;
  createdAt: string;
};

type Toast = { kind: 'success' | 'error'; text: string } | null;

function remaining(t: Timer): string {
  if (t.kind !== 'FIXED' || !t.targetAt) return '';
  const diff = new Date(t.targetAt).getTime() - Date.now();
  if (diff <= 0) return 'Terminé';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days > 0) return `${days}j ${hours}h`;
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}min`;
}

export function CountdownsClient() {
  const [items, setItems] = useState<Timer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Timer | null>(null);
  const [deleting, setDeleting] = useState<Timer | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: Timer[] }>('/api/syncrolum/countdowns');
      setItems(data.items);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function copyShortcode(t: Timer) {
    try {
      await navigator.clipboard.writeText(`{{countdown:${t.id}}}`);
      setCopiedId(t.id);
      window.setTimeout(() => setCopiedId((id) => (id === t.id ? null : id)), 1600);
    } catch {
      /* silent */
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/countdowns/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      flash({ kind: 'success', text: 'Timer supprimé.' });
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
              <Timer className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-ink-900">Countdown Timers</h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-ink-600">
            Compteurs d'urgence pour vos pages de vente. Choisissez un modèle, puis insérez-le dans
            un site via le bloc "Countdown" en utilisant son ID.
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
          Nouveau timer
        </button>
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
      ) : items.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-ink-300 bg-ink-50 p-10 text-center">
          <Timer className="mx-auto h-10 w-10 text-ink-400" />
          <p className="mt-4 text-sm font-medium text-ink-900">Aucun timer</p>
          <p className="mt-1 text-sm text-ink-600">
            Créez un compte à rebours pour votre prochain lancement.
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {items.map((t) => (
            <li key={t.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink-900">{t.name}</p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-ink-500">
                    <span className="rounded-full bg-ink-100 px-2 py-0.5">
                      {t.kind === 'FIXED' ? 'Date fixe' : 'Evergreen'}
                    </span>
                    {t.kind === 'FIXED' && t.targetAt && (
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3 w-3" />
                        {new Date(t.targetAt).toLocaleString('fr-FR', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    )}
                    {t.kind === 'EVERGREEN' && t.evergreenMinutes && (
                      <span>{Math.round(t.evergreenMinutes / 60)}h par visiteur</span>
                    )}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => copyShortcode(t)}
                    className="rounded p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                    title="Copier l'ID"
                  >
                    {copiedId === t.id ? (
                      <Check className="h-4 w-4 text-success" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(t);
                      setShowForm(true);
                    }}
                    className="rounded p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(t)}
                    className="rounded p-1.5 text-ink-400 hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {t.kind === 'FIXED' && (
                <div className="mt-3 rounded-lg bg-ink-900 p-4 text-center text-white">
                  <p className="font-mono text-2xl font-bold">{remaining(t)}</p>
                  <p className="mt-1 text-xs text-ink-400">Temps restant</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <TimerForm
        open={showForm}
        onClose={() => setShowForm(false)}
        timer={editing}
        onSaved={() => {
          setShowForm(false);
          flash({ kind: 'success', text: 'Timer enregistré.' });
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

function TimerForm({
  open,
  onClose,
  timer,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  timer: Timer | null;
  onSaved: () => void;
}) {
  const [name, setName] = useState('');
  const [kind, setKind] = useState<'FIXED' | 'EVERGREEN'>('FIXED');
  const [targetAt, setTargetAt] = useState('');
  const [evergreenMinutes, setEvergreenMinutes] = useState<number>(60);
  const [onExpire, setOnExpire] = useState<'HIDE' | 'SHOW_MESSAGE' | 'REDIRECT'>('HIDE');
  const [expireMessage, setExpireMessage] = useState('');
  const [redirectUrl, setRedirectUrl] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(timer?.name ?? '');
      setKind(timer?.kind ?? 'FIXED');
      setTargetAt(timer?.targetAt ? timer.targetAt.slice(0, 16) : '');
      setEvergreenMinutes(timer?.evergreenMinutes ?? 60);
      setOnExpire(timer?.onExpire ?? 'HIDE');
      setExpireMessage(timer?.expireMessage ?? '');
      setRedirectUrl(timer?.redirectUrl ?? '');
    }
  }, [open, timer]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        name: name.trim(),
        onExpire,
        expireMessage: expireMessage.trim() || null,
        redirectUrl: redirectUrl.trim() || null,
      };
      if (!timer) body.kind = kind;
      if (kind === 'FIXED') {
        body.targetAt = targetAt ? new Date(targetAt).toISOString() : null;
      } else {
        body.evergreenMinutes = evergreenMinutes;
      }
      if (timer) {
        await api(`/api/syncrolum/countdowns/${timer.id}`, { method: 'PATCH', body });
      } else {
        await api('/api/syncrolum/countdowns', { method: 'POST', body });
      }
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={timer ? 'Modifier le timer' : 'Nouveau timer'}
      maxWidth="lg"
    >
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
            placeholder="Promo Black Friday"
          />
        </div>
        {!timer && (
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Type</label>
            <div className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  ['FIXED', 'Date fixe', 'Même deadline pour tous'],
                  ['EVERGREEN', 'Evergreen', 'Démarre à la 1re visite'],
                ] as const
              ).map(([v, label, desc]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setKind(v)}
                  className={`rounded-lg border p-3 text-left ${
                    kind === v
                      ? 'border-brand-500 bg-brand-50/40'
                      : 'border-ink-200 bg-white hover:border-ink-300'
                  }`}
                >
                  <p className="text-sm font-semibold text-ink-900">{label}</p>
                  <p className="mt-0.5 text-xs text-ink-500">{desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}
        {kind === 'FIXED' ? (
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Date & heure de fin
            </label>
            <input
              required={kind === 'FIXED'}
              type="datetime-local"
              className="input"
              value={targetAt}
              onChange={(e) => setTargetAt(e.target.value)}
            />
          </div>
        ) : (
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Durée par visiteur (minutes)
            </label>
            <input
              required={kind === 'EVERGREEN'}
              type="number"
              min={1}
              max={60 * 24 * 365}
              className="input"
              value={evergreenMinutes}
              onChange={(e) => setEvergreenMinutes(Number(e.target.value) || 60)}
            />
          </div>
        )}
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">
            Quand le timer expire…
          </label>
          <select
            className="input"
            value={onExpire}
            onChange={(e) => setOnExpire(e.target.value as 'HIDE' | 'SHOW_MESSAGE' | 'REDIRECT')}
          >
            <option value="HIDE">Masquer le bloc</option>
            <option value="SHOW_MESSAGE">Afficher un message</option>
            <option value="REDIRECT">Rediriger</option>
          </select>
        </div>
        {onExpire === 'SHOW_MESSAGE' && (
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Message</label>
            <input
              type="text"
              className="input"
              value={expireMessage}
              onChange={(e) => setExpireMessage(e.target.value)}
              maxLength={400}
              placeholder="L'offre est terminée."
            />
          </div>
        )}
        {onExpire === 'REDIRECT' && (
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              URL de redirection
            </label>
            <input
              type="url"
              className="input"
              value={redirectUrl}
              onChange={(e) => setRedirectUrl(e.target.value)}
              maxLength={2000}
              placeholder="https://exemple.com/offre-terminee"
            />
          </div>
        )}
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
