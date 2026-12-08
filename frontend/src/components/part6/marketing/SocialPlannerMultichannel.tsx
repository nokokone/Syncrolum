/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  List,
  Plus,
  Send,
  Sparkles,
  Share2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Tag,
  Eye,
  Filter,
  MessageCircle,
  ThumbsUp,
  X,
} from 'lucide-react';
import type { SocialPost, SocialNetwork } from '@/types/part6';
import { MOCK_SOCIAL_POSTS } from '@/lib/part6/mock-data';

export function SocialPlannerMultichannel() {
  const [posts, setPosts] = useState<SocialPost[]>(MOCK_SOCIAL_POSTS);
  const [viewMode, setViewMode] = useState<'LIST' | 'CALENDAR'>('LIST');
  const [selectedChannel, setSelectedChannel] = useState<string>('ALL');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);

  // New post modal state
  const [newContent, setNewContent] = useState<string>('');
  const [selectedChannels, setSelectedChannels] = useState<SocialNetwork[]>([
    'LINKEDIN',
    'FACEBOOK',
  ]);
  const [scheduledDate, setScheduledDate] = useState<string>('2026-11-28T09:00:00Z');

  const channelBadges: { key: SocialNetwork; label: string; color: string }[] = [
    { key: 'LINKEDIN', label: 'LinkedIn', color: 'bg-blue-100 text-blue-800' },
    { key: 'FACEBOOK', label: 'Facebook', color: 'bg-sky-100 text-sky-800' },
    { key: 'INSTAGRAM', label: 'Instagram', color: 'bg-pink-100 text-pink-800' },
    { key: 'X', label: 'X (Twitter)', color: 'bg-slate-200 text-slate-800' },
    { key: 'TIKTOK', label: 'TikTok', color: 'bg-stone-200 text-stone-900' },
    { key: 'GOOGLE_BUSINESS', label: 'Google Business', color: 'bg-amber-100 text-amber-800' },
    { key: 'THREADS', label: 'Threads', color: 'bg-purple-100 text-purple-800' },
    { key: 'PINTEREST', label: 'Pinterest', color: 'bg-rose-100 text-rose-800' },
  ];

  const localHashtags = [
    '#Abidjan',
    '#Cocody',
    '#SanteCI',
    '#Telemedecine',
    '#CliniqueAbidjanNord',
  ];

  const filteredPosts = posts.filter((p) => {
    if (selectedChannel === 'ALL') return true;
    return p.channels.includes(selectedChannel as SocialNetwork);
  });

  const handleInsertHashtag = (tag: string) => {
    setNewContent((prev) => `${prev} ${tag}`);
  };

  const handleToggleChannel = (ch: SocialNetwork) => {
    setSelectedChannels((prev) =>
      prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch],
    );
  };

  const handlePublishPost = () => {
    const created: SocialPost = {
      id: `post_${Date.now()}`,
      postRef: `PUB-${Date.now().toString().slice(-4)}`,
      contentGlobal: newContent || 'Communication médicale officielle de la Clinique Abidjan Nord.',
      scheduledForIso: scheduledDate,
      status: 'SCHEDULED',
      channels: selectedChannels,
      mediaUrl: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800',
      aiTone: 'EXPERT_MEDICAL',
      hashtags: ['#Abidjan', '#SanteCI'],
      metrics: {
        likes: 0,
        shares: 0,
        comments: 0,
        clicks: 0,
      },
    };
    setPosts((prev) => [created, ...prev]);
    setIsCreateModalOpen(false);
    setNewContent('');
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* 1. EN-TÊTE DU PLANIFICATEUR MULTI-RÉSEAUX */}
      <div className="bg-white border border-border-subtle rounded-xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-primary px-2.5 py-0.5 bg-primary-surface rounded-full">
              Social Planner Omnicanal
            </span>
            <span className="text-xs font-mono text-text-tertiary">8 Canaux Connectés</span>
          </div>
          <h1 className="text-xl font-bold text-text-primary mt-1">
            Diffusion Sociale & Marque Employeur Médicale
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Publication simultanée sur LinkedIn, Facebook, Instagram, Google Business et Threads.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-border-subtle">
            <button
              type="button"
              onClick={() => setViewMode('LIST')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 ${
                viewMode === 'LIST' ? 'bg-white text-primary shadow-sm' : 'text-text-secondary'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Liste
            </button>
            <button
              type="button"
              onClick={() => setViewMode('CALENDAR')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 ${
                viewMode === 'CALENDAR' ? 'bg-white text-primary shadow-sm' : 'text-text-secondary'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              Calendrier
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Programmer un Post
          </button>
        </div>
      </div>

      {/* 2. FILTRE PAR CANAL (8 CANAUX) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedChannel('ALL')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
            selectedChannel === 'ALL'
              ? 'bg-primary text-white'
              : 'bg-white text-text-secondary border border-border-subtle hover:bg-slate-50'
          }`}
        >
          Tous les canaux
        </button>
        {channelBadges.map((ch) => (
          <button
            key={ch.key}
            type="button"
            onClick={() => setSelectedChannel(ch.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
              selectedChannel === ch.key
                ? 'bg-primary text-white'
                : 'bg-white text-text-secondary border border-border-subtle hover:bg-slate-50'
            }`}
          >
            {ch.label}
          </button>
        ))}
      </div>

      {/* 3. LISTE DES PUBLICATIONS PROGRAMMÉES & PUBLIÉES */}
      <div className="space-y-4">
        {filteredPosts.map((post) => (
          <div
            key={post.id}
            className="bg-white border border-border-subtle rounded-xl p-5 shadow-sm space-y-3 hover:shadow-md transition-shadow"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                {post.channels.map((c) => {
                  const b = channelBadges.find((x) => x.key === c);
                  return (
                    <span
                      key={c}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${b?.color || 'bg-slate-100'}`}
                    >
                      {b?.label || c}
                    </span>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 text-xs text-text-tertiary">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {new Date(post.scheduledForIso).toLocaleDateString('fr-FR', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    post.status === 'PUBLISHED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {post.status === 'PUBLISHED' ? 'Publié' : 'Programmé'}
                </span>
              </div>
            </div>

            <p className="text-xs text-text-primary leading-relaxed whitespace-pre-wrap">
              {post.contentGlobal}
            </p>

            {/* Engagement Metrics */}
            <div className="flex items-center justify-between text-xs text-text-tertiary pt-2 border-t border-border-subtle">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1">
                  <ThumbsUp className="w-3.5 h-3.5 text-text-secondary" />
                  {post.metrics?.likes || 0} mentions j&apos;aime
                </span>
                <span className="flex items-center gap-1">
                  <MessageCircle className="w-3.5 h-3.5 text-text-secondary" />
                  {post.metrics?.comments || 0} commentaires
                </span>
                <span className="flex items-center gap-1">
                  <Share2 className="w-3.5 h-3.5 text-text-secondary" />
                  {post.metrics?.shares || 0} partages
                </span>
              </div>
              <span className="text-[11px] font-medium text-text-secondary">
                Réf: {post.postRef}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* MODALE DE PROGRAMMATION MULTI-RÉSEAUX AVEC ASSISTANT IA */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl border border-border-subtle w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-border-subtle flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-text-primary">
                  Programmer une Publication Multi-Réseaux
                </h3>
                <p className="text-xs text-text-secondary">
                  Diffusion synchronisée avec assistant IA
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5 text-text-tertiary" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {/* Choix des Canaux */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Sélectionnez les canaux de diffusion :
                </label>
                <div className="flex flex-wrap gap-2">
                  {channelBadges.map((ch) => {
                    const isSelected = selectedChannels.includes(ch.key);
                    return (
                      <button
                        key={ch.key}
                        type="button"
                        onClick={() => handleToggleChannel(ch.key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          isSelected
                            ? 'bg-primary text-white shadow-sm ring-1 ring-primary'
                            : 'bg-slate-100 text-text-secondary hover:bg-slate-200'
                        }`}
                      >
                        {ch.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Contenu Texte */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-semibold text-text-secondary">
                    Message de la publication :
                  </label>
                  <span className="font-mono text-text-tertiary">
                    {newContent.length} caractères (Max LinkedIn: 3000 / X: 280)
                  </span>
                </div>
                <textarea
                  rows={5}
                  placeholder="Rédigez votre annonce ou conseil santé..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-border-subtle focus:ring-1 focus:ring-primary"
                />
              </div>

              {/* Hashtags Locaux Recommandés */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                  Hashtags Locaux Abidjan & Santé Recommandés par l&apos;IA :
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {localHashtags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleInsertHashtag(tag)}
                      className="px-2 py-1 rounded bg-slate-100 hover:bg-primary-surface hover:text-primary text-text-secondary font-mono text-[11px] transition-colors"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date & Heure de Programmation */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Date et Heure de diffusion :
                </label>
                <input
                  type="text"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-border-subtle font-mono"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-border-subtle flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-border-subtle text-xs"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handlePublishPost}
                className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                Valider la Programmation Multi-Réseaux
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
