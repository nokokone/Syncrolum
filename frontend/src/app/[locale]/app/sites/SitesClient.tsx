'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import {
  Globe2,
  Plus,
  Trash2,
  ExternalLink,
  FileText,
  Briefcase,
  Store,
  Utensils,
  GraduationCap,
  Palette,
  Rocket,
} from 'lucide-react';
import { SITE_TEMPLATES } from '@/lib/syncrolum/site-templates';

const TEMPLATE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  briefcase: Briefcase,
  storefront: Store,
  utensils: Utensils,
  'graduation-cap': GraduationCap,
  palette: Palette,
  rocket: Rocket,
};

type SiteItem = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  updatedAt: string;
  _count: { pages: number };
};

export function SitesClient() {
  const [items, setItems] = useState<SiteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [templateId, setTemplateId] = useState<string>('blank');
  const [deleting, setDeleting] = useState<SiteItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: SiteItem[] }>('/api/syncrolum/sites');
      setItems(data.items);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      await api('/api/syncrolum/sites', {
        method: 'POST',
        body: {
          name,
          ...(description ? { description } : {}),
          ...(templateId && templateId !== 'blank' ? { templateId } : {}),
        },
      });
      setShowNew(false);
      setName('');
      setDescription('');
      setTemplateId('blank');
      void load();
    } catch {
      setError('Impossible de créer le site. Réessayez.');
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/sites/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      void load();
    } catch {
      /* silent */
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
              <Globe2 className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-ink-900">Sites & Landing Pages</h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-ink-600">
            Vos pages publiques, hébergées sur{' '}
            <code className="rounded bg-ink-100 px-1.5 py-0.5 text-xs">
              syncrolum.com/s/&lt;slug&gt;
            </code>
            . Chaque formulaire se connecte à votre CRM.
          </p>
        </div>
        <button type="button" onClick={() => setShowNew(true)} className="btn btn-primary">
          <Plus className="h-4 w-4" />
          Nouveau site
        </button>
      </div>

      {loading ? (
        <div className="mt-8 text-center text-sm text-ink-500">Chargement…</div>
      ) : items.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-ink-300 bg-ink-50 p-10 text-center">
          <Globe2 className="mx-auto h-10 w-10 text-ink-400" />
          <p className="mt-4 text-sm font-medium text-ink-900">Aucun site pour l'instant</p>
          <p className="mt-1 text-sm text-ink-600">Créez votre premier site en 2 clics.</p>
          <button
            type="button"
            onClick={() => setShowNew(true)}
            className="btn btn-primary mt-4 inline-flex"
          >
            <Plus className="h-4 w-4" />
            Créer un site
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((s) => (
            <div key={s.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/app/sites/${s.id}`}
                    className="truncate text-lg font-semibold text-ink-900 hover:underline"
                  >
                    {s.name}
                  </Link>
                  <p className="mt-1 truncate text-xs text-ink-500">/s/{s.slug}</p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    s.isPublished ? 'bg-green-100 text-green-700' : 'bg-ink-100 text-ink-600'
                  }`}
                >
                  {s.isPublished ? 'En ligne' : 'Brouillon'}
                </span>
              </div>
              {s.description && (
                <p className="mt-3 line-clamp-2 text-sm text-ink-600">{s.description}</p>
              )}
              <div className="mt-4 flex items-center justify-between text-xs text-ink-500">
                <span className="inline-flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5" />
                  {s._count.pages} page{s._count.pages > 1 ? 's' : ''}
                </span>
                <div className="flex items-center gap-3">
                  {s.isPublished && (
                    <a
                      href={`/s/${s.slug}/accueil`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-brand-700"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Voir
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleting(s)}
                    className="text-ink-400 hover:text-danger"
                    aria-label="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showNew} onClose={() => setShowNew(false)} title="Nouveau site" maxWidth="xl">
        <form onSubmit={handleCreate} className="space-y-5">
          <div>
            <p className="mb-2 text-sm font-medium text-ink-800">Partir d'un modèle</p>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {SITE_TEMPLATES.map((t) => {
                const Icon = TEMPLATE_ICONS[t.icon] ?? Rocket;
                const selected = templateId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTemplateId(t.id)}
                    className={`flex gap-3 rounded-lg border p-3 text-left transition ${
                      selected
                        ? 'border-brand-500 bg-brand-50/40 ring-2 ring-brand-500/20'
                        : 'border-ink-200 bg-white hover:border-ink-300'
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${
                        selected ? 'bg-brand-500 text-white' : 'bg-ink-100 text-ink-700'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink-900">{t.name}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-ink-600">{t.tagline}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 border-t border-ink-200 pt-5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">Nom du site</label>
              <input
                required
                type="text"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Mon site"
                maxLength={120}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">
                Description (optionnel)
              </label>
              <input
                type="text"
                className="input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mini-site de prise de rendez-vous"
                maxLength={400}
              />
            </div>
          </div>

          {error && (
            <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
          )}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="btn btn-secondary flex-1"
            >
              Annuler
            </button>
            <button type="submit" disabled={creating} className="btn btn-primary flex-1">
              {creating ? 'Création…' : 'Créer le site'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.name ?? ''}
      />
    </div>
  );
}
