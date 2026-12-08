'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import {
  Share2,
  Plus,
  Trash2,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Pencil,
  Facebook,
  Instagram,
  Twitter,
  Linkedin,
  Music2,
  MapPin,
  Send,
  Link2,
  LogIn,
  Power,
  CalendarCheck,
  FileText,
} from 'lucide-react';

type Platform = 'facebook' | 'instagram' | 'twitter' | 'linkedin' | 'tiktok' | 'gmb';
type Status = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'FAILED';

type Post = {
  id: string;
  platform: Platform;
  caption: string;
  mediaUrls: string[];
  linkUrl: string | null;
  status: Status;
  scheduledAt: string | null;
  publishedAt: string | null;
  createdAt: string;
};

type Toast = { kind: 'success' | 'error'; text: string } | null;

const PLATFORM_META: Record<
  Platform,
  { label: string; icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  facebook: { label: 'Facebook', icon: Facebook, color: 'bg-blue-100 text-blue-700' },
  instagram: { label: 'Instagram', icon: Instagram, color: 'bg-pink-100 text-pink-700' },
  twitter: { label: 'Twitter / X', icon: Twitter, color: 'bg-sky-100 text-sky-700' },
  linkedin: { label: 'LinkedIn', icon: Linkedin, color: 'bg-teal-100 text-teal-700' },
  tiktok: { label: 'TikTok', icon: Music2, color: 'bg-ink-900 text-white' },
  gmb: { label: 'Google Business', icon: MapPin, color: 'bg-emerald-100 text-emerald-700' },
};

const STATUS_META: Record<Status, { label: string; color: string }> = {
  DRAFT: { label: 'Brouillon', color: 'bg-ink-100 text-ink-700' },
  SCHEDULED: { label: 'Programmé', color: 'bg-brand-50 text-brand-700' },
  PUBLISHED: { label: 'Publié', color: 'bg-success/10 text-success' },
  FAILED: { label: 'Échoué', color: 'bg-danger/10 text-danger' },
};

type Tab = 'all' | 'scheduled' | 'draft' | 'published';

