'use client';

import React, { useState } from 'react';
import { SOCIAL_POSTS_DATA } from '@/data/socialAndSequencesMockData';
import { CalendarViewMode, SocialChannel, SocialPostItem } from '@/types/socialAndSequences';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';

export interface SocialPlannerHubProps {
  onToast?: (message: string) => void;
}

const ALL_CHANNELS: SocialChannel[] = ['FB', 'IG', 'TH', 'LI', 'X', 'GBP', 'PI', 'TT'];

export function SocialPlannerHub({ onToast = () => {} }: SocialPlannerHubProps) {
  const [viewMode, setViewMode] = useState<CalendarViewMode>('queue');
  const [selectedChannelFilter, setSelectedChannelFilter] = useState<'ALL' | SocialChannel>('ALL');
  const [posts, setPosts] = useState<SocialPostItem[]>(SOCIAL_POSTS_DATA);
  const [isComposerOpen, setIsComposerOpen] = useState<boolean>(false);

  // État du compositeur modal
  const [selectedChannels, setSelectedChannels] = useState<SocialChannel[]>(['FB', 'IG', 'TH']);
  const [messageText, setMessageText] = useState<string>(
    'Avez-vous rechargé vos batteries ce week-end ? 🔋\nConseil de nos praticiens : hydratation, 20 min de marche et coucher avant 22h30.\n📞 Urgences 24/7 : +225 27 22 00 11 22\n#CliniqueAbidjanNord #Abidjan #Cocody',
  );
  const [scheduleDate, setScheduleDate] = useState<string>('Dimanche 17 Novembre 2024');
  const [scheduleTime, setScheduleTime] = useState<string>('18:00 (GMT+0 - Heure d’Abidjan)');

  const toggleComposerChannel = (ch: SocialChannel) => {
    setSelectedChannels((prev) =>
      prev.includes(ch) ? prev.filter((item) => item !== ch) : [...prev, ch],
    );
  };

  const handleSchedulePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() || selectedChannels.length === 0) return;

    const created: SocialPostItem = {
      id: `PUB-2024-${Math.floor(1200 + Math.random() * 800)}`,
      slotNumber: `#${posts.length + 1}`,
      dateLabel: scheduleDate,
      timeLabel: scheduleTime.slice(0, 5),
      relativeBadge: 'Programmé',
      channels: selectedChannels,
      status: 'Programmé',
      author: 'Koné Noko (Admin)',
      title: messageText.split('\n')[0]?.slice(0, 72) ?? 'Nouvelle publication',
      content: messageText,
      mediaLabel: '1 visuel HD (1080x1080)',
      aiVariant: 'Variante 2 • Direct & Engageant',
      reachLabel: `${selectedChannels.length} canaux synchronisés`,
    };

    setPosts((prev) => [created, ...prev]);
    setIsComposerOpen(false);
    onToast(
      `Publication programmée sur ${selectedChannels.length} canaux (${selectedChannels.join(', ')}) pour ${scheduleDate} à ${scheduleTime}.`,
    );
  };

  const visiblePosts = posts.filter(
    (p) => selectedChannelFilter === 'ALL' || p.channels.includes(selectedChannelFilter),
  );

  return (
    <div className="space-y-5">
      {/* Barre supérieure du Planificateur Social */}
      <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-2xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-lg font-bold text-[#0E1512]">
              Planificateur Social &amp; Éditorial Multi-Réseaux
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#1FD67A]/15 text-[#0B5D35] border border-[#1FD67A]/30">
              GMT+0 (Abidjan) • Comptes connectés (4/5)
            </span>
          </div>
          <p className="text-xs text-[#6E7A74]">
            Diffusion synchronisée sur Facebook, Instagram, Threads, LinkedIn, X, Google Business et
            TikTok.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="inline-flex bg-[#FAF8F4] p-1 rounded-[10px] border border-[#E3DDD2] text-xs">
            {(
              [
                { id: 'month', label: 'Mois' },
                { id: 'week', label: 'Semaine (S46)' },
                { id: 'queue', label: 'Liste / File' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                className={`px-3 py-1 rounded-[8px] font-medium transition-colors ${
                  viewMode === mode.id
                    ? 'bg-[#0E1512] text-[#1FD67A] font-semibold shadow-2xs'
                    : 'text-[#4A5550] hover:text-[#0E1512]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsComposerOpen(true)}
            className={`${BUTTON_CLASSES.primary} h-9 px-4 text-xs`}
          >
            + Créer un post
          </button>
        </div>
      </div>

      {/* Filtres par canal */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedChannelFilter('ALL')}
          className={`h-7 px-3 rounded-[8px] text-xs font-semibold transition ${
            selectedChannelFilter === 'ALL'
              ? 'bg-[#0E1512] text-[#1FD67A]'
              : 'bg-white border border-[#E3DDD2] text-[#4A5550] hover:bg-[#FAF8F4] hover:text-[#0E1512]'
          }`}
        >
          Tous les comptes ({posts.length})
        </button>
        {ALL_CHANNELS.map((ch) => (
          <button
            key={ch}
            type="button"
            onClick={() => setSelectedChannelFilter(ch)}
            className={`h-7 px-2.5 rounded-[8px] text-xs font-mono font-semibold transition ${
              selectedChannelFilter === ch
                ? 'bg-[#0E1512] text-[#1FD67A]'
                : 'bg-white border border-[#E3DDD2] text-[#4A5550] hover:bg-[#FAF8F4] hover:text-[#0E1512]'
            }`}
          >
            {ch}
          </button>
        ))}
      </div>

      {/* Vue File d'attente / Liste */}
      {viewMode === 'queue' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900">
              File d&apos;attente des publications ({visiblePosts.length} éléments)
            </span>
            <span className="text-slate-500">Fuseau horaire : GMT+0 (Abidjan)</span>
          </div>

          <div className="divide-y divide-slate-100">
            {visiblePosts.map((post) => (
              <div
                key={post.id}
                className="p-4 hover:bg-slate-50/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-[#F0FDFA] border border-teal-200 text-[#00685f] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    {post.slotNumber}
                  </span>
                  <div className="w-20 shrink-0 text-center py-1 px-2 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="block font-mono text-xs font-bold text-slate-900 tabular-nums">
                      {post.timeLabel}
                    </span>
                    <span className="block text-[10px] text-slate-500">{post.relativeBadge}</span>
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1">
                        {post.channels.map((ch) => (
                          <span
                            key={ch}
                            className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-800 border border-slate-200"
                          >
                            {ch}
                          </span>
                        ))}
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {post.status}
                      </span>
                      <span className="text-xs text-slate-500">{post.dateLabel}</span>
                      <span className="text-[11px] font-mono text-slate-400">#{post.id}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 truncate">{post.title}</p>
                    <p className="text-xs text-slate-600 line-clamp-1">{post.content}</p>
                    <div className="text-[11px] text-slate-500 flex items-center gap-2 flex-wrap">
                      <span>{post.mediaLabel}</span>
                      <span>•</span>
                      <span>{post.reachLabel}</span>
                      {post.aiVariant && (
                        <>
                          <span>•</span>
                          <span className="text-[#00685f] font-medium">{post.aiVariant}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-xs text-slate-500 shrink-0">{post.author}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Vue Semaine (S46) ou Mois (Novembre 2024) */}
      {viewMode !== 'queue' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {viewMode === 'week'
                ? 'Grille Hebdomadaire — Semaine 46 (11 au 17 Nov. 2024)'
                : 'Calendrier Mensuel — Novembre 2024'}
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              19 / 24 publications programmées • Portée estimée 49 200 (+15,8%)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {visiblePosts.map((post) => (
              <div
                key={post.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-[#00685f]">{post.timeLabel}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                    {post.status}
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-900 line-clamp-2">{post.title}</p>
                <p className="text-[11px] text-slate-500">{post.dateLabel}</p>
                <div className="flex items-center gap-1 pt-1">
                  {post.channels.map((ch) => (
                    <span
                      key={ch}
                      className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-white border border-slate-200"
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modale de création & programmation multi-réseaux avec Assistant IA */}
      {isComposerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSchedulePost}
            className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Créer & Programmer une Publication Multi-Réseaux
                </h3>
                <p className="text-xs text-slate-500">
                  Assistant Rédactionnel IA Syncrolum • Prévisualisation en direct (GMT+0 Abidjan)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-sm"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
              <div className="lg:col-span-7 p-5 space-y-4">
                <div>
                  <span className="block text-xs font-semibold text-slate-800 mb-2">
                    Canaux synchronisés ({selectedChannels.length} sélectionnés)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_CHANNELS.map((ch) => {
                      const active = selectedChannels.includes(ch);
                      return (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => toggleComposerChannel(ch)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border ${
                            active
                              ? 'bg-[#F0FDFA] text-[#00685f] border-[#00685f]'
                              : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {ch} {active ? '✓' : '+'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-semibold text-slate-800">Contenu du message</label>
                    <span className="font-mono text-slate-500 tabular-nums">
                      {messageText.length} / 500 car. (Threads)
                    </span>
                  </div>
                  <textarea
                    rows={5}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-900 leading-relaxed focus:outline-none focus:border-[#00685f]"
                  />
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() =>
                        setMessageText(
                          (prev) =>
                            `${prev}\n#SanteEngagee #PreventionB2B #AbidjanSante #CoteDIvoire`,
                        )
                      }
                      className="h-7 px-2.5 rounded-lg bg-[#F0FDFA] border border-teal-200 text-[#00685f] text-[11px] font-semibold"
                    >
                      ✨ Injecter hashtags géociblés (#Abidjan, #Cocody)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-600 mb-1">Date d&apos;émission</label>
                    <input
                      type="text"
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">Heure de diffusion</label>
                    <input
                      type="text"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 p-5 bg-slate-50/70 space-y-3">
                <div className="text-xs font-bold text-slate-900">
                  Aperçu en direct • Clinique Médicale Abidjan Nord
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5 text-xs shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">clinique_abidjan_nord</span>
                    <span className="text-[11px] text-emerald-700 font-semibold">
                      {scheduleTime.slice(0, 5)} GMT+0
                    </span>
                  </div>
                  <p className="text-slate-700 whitespace-pre-line leading-relaxed text-[11px]">
                    {messageText}
                  </p>
                  <div className="p-2.5 rounded-lg bg-[#F0FDFA] border border-teal-200 text-[11px] text-[#00685f] font-medium">
                    Visuel HD 1:1 / 16:9 prêt • Contrôle qualité 100% conforme
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-[#FAF8F4] border-t border-[#E3DDD2] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                className={`${BUTTON_CLASSES.secondary} h-9 px-4 text-xs`}
              >
                Annuler
              </button>
              <button type="submit" className={`${BUTTON_CLASSES.primary} h-9 px-4 text-xs`}>
                Programmer sur {selectedChannels.length} canaux →
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
