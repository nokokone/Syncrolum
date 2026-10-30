'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import {
  Package,
  Plus,
  Trash2,
  Download,
  Upload,
  Loader2,
  AlertCircle,
  CheckCircle2,
  FileJson,
  Calendar,
} from 'lucide-react';

type Snapshot = {
  id: string;
  name: string;
  description: string | null;
  sizeBytes: number;
  itemCount: number;
  createdAt: string;
};

type Counts = {
  pipelines: number;
  customFields: number;
  forms: number;
  snippets: number;
  triggerLinks: number;
  automations: number;
  sites: number;
  sitePages: number;
  bookingSettings: number;
  skipped: number;
};

type Toast = { kind: 'success' | 'error'; text: string } | null;

function humanSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function SnapshotsClient() {
  const [items, setItems] = useState<Snapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [showExport, setShowExport] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [deleting, setDeleting] = useState<Snapshot | null>(null);
  const [toast, setToast] = useState<Toast>(null);

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 5000);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: Snapshot[] }>('/api/syncrolum/snapshots');
      setItems(data.items);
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
      await api(`/api/syncrolum/snapshots/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      flash({ kind: 'success', text: 'Snapshot supprimé.' });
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
              <Package className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-ink-900">Snapshots</h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-ink-600">
            Capturez une configuration complète (pipelines, formulaires, automatisations, sites,
            snippets, trigger links, paramètres de prise de rendez-vous) et réappliquez-la à cette
            organisation ou à une autre. <strong>Pas de données utilisateur</strong> (contacts,
            deals, soumissions) — ce sont des modèles réutilisables.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setShowImport(true)} className="btn btn-secondary">
            <Upload className="h-4 w-4" />
            Importer
          </button>
          <button type="button" onClick={() => setShowExport(true)} className="btn btn-primary">
            <Plus className="h-4 w-4" />
            Nouveau snapshot
          </button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className={`mt-5 flex items-start gap-2 rounded-md px-3 py-2 text-sm ${
            toast.kind === 'success' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
          }`}
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {loading ? (
        <div className="mt-10 flex items-center justify-center text-ink-500">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-ink-300 bg-ink-50 p-10 text-center">
          <Package className="mx-auto h-10 w-10 text-ink-400" />
          <p className="mt-4 text-sm font-medium text-ink-900">Aucun snapshot</p>
          <p className="mt-1 text-sm text-ink-600">
            Créez-en un pour sauvegarder la configuration actuelle de votre organisation.
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {items.map((s) => (
            <li key={s.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    <FileJson className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink-900">{s.name}</p>
                    {s.description && (
                      <p className="mt-0.5 text-xs text-ink-500">{s.description}</p>
                    )}
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-ink-500">
                      <Calendar className="h-3 w-3" />
                      {new Date(s.createdAt).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                      {' · '}
                      {s.itemCount} éléments · {humanSize(s.sizeBytes)}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <a
                    href={`/api/syncrolum/snapshots/${s.id}/download`}
                    className="rounded p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                    title="Télécharger le JSON"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setDeleting(s)}
                    className="rounded p-1.5 text-ink-400 hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ExportModal
        open={showExport}
        onClose={() => setShowExport(false)}
        onDone={() => {
          setShowExport(false);
          flash({ kind: 'success', text: 'Snapshot créé.' });
          void load();
        }}
        onFail={(msg) => flash({ kind: 'error', text: msg })}
      />
      <ImportModal
        open={showImport}
        onClose={() => setShowImport(false)}
        onDone={(summary) => {
          setShowImport(false);
          flash({ kind: 'success', text: summary });
          void load();
        }}
        onFail={(msg) => flash({ kind: 'error', text: msg })}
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

function ExportModal({
  open,
  onClose,
  onDone,
  onFail,
}: {
  open: boolean;
  onClose: () => void;
  onDone: () => void;
  onFail: (msg: string) => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      const today = new Date().toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      setName(`Snapshot ${today}`);
      setDescription('');
    }
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/api/syncrolum/snapshots', {
        method: 'POST',
        body: {
          name: name.trim(),
          ...(description.trim() ? { description: description.trim() } : {}),
        },
      });
      onDone();
    } catch {
      onFail('Création impossible. Vérifiez votre connexion ou réessayez.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Nouveau snapshot">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-ink-700">
          Le snapshot capture toute votre configuration actuelle. Vous pourrez le télécharger ou le
          réimporter dans une autre organisation.
        </p>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Nom</label>
          <input
            required
            type="text"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">
            Description (optionnel)
          </label>
          <textarea
            className="input"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={400}
            placeholder="Config stable avant modifications majeures."
          />
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Package className="h-4 w-4" />
            )}
            Créer
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ImportModal({
  open,
  onClose,
  onDone,
  onFail,
}: {
  open: boolean;
  onClose: () => void;
  onDone: (summary: string) => void;
  onFail: (msg: string) => void;
}) {
  const [saveCopy, setSaveCopy] = useState(true);
  const [uploading, setUploading] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const text = await file.text();
      let content: unknown;
      try {
        content = JSON.parse(text);
      } catch {
        onFail('Fichier JSON invalide.');
        setUploading(false);
        return;
      }
      const res = await api<{ counts: Counts }>('/api/syncrolum/snapshots/import', {
        method: 'POST',
        body: {
          content,
          saveAsSnapshot: saveCopy,
          name: `Import de ${file.name.replace(/\.json$/i, '').slice(0, 80)}`,
        },
      });
      const c = res.counts;
      const total =
        c.pipelines +
        c.customFields +
        c.forms +
        c.snippets +
        c.triggerLinks +
        c.automations +
        c.sites +
        c.sitePages +
        c.bookingSettings;
      onDone(`Import terminé : ${total} éléments créés (${c.skipped} ignorés car déjà présents).`);
    } catch (err) {
      let msg = 'Import impossible.';
      if (err instanceof ApiError) {
        if (err.code === 'UNSUPPORTED_SNAPSHOT_VERSION') {
          msg = 'Version de snapshot non supportée. Fichier trop ancien ou trop récent.';
        } else if (err.code === 'VALIDATION_FAILED') {
          msg = 'Format du fichier invalide.';
        } else if (err.code === 'IMPORT_FAILED') {
          msg = "Erreur pendant l'import. Aucune donnée créée (rollback).";
        }
      }
      onFail(msg);
    } finally {
      setUploading(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Importer un snapshot" maxWidth="lg">
      <div className="space-y-4">
        <p className="text-sm text-ink-700">
          Chargez un fichier <code>.json</code> généré par Syncrolum (via le bouton Télécharger d'un
          snapshot existant). Les éléments avec un slug déjà utilisé seront ignorés.
        </p>
        <label className="flex items-center gap-2 text-sm text-ink-700">
          <input
            type="checkbox"
            checked={saveCopy}
            onChange={(e) => setSaveCopy(e.target.checked)}
          />
          Sauvegarder aussi comme snapshot (vous pourrez le re-télécharger)
        </label>
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-ink-300 bg-ink-50 p-6 text-sm text-ink-700 hover:border-brand-500 hover:text-brand-700">
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Import en cours…
            </>
          ) : (
            <>
              <Upload className="h-5 w-5" />
              Choisir un fichier JSON
            </>
          )}
          <input
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleFile}
            disabled={uploading}
          />
        </label>
        <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
          ⚠️ L'import est additif. Il n'écrase pas vos données existantes mais crée de nouveaux
          pipelines/sites/forms. Un snapshot n'inclut jamais de contacts, deals ou soumissions.
        </p>
      </div>
    </Modal>
  );
}
