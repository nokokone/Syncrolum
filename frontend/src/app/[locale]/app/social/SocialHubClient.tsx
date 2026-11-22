'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { MarketingNav } from '@/components/app/MarketingNav';
import {
  Share2,
  Plus,
  Trash2,
  Clock,
  CheckCircle2,
  Facebook,
  Instagram,
  Twitter,
  Linkedin,
  Music2,
  MapPin,
  Send,
  Search,
  Sparkles,
  X,
  ChevronLeft,
  ChevronRight,
  Check,
  LayoutGrid,
  List,
  ArrowUpRight,
  Youtube,
  Radio,
  Sliders,
  MessageSquare,
  MoreVertical,
  RefreshCw,
} from 'lucide-react';

function RedditIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.56 1.25 1.25a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.703zM9.25 12C8.56 12 8 12.56 8 13.25c0 .688.56 1.25 1.25 1.25.688 0 1.25-.562 1.25-1.25 0-.69-.562-1.25-1.25-1.25zm5.5 0c-.688 0-1.25.56-1.25 1.25 0 .688.562 1.25 1.25 1.25.69 0 1.25-.562 1.25-1.25 0-.69-.56-1.25-1.25-1.25zm-5.465 4.02a.49.49 0 0 0-.08.685c.66.86 1.69 1.3 2.795 1.3 1.104 0 2.134-.44 2.794-1.3a.488.488 0 0 0-.08-.685.49.49 0 0 0-.685.08c-.468.61-1.23.925-2.03.925-.8 0-1.56-.315-2.03-.925a.49.49 0 0 0-.684-.08z" />
    </svg>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
    </svg>
  );
}

export type Platform = 'facebook' | 'instagram' | 'twitter' | 'linkedin' | 'tiktok' | 'gmb';
export type PostStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'FAILED';

export interface SocialPostItem {
  id: string;
  platform: Platform;
  caption: string;
  mediaUrls: string[];
  linkUrl: string | null;
  status: PostStatus;
  scheduledAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  connectionId: string | null;
}

export interface SocialConnectionItem {
  id: string;
  platform: string;
  accountName: string;
  accountId: string;
  isActive: boolean;
  totalPublished: number;
  totalFailed: number;
  lastPublishAt: string | null;
  createdAt: string;
}

export interface SocialListeningAlertItem {
  id: string;
  name: string;
  watchedMetrics: string[];
  sensitivity: 'MAJOR_SPIKES' | 'BALANCED' | 'CATCH_ALL';
  frequency: 'DAILY' | 'WEEKLY';
  recipientEmails: string[];
  isActive: boolean;
  lastTriggeredAt: string | null;
  createdAt: string;
}

export interface SocialTopicItem {
  id: string;
  title: string;
  networks: string[];
  createdById?: string;
  createdByName?: string;
  lastMentions?: number;
  sentimentScore?: number;
  lastSyncedAt?: string | null;
  alerts?: SocialListeningAlertItem[];
  alertConfig?:
    | {
        name?: string;
        watchedMetrics?: string[];
        sensitivity?: 'MAJOR_SPIKES' | 'BALANCED' | 'CATCH_ALL';
        frequency?: 'DAILY' | 'WEEKLY';
        recipientEmails?: string[];
      }
    | undefined;
  createdAt: string;
}

export interface SocialCommentItem {
  id: string;
  platform: string;
  authorName: string;
  authorAvatar: string | null;
  content: string;
  sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  replyText: string | null;
  repliedAt: string | null;
  createdAt: string;
}

interface SocialHubClientProps {
  initialPosts: SocialPostItem[];
  initialConnections: SocialConnectionItem[];
  initialTopics: SocialTopicItem[];
  initialComments: SocialCommentItem[];
  initialQuota?: { usedToday: number; limit: number } | undefined;
  orgSlug: string;
  userEmail: string;
}

const FALLBACK_CONFIG = {
  label: 'Social',
  icon: Share2,
  color: 'text-indigo-600',
  bg: 'bg-indigo-50',
};

const PLATFORM_CONFIG: Record<
  string,
  { label: string; icon: React.ComponentType<{ className?: string }>; color: string; bg: string }
> = {
  facebook: { label: 'Facebook', icon: Facebook, color: 'text-blue-600', bg: 'bg-blue-50' },
  instagram: { label: 'Instagram', icon: Instagram, color: 'text-pink-600', bg: 'bg-pink-50' },
  twitter: { label: 'Twitter / X', icon: Twitter, color: 'text-sky-600', bg: 'bg-sky-50' },
  linkedin: { label: 'LinkedIn', icon: Linkedin, color: 'text-indigo-600', bg: 'bg-indigo-50' },
  tiktok: { label: 'TikTok', icon: Music2, color: 'text-slate-900', bg: 'bg-slate-100' },
  youtube: { label: 'YouTube', icon: Youtube, color: 'text-red-600', bg: 'bg-red-50' },
  gmb: {
    label: 'Google Business',
    icon: MapPin,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
  },
};

function getPlatformConfig(platform: string) {
  return PLATFORM_CONFIG[platform] ?? FALLBACK_CONFIG;
}

interface NavTabItem {
  id: 'PLANNER' | 'CONTENT' | 'COMMENTS' | 'STATISTICS' | 'INTELLIGENCE' | 'SETTINGS';
  label: string;
  isBeta?: boolean;
}

const NAV_TABS: NavTabItem[] = [
  { id: 'PLANNER', label: 'Planner' },
  { id: 'CONTENT', label: 'Content' },
  { id: 'COMMENTS', label: 'Comments' },
  { id: 'STATISTICS', label: 'Statistics' },
  { id: 'INTELLIGENCE', label: 'Social Intelligence', isBeta: true },
  { id: 'SETTINGS', label: 'Settings' },
];

