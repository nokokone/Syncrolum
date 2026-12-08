'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  INITIAL_ALERT_RULES,
  INITIAL_SOCIAL_POSTS,
  INITIAL_TRACKED_TOPICS,
  TRENDING_ITEMS_DATA,
} from '@/data/socialPlannerMockData';
import { DEFAULT_SUB_ACCOUNT, SECTOR_LABELS, getSectorCopy } from '@/config/sectorPresets';
import { BusinessSector, SubAccountContext } from '@/types/subAccount';
import {
  AlertRuleConfig,
  CalendarMode,
  PlannerTab,
  ScheduledSocialPost,
  SocialNetwork,
  SocialPostStatus,
  TrackedTopic,
} from '@/types/socialPlanner';
import { WorkspaceAccount } from '@/types/accountSwitcher';
import { PrincipalDashboardSwitcher } from '@/components/accountSwitcher';
import { SocialCalendarGrid } from './SocialCalendarGrid';
import { PostQuickEditDrawer } from './PostQuickEditDrawer';

const ALL_NETWORKS: SocialNetwork[] = ['FB', 'IG', 'TH', 'LI', 'X', 'GBP', 'PI', 'TT'];

function normalizeSector(raw: string): BusinessSector {
  if (raw === 'standard') return 'general';
  if (raw === 'livestock_agri') return 'agriculture_livestock';
  if (raw === 'hardware_retail') return 'hardware_store';
  if (raw === 'music_creative') return 'music_studio';
  const valid: BusinessSector[] = [
    'general',
    'healthcare',
    'ecommerce',
    'agriculture_livestock',
    'hardware_store',
    'music_studio',
    'architecture',
  ];
  if (valid.includes(raw as BusinessSector)) {
    return raw as BusinessSector;
  }
  return 'general';
}

function normalizePostStatus(status: unknown): SocialPostStatus {
  if (status === 'En_attente' || status === 'En attente') return 'En attente';
  if (status === 'Publié' || status === 'Publie') return 'Publié';
  if (status === 'Brouillon') return 'Brouillon';
  return 'Programmé';
}

interface MultiBusinessSocialPlannerProps {
  initialSubAccount?: SubAccountContext;
  onAccountChange?: (account: SubAccountContext) => void;
}

