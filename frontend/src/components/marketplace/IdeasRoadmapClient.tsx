'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Lightbulb,
  ThumbsUp,
  MessageSquare,
  Search,
  Filter,
  Plus,
  ArrowUp,
  CheckCircle2,
  Clock,
  Sparkles,
  Loader2,
  Layers,
  Calendar,
  Zap,
  Users,
  Star,
  CreditCard,
  Smartphone,
  ChevronDown,
  ArrowLeft,
  AlertCircle,
  TrendingUp,
} from 'lucide-react';

interface Board {
  id: string;
  key: string;
  name: string;
  description: string | null;
  icon: string | null;
  postsCount: number;
}

interface IdeaPostItem {
  id: string;
  boardKey: string;
  title: string;
  details: string;
  status: 'UNDER_REVIEW' | 'PLANNED' | 'IN_PROGRESS' | 'COMPLETE';
  votesCount: number;
  commentsCount: number;
  createdAt: string;
  board?: Board;
  userVoted?: boolean;
}

export function IdeasRoadmapClient({ locale }: { locale: string }) {
  const [activeNav, setActiveNav] = useState<'ROADMAP' | 'FEEDBACK' | 'CHANGELOG'>('ROADMAP');
  const [selectedBoardKey, setSelectedBoardKey] = useState<string | null>(null);
  const [sort, setSort] = useState<'TRENDING' | 'NEWEST' | 'TOP'>('TRENDING');
  const [search, setSearch] = useState('');

  const [boards, setBoards] = useState<Board[]>([]);
  const [posts, setPosts] = useState<IdeaPostItem[]>([]);
  const [roadmapKanban, setRoadmapKanban] = useState<{
    PLANNED: IdeaPostItem[];
    IN_PROGRESS: IdeaPostItem[];
    COMPLETE: IdeaPostItem[];
  }>({
    PLANNED: [],
    IN_PROGRESS: [],
    COMPLETE: [],
  });

  const [loading, setLoading] = useState(true);

  // Form states for Create Idea
  const [newTitle, setNewTitle] = useState('');
  const [newDetails, setNewDetails] = useState('');
  const [creating, setCreating] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchIdeas();
  }, [selectedBoardKey, sort, search]);

  const fetchIdeas = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ sort });
      if (selectedBoardKey) params.set('boardKey', selectedBoardKey);

      const res = await fetch(`/api/syncrolum/ideas?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setBoards(json.boards || []);
        setPosts(json.posts || []);
        if (json.roadmapKanban) {
          setRoadmapKanban(json.roadmapKanban);
        }
      }
    } catch (err) {
      console.error('Failed to load ideas:', err);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleToggleVote = async (postId: string) => {
    try {
      const res = await fetch(`/api/syncrolum/ideas/${postId}/vote`, {
        method: 'POST',
      });
      if (res.ok) {
        const json = await res.json();
        // Update local posts
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, votesCount: json.votesCount, userVoted: json.voted }
              : p,
          ),
        );
        // Update roadmap columns
        setRoadmapKanban((prev) => ({
          PLANNED: prev.PLANNED.map((p) =>
            p.id === postId ? { ...p, votesCount: json.votesCount, userVoted: json.voted } : p,
          ),
          IN_PROGRESS: prev.IN_PROGRESS.map((p) =>
            p.id === postId ? { ...p, votesCount: json.votesCount, userVoted: json.voted } : p,
          ),
          COMPLETE: prev.COMPLETE.map((p) =>
            p.id === postId ? { ...p, votesCount: json.votesCount, userVoted: json.voted } : p,
          ),
        }));

        showToast(json.voted ? 'Vote enregistré !' : 'Vote retiré.');
      }
    } catch (err) {
      console.error('Failed to toggle vote:', err);
    }
  };

  const handleCreateIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    const boardKeyToUse = selectedBoardKey || (boards[0]?.key ?? 'crm');

    if (!newTitle.trim() || !newDetails.trim()) {
      setErrorMessage('Titre et détails requis.');
      return;
    }

    try {
      setCreating(true);
      setErrorMessage(null);

      const res = await fetch('/api/syncrolum/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boardKey: boardKeyToUse,
          title: newTitle,
          details: newDetails,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Erreur lors de la création de la suggestion.');
      }

      showToast('Votre suggestion a été soumise avec succès !');
      setNewTitle('');
      setNewDetails('');
      fetchIdeas();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erreur de soumission.');
    } finally {
      setCreating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'UNDER_REVIEW':
        return (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
            En revue
          </span>
        );
      case 'PLANNED':
        return (
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
            Planifié
          </span>
        );
      case 'IN_PROGRESS':
        return (
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
            En cours
          </span>
        );
      case 'COMPLETE':
        return (
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
            Terminé
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 font-sans space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900 shadow-xl transition animate-in fade-in slide-in-from-bottom-5">
          <CheckCircle2 className="h-5 w-5 text-teal-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header & Navigation */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 ring-1 ring-inset ring-teal-600/20">
              Co-création Produit
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-medium text-slate-500">Communauté & Évolution</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Idées & Roadmap Publique
          </h1>
        </div>

        {/* Top Navbar */}
        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setActiveNav('ROADMAP');
              setSelectedBoardKey(null);
            }}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              activeNav === 'ROADMAP'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Roadmap
          </button>
          <button
            type="button"
            onClick={() => setActiveNav('FEEDBACK')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              activeNav === 'FEEDBACK'
                ? 'bg-white text-teal-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Feedback ▾
          </button>
          <button
            type="button"
            onClick={() => setActiveNav('CHANGELOG')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              activeNav === 'CHANGELOG'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Changelog
          </button>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. ROADMAP VIEW (KANBAN 3 COLUMNS) */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeNav === 'ROADMAP' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Découvrez les fonctionnalités planifiées, en développement actif et récemment déployées.
            </p>
            <button
              type="button"
              onClick={() => setActiveNav('FEEDBACK')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-700 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              Proposer une idée
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Column 1: PLANNED */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Planifié
                  </h3>
                </div>
                <span className="rounded-full bg-blue-100 px-2 py-0.2 text-[10px] font-bold text-blue-800">
                  {roadmapKanban.PLANNED.length}
                </span>
              </div>

              <div className="space-y-3">
                {roadmapKanban.PLANNED.map((post) => (
                  <div
                    key={post.id}
                    className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs hover:border-teal-300 transition flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase text-teal-700">
                        {post.board?.name || post.boardKey}
                      </span>
                      <h4 className="mt-1 text-xs font-bold text-slate-900 leading-snug">
                        {post.title}
                      </h4>
                      <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">
                        {post.details}
                      </p>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => handleToggleVote(post.id)}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold transition ${
                          post.userVoted
                            ? 'bg-teal-600 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        <ArrowUp className="h-3 w-3" />
                        <span>{post.votesCount}</span>
                      </button>

                      <span className="text-[10px] text-slate-400">
                        {new Date(post.createdAt).toLocaleDateString(locale)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Column 2: IN_PROGRESS */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/20 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-amber-200 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                    En cours
                  </h3>
                </div>
                <span className="rounded-full bg-amber-100 px-2 py-0.2 text-[10px] font-bold text-amber-900">
                  {roadmapKanban.IN_PROGRESS.length}
                </span>
              </div>

              <div className="space-y-3">
                {roadmapKanban.IN_PROGRESS.map((post) => (
                  <div
                    key={post.id}
                    className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs hover:border-teal-300 transition flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase text-teal-700">
                        {post.board?.name || post.boardKey}
                      </span>
                      <h4 className="mt-1 text-xs font-bold text-slate-900 leading-snug">
                        {post.title}
                      </h4>
                      <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">
                        {post.details}
                      </p>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => handleToggleVote(post.id)}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold transition ${
                          post.userVoted
                            ? 'bg-teal-600 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        <ArrowUp className="h-3 w-3" />
                        <span>{post.votesCount}</span>
                      </button>

                      <span className="text-[10px] text-slate-400">
                        {new Date(post.createdAt).toLocaleDateString(locale)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Column 3: COMPLETE */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/20 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-emerald-200 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                    Terminé & Déployé
                  </h3>
                </div>
                <span className="rounded-full bg-emerald-100 px-2 py-0.2 text-[10px] font-bold text-emerald-900">
                  {roadmapKanban.COMPLETE.length}
                </span>
              </div>

              <div className="space-y-3">
                {roadmapKanban.COMPLETE.map((post) => (
                  <div
                    key={post.id}
                    className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs hover:border-emerald-300 transition flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase text-emerald-700">
                        {post.board?.name || post.boardKey}
                      </span>
                      <h4 className="mt-1 text-xs font-bold text-slate-900 leading-snug">
                        {post.title}
                      </h4>
                      <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">
                        {post.details}
                      </p>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> En production
                      </span>

                      <button
                        type="button"
                        onClick={() => handleToggleVote(post.id)}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold transition ${
                          post.userVoted
                            ? 'bg-teal-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <ArrowUp className="h-3 w-3" />
                        <span>{post.votesCount}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 2. FEEDBACK & BOARDS VIEW */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeNav === 'FEEDBACK' && (
        <div className="space-y-6">
          {/* Boards Grid if no specific board is selected */}
          {!selectedBoardKey ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Tableaux de suggestions par module
                </h2>
                <p className="text-xs text-slate-500">
                  Sélectionnez un tableau thématique pour consulter les avis et soumettre une idée.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {boards.map((b) => (
                  <div
                    key={b.key}
                    onClick={() => setSelectedBoardKey(b.key)}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-400 hover:shadow-md flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 font-bold">
                          <Lightbulb className="h-5 w-5" />
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                          {b.postsCount} idée{b.postsCount > 1 ? 's' : ''}
                        </span>
                      </div>

                      <h3 className="mt-3.5 text-sm font-bold text-slate-900">{b.name}</h3>
                      <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                        {b.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-teal-700">
                      <span>Explorer les idées</span>
                      <span>→</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Selected Board Detailed View */
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelectedBoardKey(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Tous les tableaux
                </button>

                <div className="flex items-center gap-2">
                  {['TRENDING', 'NEWEST', 'TOP'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSort(s as any)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        sort === s
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {s === 'TRENDING' ? 'Tendances' : s === 'NEWEST' ? 'Plus récents' : 'Top votes'}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2-Column Layout: Form (Left) + Posts List (Right) */}
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Form Column (4 Cols) */}
                <div className="lg:col-span-4">
                  <div className="sticky top-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Créer une suggestion
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Partagez votre idée d'amélioration pour la communauté.
                      </p>
                    </div>

                    {errorMessage && (
                      <div className="flex items-center gap-2 rounded-lg bg-red-50 p-2.5 text-xs text-red-700 border border-red-200">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{errorMessage}</span>
                      </div>
                    )}

                    <form onSubmit={handleCreateIdea} className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Titre court *
                        </label>
                        <input
                          type="text"
                          required
                          value={newTitle}
                          onChange={(e) => setNewTitle(e.target.value)}
                          placeholder="Ex: Export CSV des leads WhatsApp"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Détails & Cas d'usage *
                        </label>
                        <textarea
                          rows={4}
                          required
                          value={newDetails}
                          onChange={(e) => setNewDetails(e.target.value)}
                          placeholder="Expliquez en quoi cette fonctionnalité aiderait votre activité..."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={creating}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-600 py-2 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50 transition"
                      >
                        {creating ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Création...
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            CRÉER LA SUGGESTION
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                </div>

                {/* Posts List Column (8 Cols) */}
                <div className="lg:col-span-8 space-y-3">
                  {posts.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
                      Aucune suggestion pour l'instant dans ce tableau. Soyez le premier !
                    </div>
                  ) : (
                    posts.map((post) => (
                      <div
                        key={post.id}
                        className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-slate-300 transition flex items-start gap-4"
                      >
                        {/* Vote Button */}
                        <button
                          type="button"
                          onClick={() => handleToggleVote(post.id)}
                          className={`flex flex-col items-center justify-center rounded-lg border px-3 py-2 text-xs font-bold shrink-0 transition ${
                            post.userVoted
                              ? 'border-teal-600 bg-teal-600 text-white shadow-xs'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <ArrowUp className="h-4 w-4" />
                          <span>{post.votesCount}</span>
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-slate-900 truncate">
                              {post.title}
                            </h4>
                            {getStatusBadge(post.status)}
                          </div>
                          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                            {post.details}
                          </p>
                          <div className="mt-2.5 flex items-center gap-3 text-[11px] text-slate-400">
                            <span>{new Date(post.createdAt).toLocaleDateString(locale)}</span>
                            <span>•</span>
                            <span>{post.commentsCount} commentaires</span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 3. CHANGELOG VIEW */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeNav === 'CHANGELOG' && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Journal des Mises à Jour (Changelog)</h2>
            <p className="text-xs text-slate-500">
              Découvrez les dernières fonctionnalités et améliorations livrées sur Syncrolum.
            </p>
          </div>

          <div className="space-y-6 border-l-2 border-teal-500 pl-4 sm:pl-6">
            <div className="relative space-y-2">
              <span className="absolute -left-[23px] sm:-left-[31px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-teal-600" />
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-teal-100 px-2 py-0.5 text-xs font-bold text-teal-800">
                  v2.8.0
                </span>
                <span className="text-xs text-slate-400">Novembre 2026</span>
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                Écosystème Marketplace & Portails Partenaires
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Lancement du catalogue d'applications certifiées, des services marketplace avec pack White Label Mobile, de la bibliothèque de modèles globale et du tableau interactif d'idées avec roadmap publique.
              </p>
            </div>

            <div className="relative space-y-2">
              <span className="absolute -left-[23px] sm:-left-[31px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-teal-600" />
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                  v2.7.0
                </span>
                <span className="text-xs text-slate-400">Novembre 2026</span>
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                Système Téléphonique & Application Mobile
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Gestion des numéros de téléphone et pools de numéros, centre de confiance A2P et nouveau module d'invitation à l'application mobile sous-compte.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
