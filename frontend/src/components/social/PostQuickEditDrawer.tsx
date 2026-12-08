'use client';

import React, { useEffect, useState } from 'react';
import { PostStatus, ScheduledSocialPost, SocialNetwork } from '@/types/socialPlanner';

interface PostQuickEditDrawerProps {
  post: ScheduledSocialPost | null;
  onClose: () => void;
  onSave: (updated: ScheduledSocialPost) => void;
  onDelete: (postId: string) => void;
}

const ALL_NETWORKS: SocialNetwork[] = ['FB', 'IG', 'TH', 'LI', 'X', 'GBP', 'PI', 'TT'];
const STATUS_OPTIONS: PostStatus[] = ['Programmé', 'En attente', 'Brouillon', 'Publié'];

export function PostQuickEditDrawer({ post, onClose, onSave, onDelete }: PostQuickEditDrawerProps) {
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [dateText, setDateText] = useState('');
  const [timeText, setTimeText] = useState('');
  const [status, setStatus] = useState<PostStatus>('Programmé');
  const [channels, setChannels] = useState<SocialNetwork[]>([]);

  useEffect(() => {
    if (!post) return;
    setTitle(post.title);
    setExcerpt(post.excerpt);
    setDateText(post.dateText);
    setTimeText(post.timeText);
    setStatus(post.status);
    setChannels(post.channels);
  }, [post]);

  if (!post) return null;

  const toggleChannel = (net: SocialNetwork) => {
    setChannels((prev) =>
      prev.includes(net) ? prev.filter((item) => item !== net) : [...prev, net],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!excerpt.trim() || channels.length === 0) return;

    onSave({
      ...post,
      title: title.trim() || excerpt.trim().slice(0, 68),
      excerpt: excerpt.trim(),
      dateText: dateText.trim() || post.dateText,
      timeText: timeText.trim() || post.timeText,
      status,
      channels,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex justify-end"
      onClick={onClose}
    >
      <aside
        aria-label="Édition rapide de publication"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col justify-between overflow-y-auto"
      >
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between">
          <div className="p-5 space-y-4 text-xs">
            {/* En-tête du tiroir */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-[#F0FDFA] text-[#00685f] border border-teal-200">
                    Édition rapide
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">#{post.id}</span>
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-1">Modifier la publication</h2>
                <p className="text-[11px] text-slate-500">
                  Créneau actuel : {post.dateText} • {post.timeText} ({post.timezone})
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer le tiroir"
                className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            {/* Canaux */}
            <div className="space-y-1.5">
              <span className="block font-semibold text-slate-800">
                Canaux actifs ({channels.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ALL_NETWORKS.map((net) => {
                  const active = channels.includes(net);
                  return (
                    <button
                      key={net}
                      type="button"
                      onClick={() => toggleChannel(net)}
                      className={`px-2.5 py-1 rounded-lg font-mono font-semibold border transition-colors ${
                        active
                          ? 'bg-[#F0FDFA] text-[#00685f] border-[#00685f]'
                          : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {net} {active ? '✓' : '+'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Titre */}
            <div className="space-y-1">
              <label htmlFor="drawer-post-title" className="block font-semibold text-slate-800">
                Titre / objet interne
              </label>
              <input
                id="drawer-post-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-slate-900 focus:outline-none focus:border-[#00685f]"
              />
            </div>

            {/* Contenu */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="drawer-post-excerpt" className="font-semibold text-slate-800">
                  Texte de la publication *
                </label>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {excerpt.length} car.
                </span>
              </div>
              <textarea
                id="drawer-post-excerpt"
                rows={5}
                required
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-200 text-slate-900 leading-relaxed focus:outline-none focus:border-[#00685f]"
              />
            </div>

            {/* Date, Heure & Statut */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="drawer-post-date" className="block font-semibold text-slate-800">
                  Date / Créneau
                </label>
                <input
                  id="drawer-post-date"
                  type="text"
                  value={dateText}
                  onChange={(e) => setDateText(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="drawer-post-time" className="block font-semibold text-slate-800">
                  Heure ({post.timezone})
                </label>
                <input
                  id="drawer-post-time"
                  type="text"
                  value={timeText}
                  onChange={(e) => setTimeText(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono text-slate-900"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="drawer-post-status" className="block font-semibold text-slate-800">
                Statut
              </label>
              <select
                id="drawer-post-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as PostStatus)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-slate-900 font-medium"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Pied du tiroir */}
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                onDelete(post.id);
                onClose();
              }}
              className="h-9 px-3 rounded-lg text-red-700 hover:bg-red-50 font-medium transition-colors"
            >
              Supprimer
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-3.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#00685f] hover:bg-[#0F766E] text-white font-semibold shadow-xs"
              >
                Enregistrer
              </button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  );
}
