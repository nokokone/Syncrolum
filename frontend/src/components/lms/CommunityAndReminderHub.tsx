'use client';

import React, { useState } from 'react';
import { COMMUNITY_CHANNELS_DATA, COMMUNITY_MESSAGES_DATA } from '@/data/lmsMockData';
import { CommunityChannel, CommunityMessage } from '@/types/lms';

const DEFAULT_CHANNEL: CommunityChannel = COMMUNITY_CHANNELS_DATA[0] ?? {
  id: 'com_salon_default',
  slug: 'general',
  name: 'Salon Général',
  courseTitle: 'Maîtriser la Prospection & Closing',
  visibility: 'Privé',
  onlineCount: 1,
  membersCount: 142,
  lastActivity: 'Actif',
  charter: 'Espace d’entraide et de débriefing réservé aux apprenants de la cohorte.',
};

export function CommunityAndReminderHub() {
  const [channels, setChannels] = useState<CommunityChannel[]>(COMMUNITY_CHANNELS_DATA);
  const [activeChannelId, setActiveChannelId] = useState<string>(
    COMMUNITY_CHANNELS_DATA[0]?.id ?? DEFAULT_CHANNEL.id,
  );
  const [messages, setMessages] = useState<CommunityMessage[]>(COMMUNITY_MESSAGES_DATA);
  const [draftMessage, setDraftMessage] = useState<string>('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [newChannelName, setNewChannelName] = useState<string>('');
  const [newChannelCharter, setNewChannelCharter] = useState<string>('');
  const [j2RuleActive, setJ2RuleActive] = useState<boolean>(true);

  const activeChannel: CommunityChannel =
    channels.find((channel) => channel.id === activeChannelId) ?? channels[0] ?? DEFAULT_CHANNEL;

  const handlePublishMessage = () => {
    const trimmed = draftMessage.trim();
    if (!trimmed) return;
    const newMsg: CommunityMessage = {
      id: `msg-${Date.now()}`,
      authorName: 'Koné Noko',
      authorInitials: 'KN',
      authorRole: 'Administrateur',
      timestamp: "À l'instant",
      content: trimmed,
      likes: 1,
      repliesCount: 0,
    };
    setMessages((prev) => [...prev, newMsg]);
    setDraftMessage('');
  };

  const handleCreateChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName.trim()) return;
    const created: CommunityChannel = {
      id: `com_salon_${Math.floor(1000 + Math.random() * 9000)}`,
      slug: newChannelName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: newChannelName.trim(),
      courseTitle: 'Maîtriser la Prospection & Closing',
      visibility: 'Privé',
      onlineCount: 1,
      membersCount: 142,
      lastActivity: 'Créé à l’instant',
      charter:
        newChannelCharter.trim() ||
        'Espace d’entraide et de débriefing réservé aux apprenants de la cohorte.',
    };
    setChannels((prev) => [created, ...prev]);
    setActiveChannelId(created.id);
    setNewChannelName('');
    setNewChannelCharter('');
    setIsCreateModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* En-tête Communautés & Automatisation WhatsApp J+2 */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Communautés, Salons & Relance Automatique WhatsApp (J+2)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Animez les cohortes privées, diffusez les évaluations certifiantes et déclenchez les
            rappels WhatsApp Cloud API à 48h.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setJ2RuleActive((prev) => !prev)}
            className={`h-9 px-3.5 rounded-lg text-xs font-semibold border transition-colors ${
              j2RuleActive
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            {j2RuleActive
              ? '✓ Règle Rappel WhatsApp J+2 Active (88 ciblés)'
              : 'Activer Règle Rappel WhatsApp J+2'}
          </button>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="h-9 px-4 rounded-lg bg-[#00685f] hover:bg-[#0F766E] text-white text-xs font-semibold shadow-xs"
          >
            + Nouveau Salon Communautaire
          </button>
        </div>
      </div>

      {/* Grille Salons (4 cols) + Fil en Direct (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Liste des salons */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Salons de discussion
            </span>
            <span className="text-xs font-mono text-slate-500">{channels.length} ACTIFS</span>
          </div>

          <div className="space-y-2">
            {channels.map((ch) => {
              const isSelected = ch.id === activeChannel.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveChannelId(ch.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-[#F0FDFA] border-[#00685f] shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{ch.name}</p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">{ch.courseTitle}</p>
                    </div>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-white border border-slate-200 text-[#00685f] uppercase shrink-0">
                      {ch.visibility}
                    </span>
                  </div>
                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      {ch.onlineCount} en ligne • {ch.membersCount} membres
                    </span>
                    <span className="text-[#00685f] font-medium">{ch.lastActivity}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Espace actif du salon */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">{activeChannel.name}</h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 uppercase">
                  {activeChannel.visibility}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-100 text-slate-600">
                  #{activeChannel.id}
                </span>
              </div>
              <span className="text-xs text-slate-500">
                {activeChannel.membersCount} membres synchronisés LMS
              </span>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
              <strong className="text-slate-900 block mb-0.5">Charte du salon :</strong>
              {activeChannel.charter}
            </div>
          </div>

          {/* Flux de messages */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-4 rounded-xl border ${
                  msg.isBot
                    ? 'bg-[#F0FDFA]/60 border-teal-200'
                    : msg.isReply
                      ? 'ms-8 bg-slate-50 border-slate-200'
                      : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center">
                      {msg.authorInitials}
                    </span>
                    <span className="text-xs font-bold text-slate-900">{msg.authorName}</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                      {msg.authorRole}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">{msg.timestamp}</span>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">{msg.content}</p>

                {msg.quizEmbed && (
                  <div className="mt-3 p-3.5 rounded-lg bg-white border border-teal-200 space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900">{msg.quizEmbed.title}</p>
                        <p className="text-[11px] font-mono text-emerald-700">
                          En ligne • {msg.quizEmbed.version}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#00685f] text-white text-xs font-semibold">
                        +{msg.quizEmbed.xpReward} XP • Seuil {msg.quizEmbed.passThreshold}%
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 flex items-center justify-between pt-1 border-t border-slate-100">
                      <span>{msg.quizEmbed.startedCount} apprenants ont débuté l&apos;examen</span>
                      <span>Note moyenne provisoire : {msg.quizEmbed.avgScore} / 100</span>
                    </div>
                  </div>
                )}

                <div className="mt-2.5 flex items-center gap-3 text-[11px] text-slate-500">
                  <span>👍 {msg.likes}</span>
                  <span>💬 {msg.repliesCount} réponses</span>
                </div>
              </div>
            ))}

            {/* Zone de saisie */}
            <div className="pt-2 border-t border-slate-200 flex items-center gap-2">
              <input
                type="text"
                value={draftMessage}
                onChange={(e) => setDraftMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handlePublishMessage()}
                placeholder="Écrire un message ou poser une question à la communauté..."
                className="flex-1 h-9 px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#00685f]"
              />
              <button
                type="button"
                onClick={handlePublishMessage}
                className="h-9 px-4 rounded-lg bg-[#00685f] hover:bg-[#0F766E] text-white text-xs font-semibold"
              >
                Publier
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modale de création de salon communautaire */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateChannel}
            className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Créer un nouveau salon communautaire
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700">
                Nom officiel du salon *
              </label>
              <input
                type="text"
                required
                value={newChannelName}
                onChange={(e) => setNewChannelName(e.target.value)}
                placeholder="Ex : Mastermind Closing & Négociation Grands Comptes"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700">
                Description & Charte du salon
              </label>
              <textarea
                rows={3}
                value={newChannelCharter}
                onChange={(e) => setNewChannelCharter(e.target.value)}
                placeholder="Objectifs du salon, règles de courtoisie et modalités d'intervention des mentors..."
                className="w-full p-2.5 rounded-lg border border-slate-200 text-xs text-slate-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="h-9 px-4 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#00685f] text-white text-xs font-semibold"
              >
                Créer et ouvrir le salon
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
