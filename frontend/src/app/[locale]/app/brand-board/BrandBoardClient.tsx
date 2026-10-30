'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import {
  Palette,
  Save,
  Loader2,
  Type as TypeIcon,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

type Board = {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  neutralDark: string;
  neutralLight: string;
  headingFont: string;
  bodyFont: string;
  logoLightUrl: string | null;
  logoDarkUrl: string | null;
  faviconUrl: string | null;
  tagline: string | null;
};

const DEFAULT_BOARD: Board = {
  primaryColor: '#0e7490',
  secondaryColor: '#0891b2',
  accentColor: '#f59e0b',
  neutralDark: '#0f172a',
  neutralLight: '#f8fafc',
  headingFont: 'Inter',
  bodyFont: 'Inter',
  logoLightUrl: null,
  logoDarkUrl: null,
  faviconUrl: null,
  tagline: null,
};

const FONT_OPTIONS = [
  'Inter',
  'Roboto',
  'Open Sans',
  'Lato',
  'Montserrat',
  'Poppins',
  'Playfair Display',
  'Merriweather',
  'DM Sans',
  'Space Grotesk',
];

type Toast = { kind: 'success' | 'error'; text: string } | null;

export function BrandBoardClient() {
  const [draft, setDraft] = useState<Board>(DEFAULT_BOARD);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<Toast>(null);

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ board: Board | null }>('/api/syncrolum/brand-board');
      if (data.board) setDraft(data.board);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    setSaving(true);
    try {
      await api('/api/syncrolum/brand-board', {
        method: 'PUT',
        body: draft,
      });
      flash({ kind: 'success', text: 'Brand board enregistré.' });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Enregistrement impossible.' });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[200px] items-center justify-center p-8 text-ink-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
              <Palette className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-ink-900">Brand Board</h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-ink-600">
            La charte de votre organisation : palette, typographies, logos. Appliquée
            automatiquement aux futurs blocs de sites, templates d'emails et exports PDF.
          </p>
        </div>
        <button type="button" onClick={save} disabled={saving} className="btn btn-primary">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Enregistrer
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

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-900">
            <Palette className="h-4 w-4 text-ink-400" />
            Palette
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {(
              [
                ['primaryColor', 'Primaire'],
                ['secondaryColor', 'Secondaire'],
                ['accentColor', 'Accent'],
                ['neutralDark', 'Neutre foncé'],
                ['neutralLight', 'Neutre clair'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="mb-1 block text-sm font-medium text-ink-800">{label}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    className="h-10 w-14 cursor-pointer rounded-md border border-ink-200"
                    value={draft[key]}
                    onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                  />
                  <input
                    type="text"
                    className="input flex-1 font-mono text-xs uppercase"
                    value={draft[key]}
                    onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                    maxLength={7}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-900">
            <TypeIcon className="h-4 w-4 text-ink-400" />
            Typographie
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">Titres</label>
              <select
                className="input"
                value={draft.headingFont}
                onChange={(e) => setDraft((d) => ({ ...d, headingFont: e.target.value }))}
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">Corps de texte</label>
              <select
                className="input"
                value={draft.bodyFont}
                onChange={(e) => setDraft((d) => ({ ...d, bodyFont: e.target.value }))}
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-ink-800">
                Baseline / tagline
              </label>
              <input
                type="text"
                className="input"
                value={draft.tagline ?? ''}
                onChange={(e) => setDraft((d) => ({ ...d, tagline: e.target.value || null }))}
                maxLength={200}
                placeholder="Pour les équipes qui font bouger les choses"
              />
            </div>
          </div>
        </section>

        <section className="card p-6 lg:col-span-2">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-900">
            <ImageIcon className="h-4 w-4 text-ink-400" />
            Assets visuels (URLs Cloudinary)
          </h2>
          <p className="mt-1 text-sm text-ink-600">
            Uploadez vos logos dans{' '}
            <a href="/app/media" className="font-medium text-brand-700 hover:underline">
              Média
            </a>{' '}
            puis copiez-collez leur URL ici.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {(
              [
                ['logoLightUrl', 'Logo (fond clair)'],
                ['logoDarkUrl', 'Logo (fond foncé)'],
                ['faviconUrl', 'Favicon'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="mb-1 block text-sm font-medium text-ink-800">{label}</label>
                <input
                  type="url"
                  className="input"
                  value={draft[key] ?? ''}
                  onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value || null }))}
                  placeholder="https://res.cloudinary.com/..."
                  maxLength={2000}
                />
                {draft[key] && (
                  <div className="mt-2 flex h-24 items-center justify-center overflow-hidden rounded-md border border-ink-200 bg-ink-50">
                    <img
                      src={draft[key] ?? ''}
                      alt=""
                      className="max-h-full max-w-full object-contain"
                      loading="lazy"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="card p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold text-ink-900">Aperçu</h2>
          <div
            className="mt-4 rounded-lg p-6"
            style={{
              background: draft.neutralLight,
              color: draft.neutralDark,
            }}
          >
            <h3
              className="text-3xl font-bold"
              style={{ color: draft.primaryColor, fontFamily: `${draft.headingFont}, sans-serif` }}
            >
              {draft.tagline || 'Votre marque, votre style'}
            </h3>
            <p className="mt-3" style={{ fontFamily: `${draft.bodyFont}, sans-serif` }}>
              Voici à quoi ressemblera votre palette appliquée à vos sites et emails. Les boutons
              principaux utilisent la couleur primaire, les accents soulignent les appels à l'action
              secondaires.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                className="rounded-lg px-4 py-2 text-sm font-semibold text-white"
                style={{ background: draft.primaryColor }}
              >
                Bouton primaire
              </button>
              <button
                type="button"
                className="rounded-lg px-4 py-2 text-sm font-semibold text-white"
                style={{ background: draft.secondaryColor }}
              >
                Secondaire
              </button>
              <button
                type="button"
                className="rounded-lg px-4 py-2 text-sm font-semibold"
                style={{ background: draft.accentColor, color: draft.neutralDark }}
              >
                Accent
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
