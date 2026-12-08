/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import {
  Hash,
  Lock,
  Plus,
  Send,
  Sparkles,
  Bot,
  User,
  Heart,
  MessageSquare,
  Share2,
  CheckCircle2,
  Smile,
  ShieldCheck,
  ChevronRight,
  ArrowUpRight,
  Pin,
  Bell,
  X,
} from 'lucide-react';
import type { CommunityChannel, CommunityPost } from '@/types/part6';
import { MOCK_COMMUNITY_CHANNELS, MOCK_COMMUNITY_POSTS } from '@/lib/part6/mock-data';

interface CommunityChannelViewProps {
  initialChannels?: CommunityChannel[];
  initialPosts?: CommunityPost[];
  onLaunchQuizFromBot?: (quizRef: string) => void;
}

export function CommunityChannelView({
  initialChannels = MOCK_COMMUNITY_CHANNELS,
  initialPosts = MOCK_COMMUNITY_POSTS,
  onLaunchQuizFromBot,
}: CommunityChannelViewProps) {
  const [channels, setChannels] = useState<CommunityChannel[]>(initialChannels);
  const [activeChannelId, setActiveChannelId] = useState<string>(
    initialChannels[0]?.id || 'chan_general',
  );
  const [posts, setPosts] = useState<CommunityPost[]>(initialPosts);
  const [newMessageText, setNewMessageText] = useState('');
  const [isNewChannelModalOpen, setIsNewChannelModalOpen] = useState(false);

  // Modal 3 étapes création de salon
  const [newChanStep, setNewChanStep] = useState(1);
  const [newChanName, setNewChanName] = useState('');
  const [newChanDesc, setNewChanDesc] = useState('');
  const [newChanIsPrivate, setNewChanIsPrivate] = useState(false);

  const activeChannel = channels.find((c) => c.id === activeChannelId) ||
    channels[0] || {
      id: 'chan_general',
      name: 'general-annonces',
      slug: 'general-annonces',
      description: 'Annonces officielles de l’Académie et du corps professoral',
      icon: 'Megaphone',
      category: 'OFFICIEL',
      accessType: 'PUBLIC' as const,
      leadMentor: 'Koné Noko',
      autoModerationEnabled: true,
      allowAttachments: true,
      allowThreads: true,
      whatsappAlertOnMentorMention: true,
      membersCount: 214,
      unreadCount: 0,
    };

  const channelPosts = posts.filter(
    (p) =>
      p.channelId === activeChannel.id || (!p.channelId && activeChannel.id === 'chan_general'),
  );

  const handleSendMessage = () => {
    if (!newMessageText.trim()) return;
    const newP: CommunityPost = {
      id: `post_${Date.now()}`,
      channelId: activeChannel.id,
      authorName: 'Koné Noko',
      authorRole: 'Apprenant Cohorte 2026-A',
      authorAvatar:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      isBot: false,
      content: newMessageText,
      createdAtIso: new Date().toISOString(),
      reactions: [{ emoji: '❤️', count: 1, activeUserIds: ['usr_kone_01'] }],
      repliesCount: 0,
    };
    setPosts((prev) => [...prev, newP]);
    setNewMessageText('');
  };

  const handleLikePost = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const currentHeart = p.reactions.find((r) => r.emoji === '❤️');
        if (currentHeart) {
          return {
            ...p,
            reactions: p.reactions.map((r) =>
              r.emoji === '❤️' ? { ...r, count: r.count + 1 } : r,
            ),
          };
        }
        return {
          ...p,
          reactions: [...p.reactions, { emoji: '❤️', count: 1, activeUserIds: ['usr_kone_01'] }],
        };
      }),
    );
  };

  const handleCreateChannel = () => {
    const createdChan: CommunityChannel = {
      id: `chan_${Date.now()}`,
      name: newChanName || 'nouveau-salon',
      slug: (newChanName || 'nouveau-salon').toLowerCase().replace(/\s+/g, '-'),
      description: newChanDesc || 'Salon d’échange pour la communauté',
      icon: 'Hash',
      category: 'GENERAL',
      accessType: newChanIsPrivate ? 'PRIVATE' : 'PUBLIC',
      leadMentor: 'Koné Noko',
      autoModerationEnabled: true,
      allowAttachments: true,
      allowThreads: true,
      whatsappAlertOnMentorMention: false,
      membersCount: 214,
      unreadCount: 0,
    };
    setChannels((prev) => [...prev, createdChan]);
    setActiveChannelId(createdChan.id);
    setIsNewChannelModalOpen(false);
    setNewChanStep(1);
    setNewChanName('');
    setNewChanDesc('');
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* 1. EN-TÊTE COMMUNAUTÉ */}
      <div className="bg-white border border-border-subtle rounded-xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-primary px-2.5 py-0.5 bg-primary-surface rounded-full">
              Communauté Élite
            </span>
            <span className="text-xs font-mono text-text-tertiary">214 membres en ligne</span>
          </div>
          <h1 className="text-xl font-bold text-text-primary mt-1">
            Cercle Élite : Prospection & Closing B2B Santé
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Espace d&apos;entraide, débriefings d&apos;arbitrages financiers et interactions en
            direct avec les formateurs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsNewChannelModalOpen(true)}
          className="px-3.5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Créer un salon
        </button>
      </div>

      {/* 2. LAYOUT SALONS (GAUCHE 3/12) + FIL DE DISCUSSION (DROITE 9/12) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLONNE GAUCHE (3/12) : LISTE DES SALONS */}
        <div className="lg:col-span-3 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-text-tertiary px-2 pb-1">
            Salons de Discussion
          </div>

          <div className="space-y-1">
            {channels.map((chan) => {
              const isActive = chan.id === activeChannel.id;
              const isPriv = chan.accessType === 'PRIVATE';
              return (
                <button
                  key={chan.id}
                  type="button"
                  onClick={() => setActiveChannelId(chan.id)}
                  className={`w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center justify-between transition-colors ${
                    isActive
                      ? 'bg-primary text-white font-bold shadow-sm'
                      : 'bg-white hover:bg-slate-50 text-text-secondary border border-border-subtle'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    {isPriv ? (
                      <Lock className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    ) : (
                      <Hash className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    )}
                    <span className="truncate">{chan.name}</span>
                  </div>

                  {chan.unreadCount > 0 && !isActive && (
                    <span className="w-5 h-5 rounded-full bg-primary-surface text-primary font-bold text-[10px] flex items-center justify-center shrink-0">
                      {chan.unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Widget Règles du salon */}
          <div className="p-4 bg-slate-50 rounded-xl border border-border-subtle text-xs text-text-secondary space-y-2 mt-4">
            <div className="font-bold text-text-primary flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-primary" />
              Charte de Bienveillance
            </div>
            <p className="text-[11px] leading-relaxed text-text-tertiary">
              Partagez vos études de cas réelles dans le respect du secret médical et des règles de
              confidentialité hospitalières.
            </p>
          </div>
        </div>

        {/* COLONNE DROITE (9/12) : FEED DES MESSAGES & CHAT */}
        <div className="lg:col-span-9 bg-white border border-border-subtle rounded-xl shadow-sm flex flex-col h-[700px]">
          {/* Header Salon Actif */}
          <div className="p-4 border-b border-border-subtle flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Hash className="w-5 h-5 text-primary" />
              <div>
                <h2 className="text-sm font-bold text-text-primary">{activeChannel.name}</h2>
                <p className="text-[11px] text-text-tertiary">{activeChannel.description}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                ● Synchronisé
              </span>
            </div>
          </div>

          {/* Liste des Messages Déroulante */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4">
            {channelPosts.map((post) => {
              const isBot = post.isBot;
              const heartCount = post.reactions.find((r) => r.emoji === '❤️')?.count || 0;
              return (
                <div
                  key={post.id}
                  className={`p-4 rounded-xl border transition-all ${
                    isBot
                      ? 'border-primary/30 bg-primary-surface/30'
                      : 'border-border-subtle bg-slate-50/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <img
                          src={post.authorAvatar}
                          alt={post.authorName}
                          className="w-9 h-9 rounded-full object-cover border border-border-subtle"
                        />
                        {isBot && (
                          <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-primary text-white flex items-center justify-center text-[10px]">
                            <Bot className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-text-primary">
                            {post.authorName}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              isBot
                                ? 'bg-primary text-white font-mono'
                                : 'bg-slate-200 text-text-secondary'
                            }`}
                          >
                            {post.authorRole}
                          </span>
                        </div>
                        <span className="text-[10px] text-text-tertiary">
                          {new Date(post.createdAtIso).toLocaleDateString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Contenu Texte du Message */}
                  <div className="mt-3 text-xs text-text-primary leading-relaxed whitespace-pre-line pl-12">
                    {post.content}
                  </div>

                  {/* CARTE QUIZ INTERACTIVE SI DÉPLOYÉE PAR LE BOT LMS */}
                  {post.quizCard && (
                    <div className="mt-3 ml-12 p-4 rounded-xl border border-primary/40 bg-white shadow-sm space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-primary flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4" />
                          {post.quizCard.lessonTitle}
                        </span>
                        <span className="font-mono text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          +{post.quizCard.xpReward} XP
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-xs text-text-secondary">
                        <span>
                          Durée : <strong>{post.quizCard.durationMin} min</strong>
                        </span>
                        <span>·</span>
                        <span>
                          Seuil requis : <strong>{post.quizCard.thresholdPct}%</strong>
                        </span>
                        <span>·</span>
                        <span>
                          Questions : <strong>{post.quizCard.questionsCount}</strong>
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onLaunchQuizFromBot &&
                          onLaunchQuizFromBot(post.quizCard!.evaluationSessionId)
                        }
                        className="w-full py-2 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-2 shadow-sm transition-colors"
                      >
                        Lancer l&apos;Évaluation Certifiante eIDAS
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Barre d'Actions & Réactions */}
                  <div className="mt-3 pl-12 flex items-center gap-4 text-xs text-text-tertiary">
                    <button
                      type="button"
                      onClick={() => handleLikePost(post.id)}
                      className="flex items-center gap-1 hover:text-rose-600 transition-colors"
                    >
                      <Heart className="w-3.5 h-3.5" />
                      <span>{heartCount}</span>
                    </button>

                    <button
                      type="button"
                      className="flex items-center gap-1 hover:text-primary transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{post.repliesCount} réponses</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Zone de Saisie du Message */}
          <div className="p-4 border-t border-border-subtle bg-slate-50/70">
            <div className="flex items-center gap-3">
              <input
                type="text"
                placeholder={`Envoyer un message dans #${activeChannel.name}...`}
                value={newMessageText}
                onChange={(e) => setNewMessageText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                className="flex-1 text-xs p-3 rounded-xl border border-border-subtle bg-white focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <button
                type="button"
                onClick={handleSendMessage}
                disabled={!newMessageText.trim()}
                className="px-4 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold disabled:opacity-40 transition-colors shadow-sm flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" />
                Envoyer
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MODALE CRÉATION DE SALON EN 3 ÉTAPES */}
      {isNewChannelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl border border-border-subtle w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-border-subtle flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-text-primary">
                  Créer un Salon de Discussion
                </h3>
                <p className="text-xs text-text-secondary">Étape {newChanStep} sur 3</p>
              </div>
              <button
                type="button"
                onClick={() => setIsNewChannelModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5 text-text-tertiary" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {newChanStep === 1 && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-text-secondary">
                      Nom du salon :
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-text-tertiary font-bold">#</span>
                      <input
                        type="text"
                        placeholder="entraide-closing"
                        value={newChanName}
                        onChange={(e) => setNewChanName(e.target.value)}
                        className="flex-1 text-xs p-2.5 rounded-lg border border-border-subtle"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-text-secondary">
                      Description du salon :
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Objectif de ce canal..."
                      value={newChanDesc}
                      onChange={(e) => setNewChanDesc(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-border-subtle"
                    />
                  </div>
                </div>
              )}

              {newChanStep === 2 && (
                <div className="space-y-3">
                  <label className="text-xs font-semibold text-text-secondary">
                    Confidentialité & Droits d&apos;accès :
                  </label>
                  <label className="p-3 border rounded-xl flex items-start gap-3 cursor-pointer bg-slate-50">
                    <input
                      type="radio"
                      name="priv"
                      checked={!newChanIsPrivate}
                      onChange={() => setNewChanIsPrivate(false)}
                      className="mt-0.5 text-primary"
                    />
                    <div>
                      <div className="text-xs font-bold text-text-primary">
                        Public à tous les membres
                      </div>
                      <div className="text-[11px] text-text-tertiary">
                        Accessible par les 214 apprenants de la cohorte
                      </div>
                    </div>
                  </label>

                  <label className="p-3 border rounded-xl flex items-start gap-3 cursor-pointer bg-slate-50">
                    <input
                      type="radio"
                      name="priv"
                      checked={newChanIsPrivate}
                      onChange={() => setNewChanIsPrivate(true)}
                      className="mt-0.5 text-primary"
                    />
                    <div>
                      <div className="text-xs font-bold text-text-primary">
                        Privé (Sur invitation)
                      </div>
                      <div className="text-[11px] text-text-tertiary">
                        Réservé aux formateurs et membres VIP
                      </div>
                    </div>
                  </label>
                </div>
              )}

              {newChanStep === 3 && (
                <div className="space-y-3">
                  <div className="p-4 bg-primary-surface rounded-xl border border-primary/20 text-xs text-primary space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <Bell className="w-4 h-4" />
                      Notifications & Bot LMS
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      Le bot LMS publiera automatiquement les nouvelles leçons et quiz certifiants
                      dans ce salon.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-border-subtle flex items-center justify-between">
              <button
                type="button"
                disabled={newChanStep === 1}
                onClick={() => setNewChanStep((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg border border-border-subtle text-xs disabled:opacity-40"
              >
                Précédent
              </button>

              {newChanStep < 3 ? (
                <button
                  type="button"
                  onClick={() => setNewChanStep((p) => p + 1)}
                  className="px-4 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold"
                >
                  Suivant
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCreateChannel}
                  className="px-4 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold"
                >
                  Créer le Salon
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
