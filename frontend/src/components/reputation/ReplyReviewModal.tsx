'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { api } from '@/lib/api';
import { Star, Sparkles, Send, AlertCircle, Loader2 } from 'lucide-react';

interface ReviewItem {
  id: string;
  authorName: string;
  authorRole: string | null;
  rating: number;
  body: string;
  responseBody?: string | null;
}

interface Props {
  review: ReviewItem | null;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ReplyReviewModal({ review, open, onClose, onSuccess }: Props) {
  const [response, setResponse] = useState(review?.responseBody || '');
  const [loading, setLoading] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!review) return null;

  async function handleGenerateAi() {
    setAiGenerating(true);
    setError(null);
    try {
      const res = await api<{ ok: boolean; suggestedReply: string }>(
        `/api/syncrolum/reputation/reviews/${review?.id}/ai-reply`,
        { method: 'POST' },
      );
      if (res?.suggestedReply) {
        setResponse(res.suggestedReply);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Erreur lors de la génération de la réponse IA',
      );
    } finally {
      setAiGenerating(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api(`/api/syncrolum/reputation/reviews/${review?.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          responseBody: response.trim() || null,
        }),
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Erreur lors de l’enregistrement de la réponse',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Répondre à l'avis client" maxWidth="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Rappel de l'avis client */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold text-sm text-slate-900">{review.authorName}</span>
              {review.authorRole && (
                <span className="text-xs text-slate-500 ml-1.5">({review.authorRole})</span>
              )}
            </div>
            <div className="flex items-center gap-0.5 text-amber-500">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`w-3.5 h-3.5 ${
                    i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                  }`}
                />
              ))}
            </div>
          </div>
          <p className="text-xs text-slate-700 italic">"{review.body}"</p>
        </div>

        {/* Champ de réponse */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Votre réponse publique
            </label>
            <button
              type="button"
              onClick={() => void handleGenerateAi()}
              disabled={aiGenerating}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 transition-colors disabled:opacity-50"
            >
              {aiGenerating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Génération...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                  Générer une réponse IA
                </>
              )}
            </button>
          </div>
          <textarea
            required
            rows={5}
            value={response}
            onChange={(e) => setResponse(e.target.value)}
            placeholder="Rédigez votre réponse bienveillante ou cliquez sur Générer une réponse IA..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition-colors disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Publication...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Publier la réponse
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
