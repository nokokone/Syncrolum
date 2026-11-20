'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { api, ApiError } from '@/lib/api';
import { Loader2, AlertCircle, BookOpen } from 'lucide-react';
import { slugify } from '@/lib/syncrolum/memberships/utils';

interface CreateCourseModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function CreateCourseModal({ open, onClose, onCreated }: CreateCourseModalProps) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [accessType, setAccessType] = useState<'FREE' | 'PAID' | 'TAG_GATED'>('FREE');
  const [priceXof, setPriceXof] = useState<number | ''>(5000);
  const [requiredTag, setRequiredTag] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [isPublished, setIsPublished] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setTitle('');
    setSlug('');
    setDescription('');
    setAccessType('FREE');
    setPriceXof(5000);
    setRequiredTag('');
    setThumbnailUrl('');
    setIsPublished(false);
    setError(null);
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  function handleTitleChange(val: string) {
    setTitle(val);
    if (!slug || slug === slugify(title)) {
      setSlug(slugify(val));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim() || title.trim().length < 3) {
      setError('Le titre doit comporter au moins 3 caractères.');
      return;
    }

    const payload = {
      title: title.trim(),
      slug: slug.trim() || undefined,
      description: description.trim() || undefined,
      accessType,
      priceXof: accessType === 'PAID' ? Number(priceXof) || 0 : 0,
      requiredTag: accessType === 'TAG_GATED' ? requiredTag.trim() || undefined : undefined,
      thumbnailUrl: thumbnailUrl.trim() || undefined,
      isPublished,
    };

    setLoading(true);
    try {
      await api('/api/syncrolum/memberships/courses', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      handleClose();
      onCreated();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message || 'Impossible de créer la formation.');
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Une erreur inattendue est survenue.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Créer une nouvelle formation"
      description="Ajoutez un cursus vidéo pour votre équipe (Plan 48h, formation produits ou coaching payant)."
      maxWidth="lg"
    >
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-ink-800">
            Titre de la formation <span className="text-danger">*</span>
          </label>
          <input
            type="text"
            required
            placeholder="Ex: Plan de Duplication 48h, Maîtrise des Produits..."
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            className="input mt-1 w-full"
            maxLength={120}
            disabled={loading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-ink-800">
            Identifiant d'accès (Slug URL)
          </label>
          <div className="mt-1 flex items-center">
            <span className="rounded-l-md border border-r-0 border-ink-300 bg-ink-50 px-3 py-2 text-xs text-ink-500 font-mono">
              /m/[org]/
            </span>
            <input
              type="text"
              placeholder="plan-48h"
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              className="input rounded-l-none font-mono text-xs w-full"
              maxLength={100}
              disabled={loading}
            />
          </div>
          <p className="mt-1 text-xs text-ink-400">
            Ce slug composera le lien magique WhatsApp envoyé aux filleuls.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-ink-800">
            Description / Objectifs de la formation
          </label>
          <textarea
            rows={2}
            placeholder="Ce que votre filleul va apprendre étape par étape..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input mt-1 w-full resize-none"
            maxLength={2000}
            disabled={loading}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-ink-800">Mode d'accès</label>
            <select
              value={accessType}
              onChange={(e) => setAccessType(e.target.value as 'FREE' | 'PAID' | 'TAG_GATED')}
              className="input mt-1 w-full"
              disabled={loading}
            >
              <option value="FREE">Gratuit (Accessible à tous les filleuls)</option>
              <option value="PAID">Payant en XOF (Bictorys Mobile Money)</option>
              <option value="TAG_GATED">Fermé par Tag MLM (Réservé à certains filleuls)</option>
            </select>
          </div>

          {accessType === 'PAID' && (
            <div>
              <label className="block text-sm font-medium text-ink-800">
                Prix en XOF <span className="text-danger">*</span>
              </label>
              <div className="relative mt-1">
                <input
                  type="number"
                  required
                  min={100}
                  step={100}
                  value={priceXof}
                  onChange={(e) =>
                    setPriceXof(e.target.value === '' ? '' : parseInt(e.target.value, 10))
                  }
                  className="input w-full pr-14 font-semibold"
                  disabled={loading}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-bold text-ink-400">
                  XOF
                </span>
              </div>
            </div>
          )}

          {accessType === 'TAG_GATED' && (
            <div>
              <label className="block text-sm font-medium text-ink-800">
                Tag CRM requis <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Ex: FILLEUL_ACTIF, PACK_PRO..."
                value={requiredTag}
                onChange={(e) => setRequiredTag(e.target.value)}
                className="input mt-1 w-full font-mono text-xs"
                disabled={loading}
              />
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-ink-800">
            URL de la miniature / Image de couverture{' '}
            <span className="text-xs text-ink-400">(optionnel)</span>
          </label>
          <input
            type="url"
            placeholder="https://images.unsplash.com/... ou Cloudinary"
            value={thumbnailUrl}
            onChange={(e) => setThumbnailUrl(e.target.value)}
            className="input mt-1 w-full text-xs"
            disabled={loading}
          />
        </div>

        <div className="flex items-center gap-2 pt-2">
          <input
            type="checkbox"
            id="isPublished"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
            disabled={loading}
          />
          <label htmlFor="isPublished" className="text-sm font-medium text-ink-800">
            Publier immédiatement la formation (visible sur le portail)
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-ink-100">
          <button
            type="button"
            onClick={handleClose}
            className="btn btn-secondary"
            disabled={loading}
          >
            Annuler
          </button>
          <button
            type="submit"
            className="btn btn-primary gap-2 min-w-[150px] justify-center"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Création...</span>
              </>
            ) : (
              <>
                <BookOpen className="h-4 w-4" />
                <span>Créer la formation</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