export function MultiBusinessSocialPlanner({
  initialSubAccount = DEFAULT_SUB_ACCOUNT,
  onAccountChange,
}: MultiBusinessSocialPlannerProps = {}) {
  const [subAccount, setSubAccount] = useState<SubAccountContext>(initialSubAccount);
  const sectorCopy = getSectorCopy(subAccount.sector);

  const [posts, setPosts] = useState<ScheduledSocialPost[]>(INITIAL_SOCIAL_POSTS);
  const [activeTab, setActiveTab] = useState<PlannerTab>('planner');
  const [calendarMode, setCalendarMode] = useState<CalendarMode>('queue');
  const [channelFilter, setChannelFilter] = useState<'ALL' | SocialNetwork>('ALL');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [draftTitle, setDraftTitle] = useState<string>('');
  const [draftBody, setDraftBody] = useState<string>('');
  const [draftChannels, setDraftChannels] = useState<SocialNetwork[]>(['FB', 'IG', 'LI']);
  const [draftTime, setDraftTime] = useState<string>('10:00');
  const [editingPost, setEditingPost] = useState<ScheduledSocialPost | null>(null);

  const [topicQuery, setTopicQuery] = useState<string>('');
  const [topics, setTopics] = useState<TrackedTopic[]>(INITIAL_TRACKED_TOPICS);
  const [alerts, setAlerts] = useState<AlertRuleConfig[]>(INITIAL_ALERT_RULES);
  const [selectedAlertId, setSelectedAlertId] = useState<string>(
    INITIAL_ALERT_RULES[0]?.id || 'alert-1',
  );
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);
  const [isLoadingPosts, setIsLoadingPosts] = useState<boolean>(false);

  const selectedAlert =
    alerts.find((a) => a.id === selectedAlertId) ?? alerts[0] ?? INITIAL_ALERT_RULES[0]!;
  const filteredPosts = posts.filter(
    (post) => channelFilter === 'ALL' || post.channels.includes(channelFilter),
  );

  // Charger les publications de l'espace de travail actif
  const fetchPosts = useCallback(async (workspaceId: string) => {
    setIsLoadingPosts(true);
    try {
      const res = await fetch(`/api/social/posts?workspaceId=${encodeURIComponent(workspaceId)}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.posts) && data.posts.length > 0) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const mapped: ScheduledSocialPost[] = data.posts.map((p: any) => ({
            id: p.id || p.externalCode,
            slotLabel: p.slotLabel || '#1',
            dateText: p.dateText || 'Demain',
            timeText: p.timeText || '10:00',
            timezone: p.timezone || 'GMT+0',
            channels: Array.isArray(p.channels) ? p.channels : ['FB', 'IG'],
            status: normalizePostStatus(p.status),
            ownerName: p.ownerName || 'Koné Noko',
            ownerRole: p.ownerRole || 'Admin',
            title: p.title || 'Publication',
            excerpt: p.excerpt || '',
            mediaSummary: p.mediaSummary || '1 visuel',
            linkedCampaign: p.linkedCampaign ?? undefined,
          }));
          setPosts(mapped);
          return;
        }
      }
    } catch (err) {
      console.warn('Erreur lors du chargement des posts API:', err);
    } finally {
      setIsLoadingPosts(false);
    }
  }, []);

  // Charger la veille et les alertes de l'espace actif
  const fetchIntelligence = useCallback(
    async (workspaceId: string) => {
      try {
        const res = await fetch(
          `/api/social/intelligence-and-alerts?workspaceId=${encodeURIComponent(workspaceId)}`,
        );
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.topics) && data.topics.length > 0) {
            setTopics(data.topics);
          }
          if (Array.isArray(data.alerts) && data.alerts.length > 0) {
            setAlerts(data.alerts);
            if (!data.alerts.some((a: AlertRuleConfig) => a.id === selectedAlertId)) {
              setSelectedAlertId(data.alerts[0].id);
            }
          }
        }
      } catch (err) {
        console.warn('Erreur lors du chargement de la veille API:', err);
      }
    },
    [selectedAlertId],
  );

  // Synchronisation lors du changement de sous-compte
  useEffect(() => {
    if (subAccount?.id) {
      fetchPosts(subAccount.id);
      fetchIntelligence(subAccount.id);
    }
  }, [subAccount?.id, fetchPosts, fetchIntelligence]);

  // Gestionnaire de changement de sous-compte via AccountSwitcher
  const handleActiveAccountChange = (account: WorkspaceAccount) => {
    const nextSector = normalizeSector(account.sector);
    const updatedSubAccount: SubAccountContext = {
      id: account.code || account.id,
      name: account.name,
      sector: nextSector,
      timezone: account.timezone || 'GMT+0',
    };
    setSubAccount(updatedSubAccount);
    onAccountChange?.(updatedSubAccount);
    setBannerNotice(
      `Espace actif : ${account.name} (${account.sectorLabel || SECTOR_LABELS[nextSector]}) • ${account.timezone}`,
    );
  };

  const toggleDraftChannel = (net: SocialNetwork) => {
    setDraftChannels((prev) =>
      prev.includes(net) ? prev.filter((c) => c !== net) : [...prev, net],
    );
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftBody.trim() || draftChannels.length === 0) return;

    const payload = {
      workspaceId: subAccount.id,
      slotLabel: `#${posts.length + 1}`,
      dateText: 'Aujourd’hui · 27 Nov. 2026',
      timeText: draftTime,
      timezone: subAccount.timezone,
      channels: draftChannels,
      status: 'Programmé',
      ownerName: 'Koné Noko',
      ownerRole: 'Admin',
      title: draftTitle.trim() || draftBody.trim().slice(0, 68),
      excerpt: draftBody.trim(),
      mediaSummary: 'Prêt pour diffusion',
    };

    let created: ScheduledSocialPost = {
      id: `PUB-2026-${Math.floor(1400 + Math.random() * 599)}`,
      ...payload,
      status: 'Programmé',
    };

    try {
      const res = await fetch('/api/social/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.post) {
          created = {
            id: data.post.id || data.post.externalCode,
            slotLabel: data.post.slotLabel,
            dateText: data.post.dateText,
            timeText: data.post.timeText,
            timezone: data.post.timezone,
            channels: data.post.channels,
            status: normalizePostStatus(data.post.status),
            ownerName: data.post.ownerName,
            ownerRole: data.post.ownerRole,
            title: data.post.title,
            excerpt: data.post.excerpt,
            mediaSummary: data.post.mediaSummary,
            linkedCampaign: data.post.linkedCampaign ?? undefined,
          };
        }
      }
    } catch (err) {
      console.warn('Création API post échouée, conservation locale:', err);
    }

    setPosts((prev) => [created, ...prev]);
    setDraftTitle('');
    setDraftBody('');
    setIsModalOpen(false);
    setBannerNotice(`Publication programmée à ${draftTime} (${subAccount.timezone}).`);
  };

  const handleUpdatePost = async (updated: ScheduledSocialPost) => {
    setPosts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setEditingPost(null);
    setBannerNotice(
      `Publication #${updated.id} mise à jour (${updated.timeText} • ${updated.status}).`,
    );

    try {
      await fetch('/api/social/posts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: updated.id,
          title: updated.title,
          excerpt: updated.excerpt,
          timeText: updated.timeText,
          channels: updated.channels,
          status: updated.status,
        }),
      });
    } catch (err) {
      console.warn('Mise à jour API post échouée:', err);
    }
  };

  const handleMovePost = async (postId: string, targetDateText: string, targetIsoDate: string) => {
    const targetPost = posts.find((p) => p.id === postId);
    const nextStatus =
      targetPost?.status === 'Brouillon' ? 'Programmé' : targetPost?.status || 'Programmé';

    setPosts((prev) =>
      prev.map((item) => {
        if (item.id !== postId) return item;
        return {
          ...item,
          dateText: `${targetDateText} (${targetIsoDate})`,
          status: nextStatus,
        };
      }),
    );
    setBannerNotice(`Publication déplacée vers ${targetDateText} (${subAccount.timezone}).`);

    try {
      await fetch('/api/social/posts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: postId,
          dateText: `${targetDateText} (${targetIsoDate})`,
          isoDate: targetIsoDate,
          status: nextStatus,
        }),
      });
    } catch (err) {
      console.warn('Déplacement API post échoué:', err);
    }
  };

  const handleDeletePost = async (postId: string) => {
    setPosts((prev) => prev.filter((item) => item.id !== postId));
    setEditingPost(null);
    setBannerNotice('Publication retirée de la file.');

    try {
      await fetch(`/api/social/posts?id=${encodeURIComponent(postId)}`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.warn('Suppression API post échouée:', err);
    }
  };

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicQuery.trim()) return;

    const keyword = topicQuery.trim();
    setTopicQuery('');

    let newTopic: TrackedTopic = {
      id: `top-${Date.now()}`,
      keyword,
      networks: ['FB', 'IG', 'LI', 'X'],
      createdBy: 'Koné Noko',
      createdDate: '27 Nov. 2026',
      trendScore: 'Nouveau suivi',
    };

    try {
      const res = await fetch('/api/social/intelligence-and-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: subAccount.id,
          keyword,
          networks: newTopic.networks,
          createdBy: newTopic.createdBy,
          createdDate: newTopic.createdDate,
          trendScore: newTopic.trendScore,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.topic) {
          newTopic = data.topic;
        }
      }
    } catch (err) {
      console.warn('Ajout sujet API échoué:', err);
    }

    setTopics((prev) => [newTopic, ...prev]);
    setBannerNotice(`Sujet « ${keyword} » ajouté à la veille.`);
  };

  const updateAlert = async (patch: Partial<AlertRuleConfig>) => {
    setAlerts((prev) =>
      prev.map((item) => (item.id === selectedAlert.id ? { ...item, ...patch } : item)),
    );

    try {
      await fetch('/api/social/intelligence-and-alerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedAlert.id,
          ...patch,
        }),
      });
    } catch (err) {
      console.warn('Mise à jour alerte API échouée:', err);
    }
  };

  return (
    <div className="space-y-5">
      {/* Barre de changement de sous-compte et d'espace de travail */}
      <PrincipalDashboardSwitcher onActiveAccountChange={handleActiveAccountChange} />

      {/* En-tête standard multi-métiers */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">
              Planificateur Social
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F0FDFA] text-[#00685f] border border-teal-200">
              {subAccount.name} ({subAccount.id}) • {subAccount.timezone}
            </span>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
              Secteur : {SECTOR_LABELS[subAccount.sector] || subAccount.sector}
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Espace métier configuré pour :{' '}
            <span className="font-semibold text-slate-800">{SECTOR_LABELS[subAccount.sector]}</span>
            . Audience cible :{' '}
            <span className="text-[#00685f] font-medium">{sectorCopy.audienceLabel}</span>.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('planner')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                activeTab === 'planner'
                  ? 'bg-[#00685f] text-white font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Calendrier & File ({posts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('intelligence')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                activeTab === 'intelligence'
                  ? 'bg-[#00685f] text-white font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Veille & Tendances ({topics.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('alerts')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                activeTab === 'alerts'
                  ? 'bg-[#00685f] text-white font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Alertes ({alerts.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="h-9 px-4 rounded-lg bg-[#00685f] hover:bg-[#0F766E] text-white text-xs font-semibold shadow-xs transition-colors"
          >
            + Créer un post
          </button>
        </div>
      </div>

      {bannerNotice && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
          <span>{bannerNotice}</span>
          <button
            type="button"
            onClick={() => setBannerNotice(null)}
            className="font-semibold text-emerald-700 hover:text-emerald-900"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Onglet 1 : Calendrier & File */}
      {activeTab === 'planner' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => setChannelFilter('ALL')}
                className={`h-7 px-3 rounded-lg text-xs font-medium transition-colors ${
                  channelFilter === 'ALL'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Tous ({posts.length})
              </button>
              {ALL_NETWORKS.map((net) => (
                <button
                  key={net}
                  type="button"
                  onClick={() => setChannelFilter(net)}
                  className={`h-7 px-2.5 rounded-lg text-xs font-mono font-semibold transition-colors ${
                    channelFilter === net
                      ? 'bg-[#00685f] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {net}
                </button>
              ))}
            </div>

            <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
              {(
                [
                  { id: 'queue', label: 'File' },
                  { id: 'week', label: 'Semaine' },
                  { id: 'month', label: 'Mois' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCalendarMode(m.id)}
                  className={`px-3 py-1 rounded-md font-medium transition-colors ${
                    calendarMode === m.id
                      ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {isLoadingPosts ? (
            <div className="p-12 text-center text-xs text-slate-500 bg-white border border-slate-200 rounded-xl">
              Chargement des publications de l&apos;espace...
            </div>
          ) : calendarMode === 'queue' ? (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs divide-y divide-slate-100">
              {filteredPosts.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  Aucune publication programmée pour ce filtre.
                </div>
              ) : (
                filteredPosts.map((post) => (
                  <div
                    key={post.id}
                    className="p-4 hover:bg-slate-50/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors"
                  >
                    <div
                      onClick={() => setEditingPost(post)}
                      className="flex items-start gap-3.5 min-w-0 cursor-pointer flex-1"
                    >
                      <span className="w-7 h-7 rounded-lg bg-[#F0FDFA] border border-teal-200 text-[#00685f] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                        {post.slotLabel}
                      </span>
                      <div className="w-20 shrink-0 text-center py-1 px-2 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="block font-mono text-xs font-bold text-slate-900 tabular-nums">
                          {post.timeText}
                        </span>
                        <span className="block text-[10px] text-slate-500">{post.timezone}</span>
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {post.channels.map((ch) => (
                            <span
                              key={ch}
                              className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-800 border border-slate-200"
                            >
                              {ch}
                            </span>
                          ))}
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {post.status}
                          </span>
                          <span className="text-xs text-slate-500">{post.dateText}</span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {post.title}
                        </p>
                        <p className="text-xs text-slate-600 line-clamp-1">{post.excerpt}</p>
                        <div className="text-[11px] text-slate-500">
                          {post.mediaSummary} • Cible : {sectorCopy.audienceLabel}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-xs text-slate-600 text-right mr-2 hidden sm:block">
                        {post.ownerName} ({post.ownerRole})
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingPost(post)}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-red-50 hover:text-red-700 text-xs font-medium text-slate-600 transition-colors"
                      >
                        Retirer
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <SocialCalendarGrid
              mode={calendarMode}
              posts={filteredPosts}
              timezone={subAccount.timezone}
              onCreateInSlot={(dateLabel, timeText) => {
                setDraftTime(timeText);
                setIsModalOpen(true);
                setBannerNotice(
                  `Créneau sélectionné : ${dateLabel} à ${timeText} (${subAccount.timezone}).`,
                );
              }}
              onSelectPost={(post) => setEditingPost(post)}
              onMovePost={handleMovePost}
            />
          )}
        </div>
      )}

      {/* Onglet 2 : Veille & Tendances */}
      {activeTab === 'intelligence' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
            <form onSubmit={handleAddTopic} className="flex items-center gap-2.5">
              <input
                type="text"
                value={topicQuery}
                onChange={(e) => setTopicQuery(e.target.value)}
                placeholder="Suivre un mot-clé, produit, service ou hashtag..."
                className="flex-1 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs"
              />
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#00685f] hover:bg-[#0F766E] text-white text-xs font-semibold transition-colors"
              >
                + Ajouter
              </button>
            </form>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl text-xs">
              {topics.map((t) => (
                <div key={t.id} className="p-3 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="font-semibold text-slate-900 block">{t.keyword}</span>
                    <span className="text-[10px] text-slate-400">
                      Réseaux : {t.networks.join(', ')} • {t.createdBy} ({t.createdDate})
                    </span>
                  </div>
                  <span className="font-semibold text-[#00685f]">{t.trendScore}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {TRENDING_ITEMS_DATA.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1 shadow-xs"
              >
                <p className="font-bold text-slate-900">{item.topic}</p>
                <p className="text-[11px] text-slate-500">{item.source}</p>
                <p className="text-[11px] font-semibold text-[#00685f]">{item.volumeLabel}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Onglet 3 : Alertes */}
      {activeTab === 'alerts' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 shadow-xs text-xs">
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              {alerts.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedAlertId(r.id)}
                  className={`px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                    r.id === selectedAlert.id
                      ? 'border-[#00685f] bg-[#F0FDFA] text-[#00685f] font-semibold'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {r.name}
                </button>
              ))}
            </div>

            <div>
              <label className="block font-semibold text-slate-800 mb-1">
                Nom de l&apos;alerte
              </label>
              <input
                type="text"
                value={selectedAlert.name}
                onChange={(e) => updateAlert({ name: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-800 mb-1">Destinataires</label>
              <input
                type="text"
                value={selectedAlert.recipients}
                onChange={(e) => updateAlert({ recipients: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200"
              />
            </div>
          </div>

          <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              Aperçu de notification
            </span>
            <p className="font-bold text-slate-900 text-sm">{selectedAlert.previewHeadline}</p>
            <p className="font-semibold text-slate-800">
              {selectedAlert.previewMetricValue} • {selectedAlert.previewDelta}
            </p>
            <p className="text-slate-600">{selectedAlert.previewDriver}</p>
            <p className="text-slate-500 italic">{selectedAlert.previewQuote}</p>
          </div>
        </div>
      )}

      {/* Modale création de post */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleCreatePost}
            className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Créer une publication</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ALL_NETWORKS.map((net) => {
                const active = draftChannels.includes(net);
                return (
                  <button
                    key={net}
                    type="button"
                    onClick={() => toggleDraftChannel(net)}
                    className={`px-2.5 py-1 rounded-lg font-mono font-semibold border transition-colors ${
                      active
                        ? 'bg-[#F0FDFA] text-[#00685f] border-[#00685f]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {net}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="Titre (optionnel)"
              className="w-full h-9 px-3 rounded-lg border border-slate-200"
            />

            <textarea
              rows={4}
              required
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              placeholder="Contenu de votre publication..."
              className="w-full p-3 rounded-lg border border-slate-200"
            />

            <input
              type="text"
              value={draftTime}
              onChange={(e) => setDraftTime(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
            />

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="h-9 px-4 rounded-lg bg-slate-100 text-slate-700 font-medium hover:bg-slate-200 transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#00685f] hover:bg-[#0F766E] text-white font-semibold transition-colors"
              >
                Programmer le post
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tiroir d'édition rapide latérale */}
      <PostQuickEditDrawer
        post={editingPost}
        onClose={() => setEditingPost(null)}
        onSave={handleUpdatePost}
        onDelete={handleDeletePost}
      />
    </div>
  );
}