export function SocialPlannerClient() {
  const [items, setItems] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('all');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState<Post | null>(null);
  const [toast, setToast] = useState<Toast>(null);

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: Post[] }>('/api/syncrolum/social-posts');
      setItems(data.items);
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
    if (tab === 'scheduled') return list.filter((p) => p.status === 'SCHEDULED');
    if (tab === 'draft') return list.filter((p) => p.status === 'DRAFT');
    return list.filter((p) => p.status === 'PUBLISHED');
  }, [items, tab]);

  const counts = useMemo(() => {
    const list = Array.isArray(items) ? items : [];
    return {
      all: list.length,
      scheduled: list.filter((p) => p.status === 'SCHEDULED').length,
      draft: list.filter((p) => p.status === 'DRAFT').length,
      published: list.filter((p) => p.status === 'PUBLISHED').length,
    };
  }, [items]);

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/social-posts/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      flash({ kind: 'success', text: 'Post supprimé.' });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Suppression impossible.' });
    }
  }

  async function markPublished(p: Post) {
    try {
      await api(`/api/syncrolum/social-posts/${p.id}`, {
        method: 'PATCH',
        body: { status: 'PUBLISHED' },
      });
      flash({ kind: 'success', text: 'Marqué comme publié.' });
      void load();
    } catch (err) {
      const msg =
        err instanceof ApiError && err.code === 'ALREADY_PUBLISHED'
          ? 'Déjà publié.'
          : 'Impossible de marquer comme publié.';
      flash({ kind: 'error', text: msg });
    }
  }

  async function publishNow(p: Post) {
    try {
      const res = await api<{ ok: boolean; providerPostId?: string; error?: string }>(
        `/api/syncrolum/social-posts/${p.id}/publish`,
        { method: 'POST' },
      );
      if (res.ok) {
        flash({ kind: 'success', text: `Publié sur ${p.platform} ✓` });
      } else {
        flash({ kind: 'error', text: res.error ?? 'Échec de publication.' });
      }
      void load();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : '';
      const detail = err instanceof ApiError ? (err as { message?: string }).message : null;
      flash({
        kind: 'error',
        text:
          code === 'NO_CONNECTION'
            ? 'Aucun compte connecté pour cette plateforme.'
            : (detail ?? 'Publication impossible.'),
      });
    }
  }

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
              <Share2 className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-ink-900">Social Planner</h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-ink-600">
            Planifiez votre calendrier éditorial, connectez vos comptes Facebook / Instagram /
            LinkedIn et publiez en un clic. Les posts planifiés partent automatiquement à l'heure
            prévue.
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
          Nouveau post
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

      <ConnectionsPanel flash={flash} />

      <div className="mt-6 flex gap-1 border-b border-ink-200">
        {(
          [
            { id: 'all', label: 'Tous' },
            { id: 'scheduled', label: 'Programmés' },
            { id: 'draft', label: 'Brouillons' },
            { id: 'published', label: 'Publiés' },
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
          <Share2 className="mx-auto h-10 w-10 text-ink-400" />
          <p className="mt-4 text-sm font-medium text-ink-900">Aucun post ici</p>
          <p className="mt-1 text-sm text-ink-600">
            Créez votre premier post et planifiez-le dans le calendrier.
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 lg:grid-cols-2">
          {filtered.map((p) => {
            const Pi = PLATFORM_META[p.platform].icon;
            return (
              <li key={p.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-md ${PLATFORM_META[p.platform].color}`}
                    >
                      <Pi className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-semibold text-ink-700">
                      {PLATFORM_META[p.platform].label}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${STATUS_META[p.status].color}`}
                    >
                      {STATUS_META[p.status].label}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    {p.status !== 'PUBLISHED' && (
                      <>
                        <button
                          type="button"
                          onClick={() => publishNow(p)}
                          className="rounded p-1.5 text-brand-700 hover:bg-brand-50"
                          title="Publier maintenant (via API)"
                        >
                          <Send className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => markPublished(p)}
                          className="rounded p-1.5 text-ink-500 hover:bg-success/10 hover:text-success"
                          title="Marquer comme publié (sans envoyer)"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(p);
                        setShowForm(true);
                      }}
                      className="rounded p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(p)}
                      className="rounded p-1.5 text-ink-400 hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm text-ink-800 line-clamp-6">
                  {p.caption}
                </p>
                {p.linkUrl && (
                  <a
                    href={p.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 truncate text-xs text-brand-700 hover:underline"
                  >
                    <FileText className="h-3 w-3" />
                    {p.linkUrl.replace(/^https?:\/\//, '')}
                  </a>
                )}
                {p.mediaUrls.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-1">
                    {p.mediaUrls.slice(0, 3).map((u, i) => (
                      <img
                        key={i}
                        src={u}
                        alt=""
                        className="aspect-square w-full rounded-md object-cover"
                        loading="lazy"
                      />
                    ))}
                  </div>
                )}
                <div className="mt-3 flex items-center gap-3 text-xs text-ink-500">
                  {p.scheduledAt && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarCheck className="h-3 w-3" />
                      {new Date(p.scheduledAt).toLocaleString('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  )}
                  {p.publishedAt && (
                    <span className="inline-flex items-center gap-1 text-success">
                      <Clock className="h-3 w-3" />
                      Publié le{' '}
                      {new Date(p.publishedAt).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <PostForm
        open={showForm}
        onClose={() => setShowForm(false)}
        post={editing}
        onSaved={() => {
          setShowForm(false);
          flash({ kind: 'success', text: 'Post enregistré.' });
          void load();
        }}
      />
      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting ? deleting.caption.slice(0, 60) + '…' : ''}
      />
    </div>
  );
}

function PostForm({
  open,
  onClose,
  post,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  post: Post | null;
  onSaved: () => void;
}) {
  const [platform, setPlatform] = useState<Platform>('facebook');
  const [caption, setCaption] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [mediaUrlsText, setMediaUrlsText] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setPlatform((post?.platform as Platform) ?? 'facebook');
      setCaption(post?.caption ?? '');
      setLinkUrl(post?.linkUrl ?? '');
      setMediaUrlsText((post?.mediaUrls ?? []).join('\n'));
      setScheduledAt(post?.scheduledAt ? post.scheduledAt.slice(0, 16) : '');
    }
  }, [open, post]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const mediaUrls = mediaUrlsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const body: Record<string, unknown> = {
        caption: caption.trim(),
        mediaUrls,
      };
      if (!post) body.platform = platform;
      body.linkUrl = linkUrl.trim() || (post ? null : undefined);
      body.scheduledAt = scheduledAt ? new Date(scheduledAt).toISOString() : null;
      if (post) {
        await api(`/api/syncrolum/social-posts/${post.id}`, { method: 'PATCH', body });
      } else {
        await api('/api/syncrolum/social-posts', { method: 'POST', body });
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
      title={post ? 'Modifier le post' : 'Nouveau post'}
      maxWidth="lg"
    >
      <form onSubmit={submit} className="space-y-4">
        {!post && (
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Plateforme</label>
            <div className="grid gap-2 sm:grid-cols-3">
              {(Object.keys(PLATFORM_META) as Platform[]).map((p) => {
                const Icon = PLATFORM_META[p].icon;
                const sel = platform === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlatform(p)}
                    className={`flex items-center gap-2 rounded-lg border p-2.5 text-sm transition ${
                      sel
                        ? 'border-brand-500 bg-brand-50/40 text-brand-700'
                        : 'border-ink-200 bg-white text-ink-700 hover:border-ink-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {PLATFORM_META[p].label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Caption</label>
          <textarea
            required
            className="input"
            rows={6}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={5000}
            placeholder="Rédigez votre post ici."
          />
          <p className="mt-1 text-right text-xs text-ink-500">{caption.length} / 5000</p>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">
            URLs d'images (une par ligne, max 10)
          </label>
          <textarea
            className="input font-mono text-xs"
            rows={3}
            value={mediaUrlsText}
            onChange={(e) => setMediaUrlsText(e.target.value)}
            placeholder="https://res.cloudinary.com/.../image.jpg"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Lien (optionnel)</label>
            <input
              type="url"
              className="input"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://exemple.com"
              maxLength={2000}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Programmer pour (optionnel)
            </label>
            <input
              type="datetime-local"
              className="input"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
            />
          </div>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? 'Enregistrement…' : scheduledAt ? 'Programmer' : 'Enregistrer en brouillon'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// -------------------- Connections panel --------------------
type SocialConnection = {
  id: string;
  platform: string;
  accountName: string;
  accountId: string;
  isActive: boolean;
  totalPublished: number;
  totalFailed: number;
  lastPublishAt: string | null;
  lastErrorMessage: string | null;
  expiresAt: string | null;
};
type ProviderCatalogEntry = {
  key: string;
  name: string;
  tagline: string;
  brandColor: string;
  envVars: string[];
  publishHint?: string;
};

function platformIcon(key: string) {
  if (key === 'facebook') return <Facebook className="h-4 w-4" />;
  if (key === 'instagram') return <Instagram className="h-4 w-4" />;
  if (key === 'linkedin') return <Linkedin className="h-4 w-4" />;
  return <Link2 className="h-4 w-4" />;
}

function ConnectionsPanel({ flash }: { flash: (t: Toast) => void }) {
  const [items, setItems] = useState<SocialConnection[]>([]);
  const [catalog, setCatalog] = useState<ProviderCatalogEntry[]>([]);
  const [encryptionConfigured, setEncryptionConfigured] = useState(true);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{
        items: SocialConnection[];
        catalog: ProviderCatalogEntry[];
        encryptionConfigured: boolean;
      }>('/api/syncrolum/social/connections');
      setItems(data.items);
      setCatalog(data.catalog);
      setEncryptionConfigured(data.encryptionConfigured);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
    // Pick up ?connect=success|error from the OAuth callback redirect.
    const url = new URL(window.location.href);
    const connect = url.searchParams.get('connect');
    if (connect === 'success') {
      flash({ kind: 'success', text: 'Compte connecté ✓' });
      url.searchParams.delete('connect');
      url.searchParams.delete('platform');
      url.searchParams.delete('count');
      window.history.replaceState({}, '', url.toString());
    } else if (connect === 'error') {
      const reason = url.searchParams.get('reason') ?? 'erreur inconnue';
      flash({ kind: 'error', text: `Connexion échouée : ${reason}` });
      url.searchParams.delete('connect');
      url.searchParams.delete('reason');
      window.history.replaceState({}, '', url.toString());
    }
  }, [load, flash]);

  async function toggleActive(c: SocialConnection) {
    try {
      await api(`/api/syncrolum/social/connections/${c.id}`, {
        method: 'PATCH',
        body: { isActive: !c.isActive },
      });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Modification impossible.' });
    }
  }

  async function disconnect(c: SocialConnection) {
    if (!window.confirm(`Déconnecter ${c.accountName} ?`)) return;
    try {
      await api(`/api/syncrolum/social/connections/${c.id}`, { method: 'DELETE' });
      flash({ kind: 'success', text: 'Compte déconnecté.' });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Déconnexion impossible.' });
    }
  }

  return (
    <section className="mt-6 rounded-xl border border-ink-200 bg-white p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-ink-900">Comptes connectés</h2>
          <p className="text-xs text-ink-500">
            Branchez vos pages Facebook, comptes Instagram Business ou profil LinkedIn.
          </p>
        </div>
      </div>

      {!encryptionConfigured && (
        <div className="mb-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <strong>Chiffrement non configuré :</strong> définissez{' '}
          <code className="rounded bg-amber-100 px-1">ENCRYPTION_KEY</code> dans vos variables
          d'environnement avant de connecter un compte.
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-8 text-ink-500">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : (
        <>
          {items.length > 0 && (
            <ul className="mb-4 space-y-2">
              {items.map((c) => (
                <li
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink-200 bg-ink-50/40 p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-ink-700">
                      {platformIcon(c.platform)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-900">{c.accountName}</p>
                      <p className="text-xs text-ink-500">
                        {c.platform} · {c.totalPublished} publication
                        {c.totalPublished > 1 ? 's' : ''}
                        {c.totalFailed > 0 && ` · ${c.totalFailed} échecs`}
                        {!c.isActive && ' · désactivé'}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => toggleActive(c)}
                      className="rounded p-1.5 text-ink-500 hover:bg-brand-50 hover:text-brand-700"
                      title={c.isActive ? 'Désactiver' : 'Activer'}
                    >
                      <Power className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => disconnect(c)}
                      className="rounded p-1.5 text-ink-500 hover:bg-danger/10 hover:text-danger"
                      title="Déconnecter"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap gap-2">
            {catalog.map((p) => (
              <a
                key={p.key}
                href={`/api/syncrolum/social/connect/${p.key}/start`}
                className="inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm font-medium text-ink-800 transition hover:border-brand-300 hover:bg-brand-50"
                style={{ borderLeft: `3px solid ${p.brandColor}` }}
              >
                <LogIn className="h-4 w-4" />
                Connecter {p.name}
              </a>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
