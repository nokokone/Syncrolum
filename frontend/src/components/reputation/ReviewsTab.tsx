'use client';

import { useState } from 'react';
import {
  Star,
  Sparkles,
  Plus,
  Send,
  CheckCircle,
  EyeOff,
  MessageCircle,
  Trash2,
  Search,
  Filter,
  AlertCircle,
  Loader2,
  Check,
} from 'lucide-react';
import { api } from '@/lib/api';

export interface TestimonialItem {
  id: string;
  authorName: string;
  authorRole: string | null;
  rating: number;
  body: string;
  status: 'PENDING' | 'APPROVED' | 'HIDDEN';
  source: 'public' | 'owner';
  responseBody?: string | null;
  respondedAt?: string | null;
  createdAt: string;
}

interface Props {
  items: TestimonialItem[];
  stats: {
    total: number;
    pending: number;
    approved: number;
    hidden: number;
    averageRating: number;
  };
  loading: boolean;
  activeStatusTab: 'PENDING' | 'APPROVED' | 'ALL';
  onStatusTabChange: (s: 'PENDING' | 'APPROVED' | 'ALL') => void;
  ratingFilter: string;
  onRatingFilterChange: (r: string) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onOpenAiSummary: () => void;
  onOpenNewTestimonial: () => void;
  onOpenSendRequest: () => void;
  onOpenReplyModal: (review: TestimonialItem) => void;
  onReload: () => void;
}

export function ReviewsTab({
  items,
  stats,
  loading,
  activeStatusTab,
  onStatusTabChange,
  ratingFilter,
  onRatingFilterChange,
  searchQuery,
  onSearchQueryChange,
  onOpenAiSummary,
  onOpenNewTestimonial,
  onOpenSendRequest,
  onOpenReplyModal,
  onReload,
}: Props) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function handleUpdateStatus(id: string, status: 'APPROVED' | 'HIDDEN' | 'PENDING') {
    setUpdatingId(id);
    try {
      await api(`/api/syncrolum/reputation/reviews/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      onReload();
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer définitivement cet avis ?')) return;
    setUpdatingId(id);
    try {
      await api(`/api/syncrolum/reputation/reviews/${id}`, {
        method: 'DELETE',
      });
      onReload();
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Barre d'actions principale */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
            <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">Avis & Témoignages</h2>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {stats.total} total
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Modérez, publiez et répondez avec assistance IA pour optimiser votre visibilité.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Bouton Résumé IA */}
          <button
            type="button"
            onClick={onOpenAiSummary}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-teal-600" />
            Résumé IA
          </button>

          {/* Bouton Nouveau témoignage manuel */}
          <button
            type="button"
            onClick={onOpenNewTestimonial}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-colors"
          >
            <Plus className="w-4 h-4 text-slate-600" />
            Nouveau témoignage
          </button>

          {/* Bouton Envoyer une demande d'avis */}
          <button
            type="button"
            onClick={onOpenSendRequest}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition-colors"
          >
            <Send className="w-4 h-4" />
            Envoyer une demande d'avis
          </button>
        </div>
      </div>

      {/* Onglets de modération & Filtres */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-3">
        {/* Sous-onglets de statut */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => onStatusTabChange('PENDING')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
              activeStatusTab === 'PENDING'
                ? 'bg-white text-teal-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>À modérer</span>
            {stats.pending > 0 && (
              <span className="w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] flex items-center justify-center font-bold">
                {stats.pending}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onStatusTabChange('APPROVED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
              activeStatusTab === 'APPROVED'
                ? 'bg-white text-teal-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Publiés</span>
            <span className="text-[11px] text-slate-400">({stats.approved})</span>
          </button>

          <button
            type="button"
            onClick={() => onStatusTabChange('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
              activeStatusTab === 'ALL'
                ? 'bg-white text-teal-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Tous</span>
            <span className="text-[11px] text-slate-400">({stats.total})</span>
          </button>
        </div>

        {/* Filtres de notes et recherche */}
        <div className="flex items-center gap-2">
          <div className="relative min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Rechercher dans les avis..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
            />
          </div>

          <select
            value={ratingFilter}
            onChange={(e) => onRatingFilterChange(e.target.value)}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-700"
          >
            <option value="all">Toutes les notes</option>
            <option value="5">5 étoiles ★★★★★</option>
            <option value="4">4 étoiles ★★★★☆</option>
            <option value="3">3 étoiles ★★★☆☆</option>
            <option value="2">2 étoiles ★★☆☆☆</option>
            <option value="1">1 étoile ★☆☆☆☆</option>
          </select>
        </div>
      </div>

      {/* Liste des cartes d'avis */}
      {loading ? (
        <div className="py-20 text-center space-y-2">
          <Loader2 className="w-8 h-8 text-teal-600 animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-500">Chargement des avis...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center space-y-3">
          <Star className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">Aucun avis trouvé dans cette vue</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {activeStatusTab === 'PENDING'
              ? 'Félicitations ! Vous avez traité tous les avis en attente de modération.'
              : 'Commencez à collecter des témoignages ou ajoutez-en un manuellement.'}
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={onOpenNewTestimonial}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              <Plus className="w-3.5 h-3.5" />
              Nouveau témoignage
            </button>
            <button
              type="button"
              onClick={onOpenSendRequest}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              Demander des avis
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((review) => (
            <div
              key={review.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-slate-300 transition-all space-y-3"
            >
              {/* Header carte */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs">
                    {review.authorName.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{review.authorName}</span>
                      {review.authorRole && (
                        <span className="text-xs text-slate-500 font-medium">
                          ({review.authorRole})
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          review.source === 'owner'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-teal-50 text-teal-700 border border-teal-100'
                        }`}
                      >
                        {review.source === 'owner' ? 'Ajout manuel' : 'Collecte en ligne'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {new Date(review.createdAt).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </div>
                  </div>
                </div>

                {/* Étoiles & Statut */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>

                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                      review.status === 'APPROVED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : review.status === 'PENDING'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {review.status === 'APPROVED'
                      ? 'Publié'
                      : review.status === 'PENDING'
                        ? 'À modérer'
                        : 'Masqué'}
                  </span>
                </div>
              </div>

              {/* Contenu */}
              <p className="text-sm text-slate-700 leading-relaxed font-normal whitespace-pre-wrap">
                {review.body}
              </p>

              {/* Bloc Réponse si déjà existante */}
              {review.responseBody && (
                <div className="rounded-xl border-l-4 border-teal-600 bg-teal-50/50 p-3.5 text-xs text-slate-700 space-y-1">
                  <div className="flex items-center justify-between text-teal-900 font-bold">
                    <span>Votre réponse publique :</span>
                    {review.respondedAt && (
                      <span className="text-[10px] font-normal text-slate-500">
                        {new Date(review.respondedAt).toLocaleDateString('fr-FR')}
                      </span>
                    )}
                  </div>
                  <p className="text-slate-700 leading-relaxed">{review.responseBody}</p>
                </div>
              )}

              {/* Barre d'actions d'avis */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  {review.status !== 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => void handleUpdateStatus(review.id, 'APPROVED')}
                      disabled={updatingId === review.id}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      Approuver / Publier
                    </button>
                  )}

                  {review.status === 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => void handleUpdateStatus(review.id, 'HIDDEN')}
                      disabled={updatingId === review.id}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      Masquer du widget
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenReplyModal(review)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-teal-600" />
                    {review.responseBody ? 'Modifier la réponse' : 'Répondre (avec IA)'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDelete(review.id)}
                  disabled={updatingId === review.id}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                  title="Supprimer cet avis"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
