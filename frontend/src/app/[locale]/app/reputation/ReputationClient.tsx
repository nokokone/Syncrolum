'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import {
  Star,
  Plus,
  Trash2,
  CheckCircle2,
  EyeOff,
  Copy,
  Check,
  AlertCircle,
  Loader2,
} from 'lucide-react';

type Testimonial = {
  id: string;
  authorName: string;
  authorRole: string | null;
  rating: number;
  body: string;
  status: 'PENDING' | 'APPROVED' | 'HIDDEN';
  source: 'public' | 'owner';
  createdAt: string;
};

type Tab = 'pending' | 'approved' | 'all';

type Toast = { kind: 'success' | 'error'; text: string } | null;

export function ReputationClient({ orgSlug }: { orgSlug: string }) {
  const [items, setItems] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('pending');
  const [showNew, setShowNew] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Testimonial | null>(null);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const [draft, setDraft] = useState<{
    authorName: string;
    authorRole: string;
    rating: number;
    body: string;
  }>({ authorName: '', authorRole: '', rating: 5, body: '' });

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: Testimonial[] }>('/api/syncrolum/testimonials');
      setItems(Array.isArray(data?.items) ? data.items : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const list = Array.isArray(items) ? items : [];
    if (tab === 'all') return list;
    return list.filter((t) =>
      tab === 'pending' ? t.status === 'PENDING' : t.status === 'APPROVED',
    );
  }, [items, tab]);

  const counts = useMemo(() => {
    const list = Array.isArray(items) ? items : [];
    return {
      pending: list.filter((t) => t.status === 'PENDING').length,
      approved: list.filter((t) => t.status === 'APPROVED').length,
      all: list.length,
    };
  }, [items]);

  async function setStatus(t: Testimonial, status: Testimonial['status']) {
    setItems((xs) => xs.map((x) => (x.id === t.id ? { ...x, status } : x)));
    try {
      await api(`/api/syncrolum/testimonials/${t.id}`, {
        method: 'PATCH',
        body: { status },
      });
    } catch {
      void load();
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/testimonials/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      flash({ kind: 'success', text: 'Témoignage supprimé.' });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Suppression impossible.' });
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      await api('/api/syncrolum/testimonials', {
        method: 'POST',
        body: {
          authorName: draft.authorName,
          ...(draft.authorRole ? { authorRole: draft.authorRole } : {}),
          rating: draft.rating,
          body: draft.body,
        },
      });
      setShowNew(false);
      setDraft({ authorName: '', authorRole: '', rating: 5, body: '' });
      flash({ kind: 'success', text: 'Témoignage ajouté.' });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Création impossible.' });
    } finally {
      setCreating(false);
    }
  }

  const publicUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/t/${orgSlug}` : `/t/${orgSlug}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* silent */
    }
  }

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
              <Star className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-ink-900">Réputation</h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-ink-600">
            Collectez des témoignages via une page publique, modérez-les, puis affichez-les
            automatiquement sur vos landing pages (bloc "Témoignages").
          </p>
        </div>
        <button type="button" onClick={() => setShowNew(true)} className="btn btn-primary">
          <Plus className="h-4 w-4" />
          Nouveau témoignage
        </button>
      </div>

      <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50/50 p-4">
        <p className="text-sm font-medium text-ink-900">Votre page de collecte</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <code className="flex-1 rounded-md bg-white px-3 py-2 text-xs text-ink-700">
            {publicUrl}
          </code>
          <button type="button" onClick={copyLink} className="btn btn-secondary">
            {copied ? (
              <>
                <Check className="h-4 w-4 text-success" />
                Copié
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copier
              </>
            )}
          </button>
          <a
            href={publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
          >
            Ouvrir
          </a>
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

      <div className="mt-6 flex gap-1 border-b border-ink-200">
        {(
          [
            { id: 'pending', label: 'À modérer' },
            { id: 'approved', label: 'Publiés' },
            { id: 'all', label: 'Tous' },
          ] as const
        ).map((x) => (
          <button
            key={x.id}
            type="button"
            onClick={() => setTab(x.id)}
            className={`relative -mb-px border-b-2 px-4 py-2 text-sm font-medium transition ${
              tab === x.id
                ? 'border-brand-500 text-brand-700'
                : 'border-transparent text-ink-500 hover:text-ink-900'
            }`}
          >
            {x.label}
            <span className="ml-1.5 rounded-full bg-ink-100 px-1.5 py-0.5 text-[10px] text-ink-700">
              {counts[x.id]}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-10 flex items-center justify-center text-ink-500">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-ink-300 bg-ink-50 p-10 text-center">
          <Star className="mx-auto h-10 w-10 text-ink-400" />
          <p className="mt-4 text-sm font-medium text-ink-900">Rien ici pour le moment</p>
          <p className="mt-1 text-sm text-ink-600">
            {tab === 'pending'
              ? 'Aucun témoignage en attente de modération.'
              : tab === 'approved'
                ? 'Aucun témoignage publié. Modérez les témoignages en attente ou ajoutez-en un.'
                : 'Partagez votre lien de collecte pour recevoir vos premiers témoignages.'}
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {filtered.map((t) => (
            <li key={t.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <StarRating value={t.rating} />
                    <span className="text-sm font-semibold text-ink-900">{t.authorName}</span>
                    {t.authorRole && <span className="text-xs text-ink-500">— {t.authorRole}</span>}
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-ink-700">{t.body}</p>
                  <p className="mt-2 text-[11px] text-ink-500">
                    {t.source === 'public' ? 'Soumis par un visiteur · ' : 'Ajouté manuellement · '}
                    {new Date(t.createdAt).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <StatusBadge status={t.status} />
                  {t.status !== 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => setStatus(t, 'APPROVED')}
                      title="Publier"
                      className="rounded-md p-1.5 text-ink-500 hover:bg-success/10 hover:text-success"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                  )}
                  {t.status !== 'HIDDEN' && (
                    <button
                      type="button"
                      onClick={() => setStatus(t, 'HIDDEN')}
                      title="Masquer"
                      className="rounded-md p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                    >
                      <EyeOff className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleting(t)}
                    title="Supprimer"
                    className="rounded-md p-1.5 text-ink-400 hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={showNew} onClose={() => setShowNew(false)} title="Ajouter un témoignage">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">Nom</label>
              <input
                required
                type="text"
                className="input"
                value={draft.authorName}
                onChange={(e) => setDraft((d) => ({ ...d, authorName: e.target.value }))}
                maxLength={120}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">
                Rôle / Fonction (optionnel)
              </label>
              <input
                type="text"
                className="input"
                value={draft.authorRole}
                onChange={(e) => setDraft((d) => ({ ...d, authorRole: e.target.value }))}
                maxLength={120}
                placeholder="CEO, cliente, …"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Note</label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, rating: n }))}
                  className={`rounded-md p-1 ${
                    n <= draft.rating ? 'text-amber-500' : 'text-ink-300 hover:text-amber-400'
                  }`}
                  aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
                >
                  <Star className="h-6 w-6 fill-current" />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Témoignage</label>
            <textarea
              required
              className="input"
              rows={5}
              value={draft.body}
              onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))}
              maxLength={2000}
              minLength={10}
              placeholder="Ce qu'ils ont pensé de votre service…"
            />
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="btn btn-secondary flex-1"
            >
              Annuler
            </button>
            <button type="submit" disabled={creating} className="btn btn-primary flex-1">
              {creating ? 'Ajout…' : 'Ajouter (publié)'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting ? `le témoignage de ${deleting.authorName}` : ''}
      />
    </div>
  );
}

function StarRating({ value }: { value: number }) {
  return (
    <div className="flex gap-0.5 text-amber-500">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`h-4 w-4 ${n <= value ? 'fill-current' : 'text-ink-200'}`} />
      ))}
    </div>
  );
}

function StatusBadge({ status }: { status: Testimonial['status'] }) {
  const map: Record<Testimonial['status'], { label: string; className: string }> = {
    PENDING: { label: 'En attente', className: 'bg-amber-100 text-amber-700' },
    APPROVED: { label: 'Publié', className: 'bg-success/10 text-success' },
    HIDDEN: { label: 'Masqué', className: 'bg-ink-100 text-ink-600' },
  };
  const { label, className } = map[status];
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${className}`}>{label}</span>
  );
}