export function SocialHubClient({
  initialPosts,
  initialConnections,
  initialTopics,
  initialComments,
  initialQuota,
  orgSlug: _orgSlug,
  userEmail,
}: SocialHubClientProps) {
  // Navigation
  const [activeTab, setActiveTab] = useState<
    'PLANNER' | 'CONTENT' | 'COMMENTS' | 'STATISTICS' | 'INTELLIGENCE' | 'SETTINGS'
  >('INTELLIGENCE');

  // Quota & Ingestion State (Upstash Redis)
  const [quota, setQuota] = useState(initialQuota ?? { usedToday: 4, limit: 100 });
  const [isSyncingTopicId, setIsSyncingTopicId] = useState<string | null>(null);

  // Posts State
  const [posts, setPosts] = useState<SocialPostItem[]>(initialPosts);
  const [connections] = useState<SocialConnectionItem[]>(initialConnections);
  const [contentFilter, setContentFilter] = useState<string>('ALL');

  // Modals
  const [isNewPostOpen, setIsNewPostOpen] = useState(false);
  const [isSocialsModalOpen, setIsSocialsModalOpen] = useState(false);

  // New Post Form State
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(['linkedin']);
  const [postCaption, setPostCaption] = useState('');
  const [postMediaUrl, setPostMediaUrl] = useState('');
  const [postScheduleDate, setPostScheduleDate] = useState('');
  const [isGeneratingAiPost, setIsGeneratingAiPost] = useState(false);
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);

  // Social Intelligence State
  const [intelligenceSubTab, setIntelligenceSubTab] = useState<'EXPLORE' | 'TRENDS'>('EXPLORE');
  const [searchQuery, setSearchQuery] = useState('');
  const [topics, setTopics] = useState<SocialTopicItem[]>(initialTopics);
  const [topicFilter, setTopicFilter] = useState('');
  const [isCreateTopicOpen, setIsCreateTopicOpen] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [editingAlertTopic, setEditingAlertTopic] = useState<SocialTopicItem | null>(null);

  // Alert Config State (for split modal)
  const [alertName, setAlertName] = useState('New alert');
  const [alertSensitivity, setAlertSensitivity] = useState<
    'MAJOR_SPIKES' | 'BALANCED' | 'CATCH_ALL'
  >('BALANCED');
  const [alertFrequency, setAlertFrequency] = useState<'DAILY' | 'WEEKLY'>('DAILY');
  const [alertSendTo, setAlertSendTo] = useState(userEmail);

  // Comments State
  const [comments, setComments] = useState<SocialCommentItem[]>(initialComments);
  const [activeReplyCommentId, setActiveReplyCommentId] = useState<string | null>(null);
  const [replyInput, setReplyInput] = useState('');
  const [generatingReplyForId, setGeneratingReplyForId] = useState<string | null>(null);

  // Settings State
  const [timezone, setTimezone] = useState('Africa/Abidjan');
  const [requireApproval, setRequireApproval] = useState(false);

  // Trending Catalog
  const trendingNow = [
    {
      keyword: 'spurs vs coventry',
      category: 'Trending on Google',
      source: 'Google',
      metric: '25.8K Search',
      icon: 'G',
    },
    {
      keyword: 'posiciones de unión...',
      category: 'Trending on Google',
      source: 'Google',
      metric: '20K Search',
      icon: 'G',
    },
    {
      keyword: 'Jailer 2',
      category: 'Wikipedia pageviews',
      source: 'Wikipedia',
      metric: '321.9K Views',
      icon: 'W',
    },
    {
      keyword: 'Elizabeth Holmes',
      category: 'Wikipedia pageviews',
      source: 'Wikipedia',
      metric: '301.3K Views',
      icon: 'W',
    },
    {
      keyword: 'spring nails',
      category: 'Trending on Pinterest',
      source: 'Pinterest',
      metric: '1015 Pins',
      icon: 'P',
    },
    {
      keyword: 'spring outfits',
      category: 'Trending on Pinterest',
      source: 'Pinterest',
      metric: '946 Pins',
      icon: 'P',
    },
  ];

  // Helper: Open Edit Alert Modal
  const openEditAlert = (topic: SocialTopicItem) => {
    setEditingAlertTopic(topic);
    const existingAlert = topic.alerts?.[0];
    setAlertName(existingAlert?.name || topic.alertConfig?.name || `Alerte ${topic.title}`);
    setAlertSensitivity(
      (existingAlert?.sensitivity as 'MAJOR_SPIKES' | 'BALANCED' | 'CATCH_ALL') ||
        (topic.alertConfig?.sensitivity as 'MAJOR_SPIKES' | 'BALANCED' | 'CATCH_ALL') ||
        'BALANCED',
    );
    setAlertFrequency(existingAlert?.frequency || topic.alertConfig?.frequency || 'DAILY');
    const existingEmail =
      existingAlert?.recipientEmails?.[0] || topic.alertConfig?.recipientEmails?.[0] || userEmail;
    setAlertSendTo(existingEmail);
  };

  // Helper: Save Alert Config
  const handleSaveAlert = async () => {
    if (!editingAlertTopic) return;
    try {
      const updatedConfig = {
        name: alertName,
        watchedMetrics: ['MENTIONS', 'NEGATIVE_SENTIMENT'],
        sensitivity: alertSensitivity,
        frequency: alertFrequency,
        recipientEmails: [alertSendTo],
      };

      await api(`/api/syncrolum/social/topics/${editingAlertTopic.id}`, {
        method: 'PATCH',
        body: { alertConfig: updatedConfig },
      });

      setTopics((prev) =>
        prev.map((t) =>
          t.id === editingAlertTopic.id
            ? {
                ...t,
                alertConfig: updatedConfig,
                alerts: [
                  {
                    id: t.alerts?.[0]?.id || `alert-${Date.now()}`,
                    name: updatedConfig.name,
                    watchedMetrics: updatedConfig.watchedMetrics,
                    sensitivity: updatedConfig.sensitivity,
                    frequency: updatedConfig.frequency,
                    recipientEmails: updatedConfig.recipientEmails,
                    isActive: true,
                    lastTriggeredAt: null,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : t,
        ),
      );
      setEditingAlertTopic(null);
      alert('Alerte mise à jour avec succès.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur de sauvegarde');
    }
  };

  // Helper: Create Listening Topic
  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicTitle.trim()) return;
    try {
      const res = await api<{
        ok: boolean;
        topic: SocialTopicItem;
        quota?: { usedToday: number; limit: number };
      }>('/api/syncrolum/social/topics', {
        method: 'POST',
        body: { title: newTopicTitle.trim() },
      });
      setTopics((prev) => [res.topic, ...prev]);
      if (res.quota) setQuota(res.quota);
      setNewTopicTitle('');
      setIsCreateTopicOpen(false);
      openEditAlert(res.topic);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur lors de la création du sujet');
    }
  };

  // Helper: Explore Search / Create (Screenshot 5)
  const handleExploreSearch = async () => {
    if (!searchQuery.trim()) return;
    const existing = topics.find((t) => t.title.toLowerCase() === searchQuery.trim().toLowerCase());
    if (existing) {
      setTopicFilter(existing.title);
      openEditAlert(existing);
      return;
    }
    try {
      const res = await api<{
        ok: boolean;
        topic: SocialTopicItem;
        quota?: { usedToday: number; limit: number };
      }>('/api/syncrolum/social/topics', {
        method: 'POST',
        body: { title: searchQuery.trim() },
      });
      setTopics((prev) => [res.topic, ...prev]);
      if (res.quota) setQuota(res.quota);
      openEditAlert(res.topic);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur lors de la recherche du sujet');
    }
  };

  // Helper: Synchronize Topic Mentions & Sentiment (Free feeds + Gemini Flash)
  const handleSyncTopic = async (topicId: string) => {
    setIsSyncingTopicId(topicId);
    try {
      const res = await api<{
        ok: boolean;
        result: { mentions: number; sentimentScore: number; alertsTriggered: number };
        quota?: { usedToday: number; limit: number };
      }>(`/api/syncrolum/social/topics/${topicId}/sync`, { method: 'POST' });

      setTopics((prev) =>
        prev.map((t) =>
          t.id === topicId
            ? {
                ...t,
                lastMentions: res.result.mentions,
                sentimentScore: res.result.sentimentScore,
                lastSyncedAt: new Date().toISOString(),
              }
            : t,
        ),
      );
      if (res.quota) setQuota(res.quota);
      alert(
        res.result.alertsTriggered > 0
          ? `Synchronisation terminée ! ${res.result.alertsTriggered} alerte(s) email envoyée(s) (seuil franchi).`
          : 'Synchronisation terminée ! Métriques et sentiment mis à jour via les flux gratuits.',
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Échec de la synchronisation');
    } finally {
      setIsSyncingTopicId(null);
    }
  };

  // Helper: Delete Topic
  const handleDeleteTopic = async (id: string) => {
    if (!confirm('Supprimer ce sujet de veille ?')) return;
    try {
      await api(`/api/syncrolum/social/topics/${id}`, { method: 'DELETE' });
      setTopics((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur de suppression');
    }
  };

  // Helper: Transform Trend into AI Post (Syncrolum Bonus Feature)
  const handleTransformTrendToPost = async (keyword: string) => {
    setIsGeneratingAiPost(true);
    try {
      const res = await api<{ ok: boolean; caption: string; suggestedPlatform: Platform }>(
        '/api/syncrolum/social/trends/ai-post',
        {
          method: 'POST',
          body: { keyword, platform: selectedPlatforms[0] || 'linkedin' },
        },
      );
      setPostCaption(res.caption);
      setIsNewPostOpen(true);
      setActiveTab('CONTENT');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur génération IA');
    } finally {
      setIsGeneratingAiPost(false);
    }
  };

  // Helper: AI Post Generator from prompt
  const handleGeneratePostAi = async () => {
    if (!postCaption.trim()) {
      alert("Veuillez saisir une idée ou un mot-clé dans la zone de texte d'abord.");
      return;
    }
    setIsGeneratingAiPost(true);
    try {
      const res = await api<{ ok: boolean; caption: string }>(
        '/api/syncrolum/social/trends/ai-post',
        {
          method: 'POST',
          body: { keyword: postCaption.trim(), platform: selectedPlatforms[0] || 'linkedin' },
        },
      );
      setPostCaption(res.caption);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur IA');
    } finally {
      setIsGeneratingAiPost(false);
    }
  };

  // Helper: Submit New Post
  const handleSavePost = async (status: 'DRAFT' | 'SCHEDULED') => {
    if (!postCaption.trim()) {
      alert('Veuillez saisir un texte pour votre publication.');
      return;
    }
    setIsSubmittingPost(true);
    try {
      const platformToUse = selectedPlatforms[0] || 'linkedin';
      const res = await api<{ post: SocialPostItem }>('/api/syncrolum/social-posts', {
        method: 'POST',
        body: {
          platform: platformToUse,
          caption: postCaption.trim(),
          mediaUrls: postMediaUrl.trim() ? [postMediaUrl.trim()] : [],
          status,
          scheduledAt:
            status === 'SCHEDULED' && postScheduleDate
              ? new Date(postScheduleDate).toISOString()
              : undefined,
        },
      });

      setPosts((prev) => [res.post, ...prev]);
      setIsNewPostOpen(false);
      setPostCaption('');
      setPostMediaUrl('');
      setPostScheduleDate('');
      alert(status === 'SCHEDULED' ? 'Publication programmée !' : 'Brouillon sauvegardé.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur enregistrement');
    } finally {
      setIsSubmittingPost(false);
    }
  };

  // Helper: AI Comment Reply
  const handleAiCommentReply = (comment: SocialCommentItem) => {
    setGeneratingReplyForId(comment.id);
    setActiveReplyCommentId(comment.id);
    setTimeout(() => {
      let suggested = '';
      if (comment.sentiment === 'POSITIVE') {
        suggested = `Merci infiniment ${comment.authorName} ! Ravi que cela vous apporte de la valeur. Si vous voulez explorer le système plus en détail, faites-moi signe en message privé ! 🙌`;
      } else if (comment.sentiment === 'NEUTRAL') {
        suggested = `Bonjour ${comment.authorName}, absolument ! Tout est automatisé de bout en bout. N’hésitez pas si vous avez des questions spécifiques.`;
      } else {
        suggested = `Bonjour ${comment.authorName}, merci pour votre retour transparent. Notre équipe est à votre disposition pour analyser vos besoins et vous aider.`;
      }
      setReplyInput(suggested);
      setGeneratingReplyForId(null);
    }, 600);
  };

  // Helper: Submit Comment Reply
  const handleSendCommentReply = async (commentId: string) => {
    if (!replyInput.trim()) return;
    try {
      await api('/api/syncrolum/social/comments', {
        method: 'POST',
        body: { commentId, replyText: replyInput.trim() },
      });
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? { ...c, replyText: replyInput.trim(), repliedAt: new Date().toISOString() }
            : c,
        ),
      );
      setActiveReplyCommentId(null);
      setReplyInput('');
    } catch (err) {
      alert(err instanceof Error ? err.message : "Erreur lors de l'envoi de la réponse");
    }
  };

  // Filtered Topics
  const filteredTopics = (Array.isArray(topics) ? topics : []).filter((t) =>
    (t.title || '').toLowerCase().includes(topicFilter.toLowerCase()),
  );

  // Filtered Content Posts
  const filteredPosts = (Array.isArray(posts) ? posts : []).filter((p) => {
    if (contentFilter === 'ALL') return true;
    return p.status === contentFilter;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* ───────────────────────────────────────────────────────────────── */}
      {/* NOUVEAU TIER 1 : MARKETING TOP NAVIGATION (FAÇON GOHIGHLEVEL)      */}
      {/* ───────────────────────────────────────────────────────────────── */}
      <MarketingNav active="social" />

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* HEADER FIXE AVEC 6 ONGLETS ET BOUTONS RAPIDES                     */}
      {/* ───────────────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200/90 -mt-6 -mx-6 px-6 pt-5 sticky top-12 z-30 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-blue-600 text-white font-black text-sm">
              <Share2 className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-slate-900 tracking-tight">Social Planner</h1>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => alert("Centre d'assistance et feedbacks")}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer transition-colors"
              title="Centre d'assistance"
            >
              <MessageSquare className="w-4 h-4" />
            </button>
            <button
              onClick={() => setActiveTab('SETTINGS')}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer transition-colors"
              title="Paramètres"
            >
              <Sliders className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsSocialsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:border-slate-300 bg-white text-slate-700 font-bold text-xs shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 text-slate-500" />
              <span>Socials</span>
              {connections.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 font-mono">
                  {connections.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsNewPostOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Post</span>
            </button>
          </div>
        </div>

        {/* 6 Tabs Navigation Bar */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-3 text-xs font-bold whitespace-nowrap transition-all border-b-2 cursor-pointer ${
                  isActive
                    ? 'border-blue-600 text-blue-600 font-black'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <span>{tab.label}</span>
                {tab.isBeta && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-blue-100 text-blue-700">
                    BETA
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* ONGLET 1 : PLANNER (CALENDRIER MENSUEL)                          */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {activeTab === 'PLANNER' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-black text-slate-900">Calendrier de Publication</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Visualisez et planifiez vos publications sur tous vos canaux connectés.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-slate-900 px-2">Novembre 2026</span>
                <button className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Calendar Days Grid */}
            <div className="grid grid-cols-7 gap-px bg-slate-200 rounded-xl overflow-hidden border border-slate-200">
              {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((d) => (
                <div
                  key={d}
                  className="bg-slate-50 p-2 text-center text-[11px] font-bold text-slate-600"
                >
                  {d}
                </div>
              ))}

              {Array.from({ length: 35 }).map((_, idx) => {
                const dayNum = (idx % 30) + 1;
                const isToday = dayNum === 20;
                const dayPosts = (Array.isArray(posts) ? posts : []).filter((p) => {
                  if (!p.scheduledAt) return false;
                  return new Date(p.scheduledAt).getDate() === dayNum;
                });

                return (
                  <div
                    key={idx}
                    onClick={() => {
                      setPostScheduleDate(`2026-11-${String(dayNum).padStart(2, '0')}T10:00`);
                      setIsNewPostOpen(true);
                    }}
                    className={`min-h-[90px] p-2 bg-white hover:bg-blue-50/40 transition-colors cursor-pointer flex flex-col justify-between ${
                      isToday ? 'ring-2 ring-blue-600 ring-inset' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[11px] font-bold ${
                          isToday
                            ? 'w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center'
                            : 'text-slate-600'
                        }`}
                      >
                        {dayNum}
                      </span>
                    </div>

                    <div className="space-y-1 my-1">
                      {dayPosts.map((dp) => (
                        <div
                          key={dp.id}
                          className="p-1 rounded bg-indigo-50 border border-indigo-100 text-[10px] text-indigo-900 truncate font-medium flex items-center gap-1"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" />
                          <span className="truncate">{dp.caption}</span>
                        </div>
                      ))}
                    </div>

                    <div className="text-[10px] text-slate-300 hover:text-blue-600 font-bold self-end">
                      +
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* ONGLET 2 : CONTENT (MÉDIATHÈQUE & POSTS)                          */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {activeTab === 'CONTENT' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm">
            <div className="flex items-center gap-2">
              {(
                [
                  { id: 'ALL', label: 'Tous les posts' },
                  { id: 'SCHEDULED', label: 'Programmés' },
                  { id: 'PUBLISHED', label: 'Publiés' },
                  { id: 'DRAFT', label: 'Brouillons' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setContentFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    contentFilter === f.id
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setIsNewPostOpen(true)}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-xs hover:bg-blue-700 cursor-pointer"
            >
              + Nouveau Post
            </button>
          </div>

          {filteredPosts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center max-w-md mx-auto">
              <Share2 className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-900">
                Aucune publication dans cette vue
              </h3>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Créez un nouveau post ou utilisez notre assistant Copywriter IA pour démarrer.
              </p>
              <button
                onClick={() => setIsNewPostOpen(true)}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs"
              >
                Créer un post
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredPosts.map((post) => {
                const pConfig = getPlatformConfig(post.platform);
                const Icon = pConfig.icon;
                return (
                  <div
                    key={post.id}
                    className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 flex flex-col justify-between space-y-4 hover:border-blue-400 transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${pConfig.bg} ${pConfig.color}`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{pConfig.label}</span>
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            post.status === 'PUBLISHED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : post.status === 'SCHEDULED'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {post.status}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 whitespace-pre-wrap line-clamp-4 leading-relaxed font-sans">
                        {post.caption}
                      </p>
                    </div>

                    <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-[11px] text-slate-400">
                      <span>
                        {post.scheduledAt
                          ? `Prévu le ${new Date(post.scheduledAt).toLocaleDateString('fr-FR')}`
                          : new Date(post.createdAt).toLocaleDateString('fr-FR')}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={async () => {
                            if (!confirm('Supprimer ce post ?')) return;
                            await api(`/api/syncrolum/social-posts/${post.id}`, {
                              method: 'DELETE',
                            });
                            setPosts((prev) => prev.filter((p) => p.id !== post.id));
                          }}
                          className="p-1 rounded text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* ONGLET 3 : COMMENTS (CENTRALISATION & RÉPONSES IA)                */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {activeTab === 'COMMENTS' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-black text-slate-900">
                Boîte de Réception des Commentaires
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Centralisez les commentaires Facebook, Instagram et LinkedIn. Répondez manuellement
                ou avec le Closer IA.
              </p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
              {comments.length} commentaires
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {comments.map((comment) => {
              const pConfig = getPlatformConfig(comment.platform);
              const Icon = pConfig.icon;
              const isReplying = activeReplyCommentId === comment.id;

              return (
                <div key={comment.id} className="py-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center font-bold text-xs text-slate-700 overflow-hidden">
                        {comment.authorAvatar ? (
                          <img
                            src={comment.authorAvatar}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          comment.authorName.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-slate-900">{comment.authorName}</h4>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold ${pConfig.color}`}
                          >
                            <Icon className="w-3 h-3" />
                            <span>{pConfig.label}</span>
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {new Date(comment.createdAt).toLocaleDateString('fr-FR', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        comment.sentiment === 'POSITIVE'
                          ? 'bg-emerald-100 text-emerald-800'
                          : comment.sentiment === 'NEGATIVE'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {comment.sentiment}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 pl-12 leading-relaxed">{comment.content}</p>

                  {/* Replied text if already done */}
                  {comment.replyText && (
                    <div className="ml-12 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-800 space-y-1">
                      <div className="font-bold text-[10px] text-slate-500 uppercase tracking-wider flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Réponse envoyée</span>
                      </div>
                      <p>{comment.replyText}</p>
                    </div>
                  )}

                  {/* Inline reply action box */}
                  <div className="pl-12 pt-1 flex items-center gap-2">
                    {!isReplying && !comment.replyText && (
                      <button
                        onClick={() => {
                          setActiveReplyCommentId(comment.id);
                          setReplyInput('');
                        }}
                        className="text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
                      >
                        Répondre
                      </button>
                    )}

                    {!comment.replyText && (
                      <button
                        onClick={() => handleAiCommentReply(comment)}
                        disabled={generatingReplyForId === comment.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                        <span>
                          {generatingReplyForId === comment.id
                            ? 'Rédaction IA...'
                            : 'Répondre avec l’IA'}
                        </span>
                      </button>
                    )}
                  </div>

                  {isReplying && (
                    <div className="pl-12 space-y-2 pt-2">
                      <textarea
                        rows={2}
                        value={replyInput}
                        onChange={(e) => setReplyInput(e.target.value)}
                        placeholder="Rédigez votre réponse publique..."
                        className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setActiveReplyCommentId(null)}
                          className="px-3 py-1.5 text-xs text-slate-500 font-semibold"
                        >
                          Annuler
                        </button>
                        <button
                          onClick={() => handleSendCommentReply(comment.id)}
                          className="px-4 py-1.5 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700"
                        >
                          Envoyer la réponse
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* ONGLET 4 : STATISTICS (PERFORMANCES & ANALYTICS)                  */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {activeTab === 'STATISTICS' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Portée Estimée (Reach)
              </span>
              <div className="text-2xl font-black text-slate-900">
                {(posts.length * 1420 + 2400).toLocaleString('fr-FR')}
              </div>
              <span className="text-xs text-emerald-600 font-bold mt-1 block">+18% ce mois</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Clics sur Liens
              </span>
              <div className="text-2xl font-black text-slate-900">
                {(posts.length * 184 + 312).toLocaleString('fr-FR')}
              </div>
              <span className="text-xs text-sky-600 font-bold mt-1 block">
                Tunnels & Formulaires
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Taux d&apos;Engagement
              </span>
              <div className="text-2xl font-black text-slate-900">5.4%</div>
              <span className="text-xs text-emerald-600 font-bold mt-1 block">
                Top performance LinkedIn
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Comptes Connectés
              </span>
              <div className="text-2xl font-black text-slate-900">{connections.length}</div>
              <span className="text-xs text-slate-500 mt-1 block">Réseaux actifs</span>
            </div>
          </div>

          {/* Best Posting Times Box */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              <span>Meilleurs Horaires de Publication par Réseau</span>
            </h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-xs font-bold text-indigo-700">LinkedIn</span>
                <div className="text-lg font-black text-slate-900">Mardi & Jeudi • 08:30</div>
                <p className="text-[11px] text-slate-500">
                  Pic d&apos;engagement professionnel B2B
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-xs font-bold text-pink-700">Instagram</span>
                <div className="text-lg font-black text-slate-900">Mercredi & Samedi • 18:00</div>
                <p className="text-[11px] text-slate-500">
                  Fort taux de visionnage carrousels/reels
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-xs font-bold text-blue-700">Facebook</span>
                <div className="text-lg font-black text-slate-900">Dimanche • 20:00</div>
                <p className="text-[11px] text-slate-500">Forte interaction communautaire MLM</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* ONGLET 5 : SOCIAL INTELLIGENCE (BETA) — FAÇON GOHIGHLEVEL         */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {activeTab === 'INTELLIGENCE' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-6">
            {/* Sub-Tabs & Quota Counter */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/60">
                <button
                  onClick={() => setIntelligenceSubTab('EXPLORE')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    intelligenceSubTab === 'EXPLORE'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Explore
                </button>
                <button
                  onClick={() => setIntelligenceSubTab('TRENDS')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    intelligenceSubTab === 'TRENDS'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Social trends
                </button>
              </div>

              <div className="text-xs text-slate-500 font-semibold">
                Total searches/day:{' '}
                <span className="font-bold text-slate-800 font-mono">
                  {quota.usedToday}/{quota.limit}
                </span>
              </div>
            </div>

            {intelligenceSubTab === 'EXPLORE' ? (
              <>
                {/* Explore Search Bar (Screenshot 5) */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">Explore</label>
                  <div className="flex items-center gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search any keywords, brand or hashtags"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleExploreSearch();
                        }}
                        maxLength={100}
                        className="w-full pl-10 pr-16 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                      />
                      <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-mono">
                        {searchQuery.length}/100
                      </span>
                    </div>

                    <button
                      onClick={handleExploreSearch}
                      className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer shrink-0"
                    >
                      Search
                    </button>
                  </div>
                </div>

                {/* Your Topics Section */}
                <div className="pt-4 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-black text-slate-900">Your topics</h3>
                      <p className="text-[11px] text-slate-400">Auto-refreshed daily</p>
                      <p className="text-xs text-slate-500 font-semibold mt-1">
                        Saved topics:{' '}
                        <span className="font-bold text-slate-800 font-mono">
                          {topics.length}/25
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {topics.length > 0 && (
                        <>
                          <button
                            type="button"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
                            title="Grid view"
                          >
                            <LayoutGrid className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-400 transition-colors"
                            title="List view"
                          >
                            <List className="w-3.5 h-3.5" />
                          </button>
                          <div className="relative w-48">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              placeholder="Filter topics..."
                              value={topicFilter}
                              onChange={(e) => setTopicFilter(e.target.value)}
                              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900"
                            />
                          </div>
                        </>
                      )}

                      <button
                        onClick={() => setIsCreateTopicOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-800 font-bold text-xs shadow-xs transition-all cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-blue-600" />
                        <span>Create topic</span>
                      </button>
                    </div>
                  </div>

                  {/* Topics Table or Empty State */}
                  {topics.length === 0 ? (
                    /* Empty state strictly matching Screenshot 4 */
                    <div className="py-14 px-6 rounded-2xl border border-dashed border-slate-200 text-center max-w-lg mx-auto space-y-5">
                      {/* Concentric Social Icons Circle */}
                      <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
                        <div className="absolute inset-0 rounded-full border border-dashed border-slate-300" />
                        <div className="absolute inset-3 rounded-full border border-blue-200/70 animate-ping opacity-40" />

                        {/* Center radar/listening badge */}
                        <div className="w-14 h-14 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shadow-inner z-10">
                          <Radio className="w-6 h-6 animate-pulse" />
                        </div>

                        {/* Orbit icons strictly as Screenshot 4 */}
                        {/* Top: Instagram */}
                        <span className="absolute -top-1 left-1/2 -translate-x-1/2 p-2 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 text-white shadow-md">
                          <Instagram className="w-4 h-4" />
                        </span>

                        {/* Right: X / Twitter */}
                        <span className="absolute top-1/2 -right-1 -translate-y-1/2 p-2 rounded-full bg-slate-950 text-white shadow-md">
                          <Twitter className="w-4 h-4" />
                        </span>

                        {/* Bottom: YouTube */}
                        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 p-2 rounded-full bg-[#FF0000] text-white shadow-md">
                          <Youtube className="w-4 h-4" />
                        </span>

                        {/* Left: Reddit */}
                        <span className="absolute top-1/2 -left-1 -translate-y-1/2 p-2 rounded-full bg-[#FF4500] text-white shadow-md">
                          <RedditIcon className="w-4 h-4 text-white" />
                        </span>
                      </div>

                      <div>
                        <h4 className="text-base font-black text-slate-900">
                          Set up your first listening topic
                        </h4>
                        <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto leading-relaxed">
                          Add a topic to track keywords, brands, or trends and start gathering
                          insights instantly.
                        </p>
                      </div>

                      <button
                        onClick={() => setIsCreateTopicOpen(true)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-blue-600 hover:bg-blue-50 text-blue-600 font-bold text-xs shadow-xs transition-all cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Create topic</span>
                      </button>
                    </div>
                  ) : (
                    /* Topics Table strictly matching Screenshot 3 & 5 */
                    <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white shadow-xs">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200/80">
                          <tr>
                            <th className="py-3 px-4">Topic title ▽</th>
                            <th className="py-3 px-4">Network ▽</th>
                            <th className="py-3 px-4">Created by ▽</th>
                            <th className="py-3 px-4">Created date ▽</th>
                            <th className="py-3 px-4 text-right"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredTopics.map((topic) => (
                            <tr
                              key={topic.id}
                              onClick={() => openEditAlert(topic)}
                              className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                            >
                              <td className="py-3.5 px-4 font-bold text-slate-900 group-hover:text-blue-600">
                                {topic.title}
                              </td>

                              <td className="py-3.5 px-4">
                                <div className="flex items-center -space-x-1.5">
                                  <span
                                    className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center ring-2 ring-white shadow-xs"
                                    title="Facebook"
                                  >
                                    <Facebook className="w-3 h-3" />
                                  </span>
                                  <span
                                    className="w-5 h-5 rounded-full bg-slate-950 text-white flex items-center justify-center ring-2 ring-white shadow-xs"
                                    title="X"
                                  >
                                    <Twitter className="w-3 h-3" />
                                  </span>
                                  <span
                                    className="w-5 h-5 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 text-white flex items-center justify-center ring-2 ring-white shadow-xs"
                                    title="Instagram"
                                  >
                                    <Instagram className="w-3 h-3" />
                                  </span>
                                  <span
                                    className="w-5 h-5 rounded-full bg-[#FF0000] text-white flex items-center justify-center ring-2 ring-white shadow-xs"
                                    title="YouTube"
                                  >
                                    <Youtube className="w-3 h-3" />
                                  </span>
                                  <span
                                    className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center ring-2 ring-white shadow-xs font-bold text-[9px]"
                                    title="Google"
                                  >
                                    <GoogleIcon className="w-3 h-3 text-blue-500" />
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-[9px] font-bold text-slate-600 ring-2 ring-white">
                                    +11
                                  </span>
                                </div>
                              </td>

                              <td className="py-3.5 px-4 text-slate-700">
                                <div className="flex items-center gap-2">
                                  <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 font-bold text-[10px] flex items-center justify-center">
                                    {(topic.createdByName || 'SN').slice(0, 2).toUpperCase()}
                                  </span>
                                  <span className="font-medium text-slate-800">
                                    {topic.createdByName || 'soumyadeep neogi'}
                                  </span>
                                </div>
                              </td>

                              <td className="py-3.5 px-4 text-slate-500 font-medium">
                                {new Date(topic.createdAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </td>

                              <td className="py-3.5 px-4 text-right">
                                <div
                                  className="flex items-center justify-end gap-2"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    onClick={() => handleSyncTopic(topic.id)}
                                    disabled={isSyncingTopicId === topic.id}
                                    className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                                    title="Actualiser les mentions et analyser le sentiment (Flux gratuits + Gemini)"
                                  >
                                    <RefreshCw
                                      className={`w-4 h-4 ${isSyncingTopicId === topic.id ? 'animate-spin text-blue-600' : ''}`}
                                    />
                                  </button>
                                  <button
                                    onClick={() => openEditAlert(topic)}
                                    className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                                    title="Modifier l'alerte"
                                  >
                                    <MoreVertical className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteTopic(topic.id)}
                                    className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                    title="Supprimer le sujet"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      {/* Pagination as in Screenshot 3 & 5 */}
                      <div className="flex items-center justify-end gap-6 p-3 bg-white border-t border-slate-100 text-xs text-slate-500">
                        <div className="flex items-center gap-2">
                          <span>Rows per page</span>
                          <select className="border border-slate-200 rounded px-1.5 py-0.5 text-xs bg-white text-slate-700">
                            <option>15</option>
                            <option>25</option>
                            <option>50</option>
                          </select>
                        </div>
                        <span>
                          1 - {filteredTopics.length} of {filteredTopics.length}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            className="p-1 rounded hover:bg-slate-100 text-slate-400"
                            disabled
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button className="px-2 py-0.5 rounded bg-blue-50 text-blue-600 font-bold text-xs">
                            1
                          </button>
                          <button
                            className="p-1 rounded hover:bg-slate-100 text-slate-400"
                            disabled
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Trending Now Carousel at the Bottom (Screenshot 3 & 5) */}
                <div className="pt-6 border-t border-slate-100 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-slate-900">Trending now</h3>
                    <span
                      onClick={() => setIntelligenceSubTab('TRENDS')}
                      className="text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer flex items-center gap-1"
                    >
                      <span>See all trends</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  {/* Cards Grid */}
                  <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
                    {trendingNow.map((trend, i) => (
                      <div
                        key={i}
                        className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-blue-400 transition-all flex flex-col justify-between space-y-3 group"
                      >
                        <div>
                          <h4
                            className="font-bold text-xs text-slate-900 truncate"
                            title={trend.keyword}
                          >
                            {trend.keyword}
                          </h4>
                          <span className="text-[10px] text-slate-400 mt-0.5 block truncate">
                            {trend.category}
                          </span>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-2">
                            <span className="flex items-center gap-1">
                              {trend.source === 'Google' && (
                                <GoogleIcon className="w-3.5 h-3.5 text-blue-500 inline" />
                              )}
                              {trend.source === 'Pinterest' && (
                                <span className="w-3.5 h-3.5 rounded-full bg-red-600 text-white flex items-center justify-center font-bold text-[8px]">
                                  P
                                </span>
                              )}
                              {trend.source === 'Wikipedia' && (
                                <span className="w-3.5 h-3.5 rounded bg-slate-800 text-white flex items-center justify-center font-bold text-[8px]">
                                  W
                                </span>
                              )}
                              <span className="font-bold text-slate-700 text-[10px]">
                                {trend.source}
                              </span>
                            </span>
                            <span className="font-bold text-slate-800 text-[10px]">
                              {trend.metric}
                            </span>
                          </div>

                          {/* Syncrolum Bonus Action: Transform to Post */}
                          <button
                            onClick={() => handleTransformTrendToPost(trend.keyword)}
                            disabled={isGeneratingAiPost}
                            className="w-full py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white font-bold text-[10px] transition-all flex items-center justify-center gap-1 cursor-pointer"
                            title="Transformer cette tendance en post IA optimisé"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Transformer en post IA</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              /* Sub-Tab 2 : Social Trends View (Screenshot 6) */
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      Tendances Réseaux Sociaux en Direct
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Détectez les opportunités virales sur Google, YouTube, X, Reddit et Pinterest
                      pour votre audience MLM.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {trendingNow.map((trend, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-2xl border border-slate-200/90 bg-white hover:border-blue-400 hover:shadow-md transition-all space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                            {trend.category}
                          </span>
                          <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                            {trend.keyword}
                          </h4>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 text-slate-700">
                          {trend.metric}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 space-y-1">
                        <div className="flex items-center justify-between font-semibold text-[11px]">
                          <span>Sentiment estimé :</span>
                          <span className="text-emerald-600 font-bold">+78% Positif</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className="w-4/5 h-full bg-emerald-500 rounded-full" />
                        </div>
                      </div>

                      <button
                        onClick={() => handleTransformTrendToPost(trend.keyword)}
                        disabled={isGeneratingAiPost}
                        className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-blue-600/20"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>🪄 Générer un Post Viral avec l&apos;IA</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* ONGLET 6 : SETTINGS (FUSEAU & APPROBATIONS)                       */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {activeTab === 'SETTINGS' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm max-w-2xl space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-black text-slate-900">Paramètres du Social Planner</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Configurez le fuseau horaire de diffusion et les règles de validation d&apos;équipe.
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Fuseau horaire de publication
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 font-medium"
              >
                <option value="Africa/Abidjan">
                  Africa/Abidjan (GMT+0 - Côte d&apos;Ivoire, Sénégal)
                </option>
                <option value="Africa/Douala">Africa/Douala (GMT+1 - Cameroun)</option>
                <option value="Europe/Paris">Europe/Paris (GMT+1)</option>
              </select>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <span className="font-bold text-slate-900 block">
                  Workflow d&apos;Approbation d&apos;Équipe
                </span>
                <span className="text-slate-500 text-[11px]">
                  Exiger la validation d&apos;un administrateur avant publication des posts
                  programmés par les membres.
                </span>
              </div>
              <input
                type="checkbox"
                checked={requireApproval}
                onChange={(e) => setRequireApproval(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
            </div>

            <div className="pt-2">
              <button
                onClick={() => alert('Paramètres enregistrés.')}
                className="px-5 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 cursor-pointer"
              >
                Sauvegarder les paramètres
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* MODALE : EDIT ALERT EN ÉCRAN PARTAGÉ (CONFORME AU SCREENSHOT 2)    */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {editingAlertTopic && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setEditingAlertTopic(null)}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div>
                  <h3 className="text-base font-black text-slate-900">Edit alert</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Notify me when &quot;{editingAlertTopic.title}&quot; moves
                  </p>
                </div>
              </div>

              <button
                onClick={() => setEditingAlertTopic(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Split Screen Body */}
            <div className="grid md:grid-cols-2 flex-1 overflow-y-auto divide-y md:divide-y-0 md:divide-x divide-slate-100">
              {/* Left Column : Configuration Form (Highlighted in Red in Screenshot 2) */}
              <div className="p-6 space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    Alert name
                  </label>
                  <input
                    type="text"
                    value={alertName}
                    onChange={(e) => setAlertName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    What to watch
                  </label>
                  <div className="relative">
                    <select className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none">
                      <option>2 metrics selected</option>
                      <option>Negative sentiment & Mentions spike</option>
                      <option>All volume shifts</option>
                    </select>
                    <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Sensitivity Slider */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-800">How sensitive?</label>
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="1"
                    value={
                      alertSensitivity === 'MAJOR_SPIKES'
                        ? 0
                        : alertSensitivity === 'BALANCED'
                          ? 1
                          : 2
                    }
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (v === 0) setAlertSensitivity('MAJOR_SPIKES');
                      else if (v === 1) setAlertSensitivity('BALANCED');
                      else setAlertSensitivity('CATCH_ALL');
                    }}
                    className="w-full accent-blue-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg appearance-none"
                  />

                  <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                    <span
                      className={
                        alertSensitivity === 'MAJOR_SPIKES' ? 'text-blue-600 font-bold' : ''
                      }
                    >
                      Only major spikes
                    </span>
                    <span
                      className={alertSensitivity === 'BALANCED' ? 'text-blue-600 font-bold' : ''}
                    >
                      Balanced
                    </span>
                    <span
                      className={alertSensitivity === 'CATCH_ALL' ? 'text-blue-600 font-bold' : ''}
                    >
                      Catch everything
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 mt-2">
                    <span className="text-xs font-bold text-slate-800">
                      {alertSensitivity === 'MAJOR_SPIKES'
                        ? 'Triggers at ±50% moves'
                        : alertSensitivity === 'BALANCED'
                          ? 'Triggers at ±25% moves'
                          : 'Triggers at any shift'}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">
                      Recommended
                    </span>
                  </div>
                </div>

                {/* Frequency Buttons */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    How often?
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAlertFrequency('DAILY')}
                      className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        alertFrequency === 'DAILY'
                          ? 'border-2 border-blue-600 text-blue-600 bg-blue-50/40 shadow-xs'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Daily
                    </button>
                    <button
                      type="button"
                      onClick={() => setAlertFrequency('WEEKLY')}
                      className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        alertFrequency === 'WEEKLY'
                          ? 'border-2 border-blue-600 text-blue-600 bg-blue-50/40 shadow-xs'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Weekly
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1.5">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>
                      {alertFrequency === 'DAILY'
                        ? 'Sends every morning at 9:00 AM'
                        : 'Sends every Monday morning at 9:00 AM'}
                    </span>
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">Send to</label>
                  <div className="flex items-center justify-between px-3.5 py-2 rounded-xl border border-slate-200 bg-white">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-xs font-medium text-slate-700">
                      {alertSendTo}
                    </span>
                    <svg
                      className="w-4 h-4 text-slate-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Right Column : EMAIL PREVIEW */}
              <div className="p-6 bg-slate-50/60 space-y-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>EMAIL PREVIEW</span>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
                  <h4 className="text-sm font-black text-slate-900">
                    1 spike detected for &quot;{editingAlertTopic.title}&quot;
                  </h4>

                  <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                        <Radio className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 flex items-center gap-1">
                          <span>Social intelligence</span>
                          <span className="font-normal text-slate-400">
                            &lt;alerts@yourbrand.com&gt;
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-0.5">
                          <span>to me</span>
                          <svg
                            className="w-3 h-3 inline"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 9l-7 7-7-7"
                            />
                          </svg>
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">9:41 AM</span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    1 of 2 watched metrics are moving on &quot;{editingAlertTopic.title}&quot; ·
                    balanced sensitivity (±25%).
                  </p>

                  {/* BIGGEST MOVER BOX (Screenshot 2) */}
                  <div className="p-4 rounded-2xl bg-[#FFF5F5] border border-rose-200/70 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 block">
                      BIGGEST MOVER
                    </span>
                    <div className="text-xs font-semibold text-slate-800">Negative sentiment</div>
                    <div className="flex items-baseline justify-between pt-1">
                      <div className="text-2xl font-black text-slate-900 flex items-baseline gap-1.5">
                        <span>269</span>
                        <span className="text-xs font-normal text-slate-500">
                          negative mentions
                        </span>
                      </div>
                      {/* Ascending Smooth Sparkline */}
                      <svg
                        className="w-20 h-8 text-rose-500 stroke-current"
                        fill="none"
                        viewBox="0 0 100 40"
                      >
                        <path
                          d="M 5 35 Q 25 32, 40 28 T 70 18 T 95 6"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                    <span className="text-[11px] text-rose-600 font-semibold block pt-0.5">
                      ↑ 28% from 210 the previous 7 days
                    </span>
                  </div>

                  {/* WHAT'S DRIVING IT BOX */}
                  <div className="p-4 rounded-2xl bg-white border border-slate-200/90 space-y-2.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      WHAT&apos;S DRIVING IT
                    </span>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <Linkedin className="w-4 h-4 text-blue-600 fill-blue-600" />
                      <span>LinkedIn drove +62% of the lift</span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700 space-y-1.5 leading-relaxed">
                      <p>
                        &quot;Your Brand just shipped the feature we have all been waiting for. This
                        changes how we run client reporting. 🚀&quot;
                      </p>
                      <div className="text-[10px] text-slate-400 font-medium">
                        @growthmarketer · 4.2K reactions · 312 reposts
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer (Highlighted in Red in Screenshot 2) */}
            <div className="px-6 py-4 border-t border-slate-100 bg-white flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium">2 metrics</span>
              <button
                onClick={handleSaveAlert}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 cursor-pointer transition-all"
              >
                Save changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* MODALE : CREATE LISTENING TOPIC                                   */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {isCreateTopicOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">Create Listening Topic</h3>
              <button
                onClick={() => setIsCreateTopicOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTopic} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Topic Title / Keyword *
                </label>
                <input
                  type="text"
                  placeholder="ex: Syncrolum, MLM Afrique, Recrutement..."
                  value={newTopicTitle}
                  onChange={(e) => setNewTopicTitle(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Nous surveillerons les mentions, pics et sentiment sur tous les réseaux majeurs.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateTopicOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                >
                  Créer le sujet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* MODALE : NOUVEAU POST (+ COPYWRITER IA)                           */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {isNewPostOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Nouvelle Publication Sociale
                </h3>
                <p className="text-xs text-slate-500">Rédigez ou laissez l’IA générer votre post</p>
              </div>
              <button
                onClick={() => setIsNewPostOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {/* Platform Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Canaux de diffusion
                </label>
                <div className="flex flex-wrap gap-2">
                  {(['linkedin', 'instagram', 'facebook', 'twitter'] as Platform[]).map((plat) => {
                    const isSel = selectedPlatforms.includes(plat);
                    const cfg = getPlatformConfig(plat);
                    const Icon = cfg.icon;
                    return (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => {
                          if (isSel) {
                            if (selectedPlatforms.length > 1) {
                              setSelectedPlatforms(selectedPlatforms.filter((p) => p !== plat));
                            }
                          } else {
                            setSelectedPlatforms([...selectedPlatforms, plat]);
                          }
                        }}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          isSel
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{cfg.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Caption Textarea & AI Toolbar */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">Contenu / Légende</label>
                  <button
                    type="button"
                    onClick={handleGeneratePostAi}
                    disabled={isGeneratingAiPost}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px] transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span>
                      {isGeneratingAiPost ? 'Optimisation IA...' : 'Améliorer / Rédiger avec l’IA'}
                    </span>
                  </button>
                </div>
                <textarea
                  rows={6}
                  value={postCaption}
                  onChange={(e) => setPostCaption(e.target.value)}
                  placeholder="Écrivez votre message ou tapez une simple idée pour laisser l'IA la développer..."
                  className="w-full p-3.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed font-sans"
                />
              </div>

              {/* Media URL */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  URL de l&apos;image ou de la vidéo (Cloudinary / Web)
                </label>
                <input
                  type="url"
                  placeholder="https://res.cloudinary.com/..."
                  value={postMediaUrl}
                  onChange={(e) => setPostMediaUrl(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Scheduled Date Picker */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Date et heure de programmation (optionnel)
                </label>
                <input
                  type="datetime-local"
                  value={postScheduleDate}
                  onChange={(e) => setPostScheduleDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsNewPostOpen(false)}
                className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => handleSavePost('DRAFT')}
                disabled={isSubmittingPost}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100"
              >
                Enregistrer brouillon
              </button>
              <button
                type="button"
                onClick={() => handleSavePost(postScheduleDate ? 'SCHEDULED' : 'DRAFT')}
                disabled={isSubmittingPost}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
              >
                {postScheduleDate ? (
                  <>
                    <Clock className="w-3.5 h-3.5" />
                    <span>Programmer</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Enregistrer</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* MODALE : + SOCIALS (CONNEXION COMPTES OAUTH)                      */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {isSocialsModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">Connecter un Réseau Social</h3>
              <button
                onClick={() => setIsSocialsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Autorisez Syncrolum via OAuth pour publier automatiquement sur vos profils et pages.
            </p>

            <div className="space-y-2.5 pt-1">
              {[
                {
                  key: 'linkedin',
                  label: 'LinkedIn (Profil & Page)',
                  icon: Linkedin,
                  color: 'text-indigo-600',
                },
                {
                  key: 'facebook',
                  label: 'Facebook (Pages Pro)',
                  icon: Facebook,
                  color: 'text-blue-600',
                },
                {
                  key: 'instagram',
                  label: 'Instagram (Comptes Business)',
                  icon: Instagram,
                  color: 'text-pink-600',
                },
                { key: 'twitter', label: 'Twitter / X', icon: Twitter, color: 'text-sky-600' },
                { key: 'tiktok', label: 'TikTok Creator', icon: Music2, color: 'text-slate-900' },
              ].map((prov) => {
                const Icon = prov.icon;
                const isConnected = connections.some((c) => c.platform === prov.key);
                return (
                  <div
                    key={prov.key}
                    className="p-3 rounded-xl border border-slate-200/90 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-5 h-5 ${prov.color}`} />
                      <span className="text-xs font-bold text-slate-900">{prov.label}</span>
                    </div>

                    {isConnected ? (
                      <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        <span>Connecté</span>
                      </span>
                    ) : (
                      <a
                        href={`/api/syncrolum/social/connect/${prov.key}/start`}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold text-[11px] hover:bg-slate-800 transition-colors"
                      >
                        Connecter
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
