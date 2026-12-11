'use client';

import { useState } from 'react';
import { Sparkles, X, Loader2, Wand2, Image as ImageIcon } from 'lucide-react';

interface GenerateAiModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    prompt: string;
    style: 'realistic' | '3d' | 'minimalist' | 'watercolor' | 'corporate' | 'digital-art';
    aspect: '1:1' | '16:9' | '9:16';
  }) => Promise<void>;
  targetFolderName?: string | null | undefined;
}

const STYLES = [
  { id: 'realistic', label: 'Photoréaliste', desc: 'Rendu ultra-détaillé et éclairage studio' },
  { id: 'corporate', label: 'Entreprise & Business', desc: 'Professionnels, bureaux et réunions' },
  { id: '3d', label: 'Rendu 3D Moderne', desc: 'Textures lisses style Cinema4D / Octane' },
  { id: 'minimalist', label: 'Minimaliste', desc: 'Compositions épurées et design contemporain' },
  { id: 'digital-art', label: 'Art Digital', desc: 'Illustrations graphiques percutantes' },
  { id: 'watercolor', label: 'Aquarelle', desc: 'Touche artistique douce et pastel' },
] as const;

const FORMATS = [
  { id: '1:1', label: '1:1 Carré', desc: 'Réseaux, avatar, logos' },
  { id: '16:9', label: '16:9 Paysage', desc: 'Bannières web, héros de site' },
  { id: '9:16', label: '9:16 Portrait', desc: 'Stories, Reels, mobile' },
] as const;

export function GenerateAiModal({
  isOpen,
  onClose,
  onSubmit,
  targetFolderName,
}: GenerateAiModalProps) {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState<
    'realistic' | '3d' | 'minimalist' | 'watercolor' | 'corporate' | 'digital-art'
  >('realistic');
  const [aspect, setAspect] = useState<'1:1' | '16:9' | '9:16'>('16:9');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) {
      setError('Veuillez décrire l’image que vous souhaitez concevoir.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await onSubmit({ prompt: prompt.trim(), style, aspect });
      setPrompt('');
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de la génération par l’IA');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Générer une image par IA</h2>
              {targetFolderName && (
                <p className="text-xs text-slate-500">Destination : {targetFolderName}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleGenerate} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Description de l&apos;image (Prompt) *
            </label>
            <textarea
              rows={3}
              autoFocus
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Ex : Un entrepreneur dynamique présentant un tableau de bord analytique sur un écran tactile géant, couleurs vert émeraude et blanc, éclairage soigné..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm text-slate-800 placeholder-slate-400 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20"
            />
            {error && <p className="mt-1 text-xs text-red-600 font-medium">{error}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Format d&apos;image
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setAspect(f.id)}
                  className={`flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition-all ${
                    aspect === f.id
                      ? 'border-teal-600 bg-teal-50/50 text-teal-900 ring-2 ring-teal-600/20'
                      : 'border-slate-200 bg-slate-50/30 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="text-xs font-semibold">{f.label}</span>
                  <span className="text-[10px] text-slate-500 mt-0.5">{f.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Style visuel
            </label>
            <div className="grid grid-cols-2 gap-2">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStyle(s.id)}
                  className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all ${
                    style === s.id
                      ? 'border-teal-600 bg-teal-50/50 text-teal-900 ring-1 ring-teal-600/30'
                      : 'border-slate-200 bg-slate-50/30 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      style === s.id
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {style === s.id && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </div>
                  <div>
                    <p className="text-xs font-semibold">{s.label}</p>
                    <p className="text-[10px] text-slate-500">{s.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-teal-700 transition-colors disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Génération en cours...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Générer l&apos;image</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
