'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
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
  Bell,
  ArrowUpRight,
  Youtube,
} from 'lucide-react';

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

export interface SocialTopicItem {
  id: string;
  title: string;
  networks: string[];
  createdByName: string;
  alertConfig?:
    | {
        name?: string;
        whatToWatch?: string;
        sensitivity?: 'MAJOR_SPIKES' | 'BALANCED' | 'CATCH_EVERYTHING';
        frequency?: 'DAILY' | 'WEEKLY';
        sendTo?: string;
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
  orgSlug: _orgSlug,
  userEmail,
}: SocialHubClientProps) {
  // Navigation
  const [activeTab, setActiveTab] = useState<
    'PLANNER' | 'CONTENT' | 'COMMENTS' | 'STATISTICS' | 'INTELLIGENCE' | 'SETTINGS'
  >('INTELLIGENCE');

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
    'MAJOR_SPIKES' | 'BALANCED' | 'CATCH_EVERYTHING'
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
    setAlertName(topic.alertConfig?.name || `Alerte ${topic.title}`);
    setAlertSensitivity(topic.alertConfig?.sensitivity || 'BALANCED');
    setAlertFrequency(topic.alertConfig?.frequency || 'DAILY');
    setAlertSendTo(topic.alertConfig?.sendTo || userEmail);
  };

  // Helper: Save Alert Config
  const handleSaveAlert = async () => {
    if (!editingAlertTopic) return;
    try {
      const updatedConfig = {
        name: alertName,
        whatToWatch: '2 metrics selected',
        sensitivity: alertSensitivity,
        frequency: alertFrequency,
        sendTo: alertSendTo,
      };

      await api(`/api/syncrolum/social/topics/${editingAlertTopic.id}`, {
        method: 'PATCH',
        body: { alertConfig: updatedConfig },
      });

      setTopics((prev) =>
        prev.map((t) => (t.id === editingAlertTopic.id ? { ...t, alertConfig: updatedConfig } : t)),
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
      const res = await api<{ ok: boolean; topic: SocialTopicItem }>(
        '/api/syncrolum/social/topics',
        {
          method: 'POST',
          body: { title: newTopicTitle.trim() },
        },
      );
      setTopics((prev) => [res.topic, ...prev]);
      setNewTopicTitle('');
      setIsCreateTopicOpen(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur lors de la création du sujet');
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
  const filteredTopics = topics.filter((t) =>
    t.title.toLowerCase().includes(topicFilter.toLowerCase()),
  );

  // Filtered Content Posts
  const filteredPosts = posts.filter((p) => {
    if (contentFilter === 'ALL') return true;
    return p.status === contentFilter;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* ───────────────────────────────────────────────────────────────── */}
      {/* HEADER FIXE AVEC 6 ONGLETS ET BOUTONS RAPIDES                     */}
      {/* ───────────────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200/90 -mt-6 -mx-6 px-6 pt-5 sticky top-0 z-30 shadow-xs">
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
                const dayPosts = posts.filter((p) => {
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
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIntelligenceSubTab('EXPLORE')}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    intelligenceSubTab === 'EXPLORE'
                      ? 'bg-slate-100 text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  Explore
                </button>
                <button
                  onClick={() => setIntelligenceSubTab('TRENDS')}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    intelligenceSubTab === 'TRENDS'
                      ? 'bg-slate-100 text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  Social trends
                </button>
              </div>

              <div className="text-xs text-slate-500 font-semibold">
                Total searches/day:{' '}
                <span className="font-bold text-slate-800 font-mono">4/100</span>
              </div>
            </div>

            {/* Explore Search Bar */}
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
                    maxLength={100}
                    className="w-full pl-10 pr-16 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-mono">
                    {searchQuery.length}/100
                  </span>
                </div>

                <button
                  onClick={() => {
                    if (!searchQuery.trim()) return;
                    handleTransformTrendToPost(searchQuery.trim());
                  }}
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
                  <span className="text-[11px] text-slate-400">Auto-refreshed daily</span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 font-semibold">
                    Saved topics:{' '}
                    <span className="font-bold text-slate-800 font-mono">{topics.length}/25</span>
                  </span>

                  <button
                    onClick={() => setIsCreateTopicOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-800 font-bold text-xs shadow-xs transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-blue-600" />
                    <span>Create topic</span>
                  </button>
                </div>
              </div>

              {/* Topics Filter & Tools Bar */}
              {topics.length > 0 && (
                <div className="flex items-center justify-between gap-3 pt-2">
                  <div className="relative w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Filter topics..."
                      value={topicFilter}
                      onChange={(e) => setTopicFilter(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div className="flex items-center gap-1 text-slate-400">
                    <button className="p-1.5 rounded hover:bg-slate-100 text-slate-700">
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button className="p-1.5 rounded hover:bg-slate-100">
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Topics Table or Empty State */}
              {topics.length === 0 ? (
                /* Empty state as in Screenshot 4 */
                <div className="py-12 px-6 rounded-2xl border border-dashed border-slate-200 text-center max-w-lg mx-auto space-y-4">
                  {/* Concentric Social Icons Circle */}
                  <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full border border-dashed border-blue-200 animate-pulse" />
                    <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 shadow-inner">
                      <Bell className="w-7 h-7" />
                    </div>
                    {/* Orbit icons */}
                    <span className="absolute top-0 left-2 p-1.5 rounded-full bg-pink-100 text-pink-600 shadow-xs">
                      <Instagram className="w-3.5 h-3.5" />
                    </span>
                    <span className="absolute top-1 right-2 p-1.5 rounded-full bg-slate-900 text-white shadow-xs">
                      <Twitter className="w-3.5 h-3.5" />
                    </span>
                    <span className="absolute bottom-1 left-2 p-1.5 rounded-full bg-red-100 text-red-600 shadow-xs">
                      <Youtube className="w-3.5 h-3.5" />
                    </span>
                    <span className="absolute bottom-0 right-2 p-1.5 rounded-full bg-indigo-100 text-indigo-600 shadow-xs">
                      <Linkedin className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  <div>
                    <h4 className="text-base font-black text-slate-900">
                      Set up your first listening topic
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                      Add a topic to track keywords, brands, or trends and start gathering insights
                      instantly.
                    </p>
                  </div>

                  <button
                    onClick={() => setIsCreateTopicOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create topic</span>
                  </button>
                </div>
              ) : (
                /* Topics Table as in Screenshot 2 */
                <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-4">Topic title</th>
                        <th className="py-2.5 px-4">Network</th>
                        <th className="py-2.5 px-4">Created by</th>
                        <th className="py-2.5 px-4">Created date</th>
                        <th className="py-2.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTopics.map((topic) => (
                        <tr
                          key={topic.id}
                          className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                        >
                          <td
                            onClick={() => openEditAlert(topic)}
                            className="py-3 px-4 font-bold text-slate-900 hover:text-blue-600"
                          >
                            {topic.title}
                          </td>

                          <td className="py-3 px-4">
                            <div className="flex items-center -space-x-1.5">
                              <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center ring-2 ring-white">
                                <Facebook className="w-3 h-3" />
                              </span>
                              <span className="w-5 h-5 rounded-full bg-pink-600 text-white flex items-center justify-center ring-2 ring-white">
                                <Instagram className="w-3 h-3" />
                              </span>
                              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center ring-2 ring-white">
                                <Linkedin className="w-3 h-3" />
                              </span>
                              <span className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center ring-2 ring-white">
                                <Twitter className="w-3 h-3" />
                              </span>
                              <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-[9px] font-bold text-slate-600 ring-2 ring-white">
                                +11
                              </span>
                            </div>
                          </td>

                          <td className="py-3 px-4 text-slate-600 flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 font-bold text-[9px] flex items-center justify-center">
                              {topic.createdByName.slice(0, 2).toUpperCase()}
                            </span>
                            <span>{topic.createdByName}</span>
                          </td>

                          <td className="py-3 px-4 text-slate-500">
                            {new Date(topic.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => openEditAlert(topic)}
                                className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-[11px] transition-colors"
                              >
                                Edit alert
                              </button>
                              <button
                                onClick={() => handleDeleteTopic(topic.id)}
                                className="p-1 rounded text-slate-400 hover:text-rose-600 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Trending Now Carousel at the Bottom */}
            <div className="pt-6 border-t border-slate-100 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900">Trending now</h3>
                <span className="text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer flex items-center gap-1">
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
                          <span className="font-bold text-slate-700 text-[10px]">
                            {trend.source}
                          </span>
                        </span>
                        <span className="font-bold text-slate-800 text-[10px]">{trend.metric}</span>
                      </div>

                      {/* Syncrolum Bonus Action: Transform to Post */}
                      <button
                        onClick={() => handleTransformTrendToPost(trend.keyword)}
                        disabled={isGeneratingAiPost}
                        className="w-full py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white font-bold text-[10px] transition-all flex items-center justify-center gap-1 cursor-pointer"
                        title="Rédiger automatiquement un post sur ce sujet"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Poster avec l’IA</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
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
      {/* MODALE : EDIT ALERT EN ÉCRAN PARTAGÉ (CONFORME AU SCREENSHOT 1)    */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {editingAlertTopic && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setEditingAlertTopic(null)}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div>
                  <h3 className="text-base font-black text-slate-900">Edit alert</h3>
                  <p className="text-xs text-slate-500">
                    Notify me when &quot;{editingAlertTopic.title}&quot; moves
                  </p>
                </div>
              </div>

              <button
                onClick={() => setEditingAlertTopic(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Split Screen Body */}
            <div className="grid md:grid-cols-2 flex-1 overflow-y-auto divide-y md:divide-y-0 md:divide-x divide-slate-100">
              {/* Left Column : Configuration */}
              <div className="p-6 space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Alert name</label>
                  <input
                    type="text"
                    value={alertName}
                    onChange={(e) => setAlertName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    What to watch
                  </label>
                  <select className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option>2 metrics selected</option>
                    <option>Mentions & Sentiment</option>
                    <option>Spikes only</option>
                  </select>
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
                      else setAlertSensitivity('CATCH_EVERYTHING');
                    }}
                    className="w-full accent-blue-600 cursor-pointer"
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
                      className={
                        alertSensitivity === 'CATCH_EVERYTHING' ? 'text-blue-600 font-bold' : ''
                      }
                    >
                      Catch everything
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 mt-2">
                    <span className="text-xs font-bold text-slate-800">Triggers at ±25% moves</span>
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
                          ? 'border-2 border-blue-600 text-blue-600 bg-blue-50/50'
                          : 'border border-slate-200 text-slate-600'
                      }`}
                    >
                      Daily
                    </button>
                    <button
                      type="button"
                      onClick={() => setAlertFrequency('WEEKLY')}
                      className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        alertFrequency === 'WEEKLY'
                          ? 'border-2 border-blue-600 text-blue-600 bg-blue-50/50'
                          : 'border border-slate-200 text-slate-600'
                      }`}
                    >
                      Weekly
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-400 mt-1.5 block flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Sends every morning at 9:00 AM</span>
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Send to</label>
                  <input
                    type="email"
                    value={alertSendTo}
                    onChange={(e) => setAlertSendTo(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700"
                  />
                </div>
              </div>

              {/* Right Column : EMAIL PREVIEW */}
              <div className="p-6 bg-slate-50/60 space-y-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>EMAIL PREVIEW</span>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
                  <h4 className="text-sm font-black text-slate-900">
                    1 spike detected for &quot;{editingAlertTopic.title}&quot;
                  </h4>

                  <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-[10px]">
                        SI
                      </div>
                      <div>
                        <div className="font-bold text-slate-800">
                          Social intelligence{' '}
                          <span className="font-normal text-slate-400">
                            &lt;alerts@yourbrand.com&gt;
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400">to me v</div>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">9:41 AM</span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    1 of 2 watched metrics are moving on &quot;{editingAlertTopic.title}&quot;.
                    balanced sensitivity (±25%).
                  </p>

                  {/* BIGGEST MOVER BOX (Light red/rose) */}
                  <div className="p-4 rounded-xl bg-rose-50/80 border border-rose-100 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                      BIGGEST MOVER
                    </span>
                    <div className="text-xs font-semibold text-slate-700">Negative sentiment</div>
                    <div className="flex items-baseline justify-between">
                      <div className="text-xl font-black text-slate-900">
                        269{' '}
                        <span className="text-xs font-normal text-slate-500">
                          negative mentions
                        </span>
                      </div>
                      {/* SVG Sparkline */}
                      <svg className="w-16 h-6 text-rose-500 stroke-current" fill="none">
                        <path
                          d="M2 18 L6 16 L12 19 L18 10 L24 12 L30 6 L36 8 L42 2"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                    <span className="text-[10px] text-rose-600 font-semibold block">
                      ↑ 28% from 210 the previous 7 days
                    </span>
                  </div>

                  {/* WHAT'S DRIVING IT BOX */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      WHAT&apos;S DRIVING IT
                    </span>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                      <Linkedin className="w-3.5 h-3.5" />
                      <span>LinkedIn drove +62% of the lift</span>
                    </div>

                    <div className="p-3 rounded-lg bg-white border border-slate-200/80 text-[11px] text-slate-700 space-y-1 leading-relaxed">
                      <p>
                        &quot;Your Brand just shipped the feature we have all been waiting for. This
                        changes how we run client reporting. 🚀&quot;
                      </p>
                      <div className="text-[10px] text-slate-400 font-semibold pt-1">
                        @growthmarketer • 4.2K reactions • 312 reposts
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-semibold">2 metrics</span>
              <button
                onClick={handleSaveAlert}
                className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md cursor-pointer transition-all"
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
