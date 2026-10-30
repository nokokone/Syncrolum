'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import {
  ArrowLeft,
  ExternalLink,
  Plus,
  FileText,
  Trash2,
  Save,
  Globe2,
  Loader2,
} from 'lucide-react';

type PageSummary = {
  id: string;
  slug: string;
  title: string;
  isPublished: boolean;
  publishedAt: string | null;
  updatedAt: string;
};

type SiteDetail = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  updatedAt: string;
  pages: PageSummary[];
};

export function SiteDetailClient({ siteId }: { siteId: string }) {
  const [site, setSite] = useState<SiteDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showNewPage, setShowNewPage] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');
  const [creating, setCreating] = useState(false);
  const [deletingPage, setDeletingPage] = useState<PageSummary | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ site: SiteDetail }>(`/api/syncrolum/sites/${siteId}`);
      setSite(data.site);
      setEditName(data.site.name);
      setEditDesc(data.site.description ?? '');
    } finally {
      setLoading(false);
    }
  }, [siteId]);
  useEffect(() => {
    void load();
  }, [load]);

  async function saveSite() {
    if (!site) return;
    setSaving(true);
    try {
      await api(`/api/syncrolum/sites/${siteId}`, {
        method: 'PATCH',
        body: { name: editName, description: editDesc || null },
      });
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish() {
    if (!site) return;
    setSite({ ...site, isPublished: !site.isPublished });
    try {
      await api(`/api/syncrolum/sites/${siteId}`, {
        method: 'PATCH',
        body: { isPublished: !site.isPublished },
      });
      await load();
    } catch {
      void load();
    }
  }

  async function createPage(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      await api(`/api/syncrolum/sites/${siteId}/pages`, {
        method: 'POST',
        body: {
          title: newPageTitle,
          ...(newPageSlug ? { slug: newPageSlug } : {}),
        },
      });
      setShowNewPage(false);
      setNewPageTitle('');
      setNewPageSlug('');
      void load();
    } catch {
      /* silent */
    } finally {
      setCreating(false);
    }
  }

  async function handleDeletePage() {
    if (!deletingPage) return;
    try {
      await api(`/api/syncrolum/sites/${siteId}/pages/${deletingPage.id}`, {
        method: 'DELETE',
      });
      setDeletingPage(null);
      void load();
    } catch {
      /* silent */
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[200px] items-center justify-center text-ink-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }
  if (!site) {
    return (
      <div className="card p-6 text-center text-ink-700">
        Site introuvable.{' '}
        <Link href="/app/sites" className="font-medium text-brand-700 hover:underline">
          Retour à la liste
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/app/sites"
        className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Tous les sites
      </Link>

      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
                <Globe2 className="h-5 w-5" />
              </div>
              <h1 className="text-2xl font-bold text-ink-900">{site.name}</h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  site.isPublished ? 'bg-green-100 text-green-700' : 'bg-ink-100 text-ink-600'
                }`}
              >
                {site.isPublished ? 'En ligne' : 'Brouillon'}
              </span>
            </div>
            <p className="mt-2 text-sm text-ink-500">
              URL publique:{' '}
              <code className="rounded bg-ink-100 px-1.5 py-0.5 text-xs">
                /s/{site.slug}/&lt;page&gt;
              </code>
            </p>
          </div>
          <div className="flex gap-2">
            {site.isPublished && site.pages[0] && (
              <a
                href={`/s/${site.slug}/${site.pages[0].slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                <ExternalLink className="h-4 w-4" />
                Voir en ligne
              </a>
            )}
            <button type="button" onClick={togglePublish} className="btn btn-primary">
              {site.isPublished ? 'Dépublier' : 'Publier le site'}
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Nom du site</label>
            <input
              type="text"
              className="input"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              maxLength={120}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Description</label>
            <input
              type="text"
              className="input"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              maxLength={400}
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button type="button" onClick={saveSite} disabled={saving} className="btn btn-secondary">
            <Save className="h-4 w-4" />
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between border-b border-ink-200 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-ink-900">Pages</h2>
            <p className="mt-1 text-sm text-ink-600">
              Chaque page doit être publiée individuellement pour être accessible publiquement.
            </p>
          </div>
          <button type="button" onClick={() => setShowNewPage(true)} className="btn btn-primary">
            <Plus className="h-4 w-4" />
            Nouvelle page
          </button>
        </div>

        <ul className="divide-y divide-ink-200">
          {site.pages.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/app/sites/${siteId}/pages/${p.id}`}
                  className="flex items-center gap-2 text-sm font-medium text-ink-900 hover:underline"
                >
                  <FileText className="h-4 w-4 text-ink-400" />
                  {p.title}
                </Link>
                <p className="mt-0.5 text-xs text-ink-500">/{p.slug}</p>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  p.isPublished ? 'bg-green-100 text-green-700' : 'bg-ink-100 text-ink-600'
                }`}
              >
                {p.isPublished ? 'Publiée' : 'Brouillon'}
              </span>
              {site.isPublished && p.isPublished && (
                <a
                  href={`/s/${site.slug}/${p.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md p-1 text-ink-400 hover:text-brand-700"
                  aria-label="Voir en ligne"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setDeletingPage(p)}
                className="rounded-md p-1 text-ink-400 hover:text-danger"
                aria-label="Supprimer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <Modal open={showNewPage} onClose={() => setShowNewPage(false)} title="Nouvelle page">
        <form onSubmit={createPage} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Titre</label>
            <input
              required
              type="text"
              className="input"
              value={newPageTitle}
              onChange={(e) => setNewPageTitle(e.target.value)}
              placeholder="À propos"
              maxLength={120}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Slug (optionnel, lettres/chiffres/tirets)
            </label>
            <input
              type="text"
              className="input"
              value={newPageSlug}
              onChange={(e) =>
                setNewPageSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
              }
              placeholder="a-propos"
              maxLength={48}
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowNewPage(false)}
              className="btn btn-secondary flex-1"
            >
              Annuler
            </button>
            <button type="submit" disabled={creating} className="btn btn-primary flex-1">
              {creating ? 'Création…' : 'Créer'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDelete
        open={!!deletingPage}
        onClose={() => setDeletingPage(null)}
        onConfirm={handleDeletePage}
        itemLabel={deletingPage?.title ?? ''}
      />
    </div>
  );
}
