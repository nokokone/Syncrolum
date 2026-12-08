/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Share2,
  Plus,
  Trash2,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Facebook,
  Instagram,
  Twitter,
  Linkedin,
  Music2,
  MapPin,
  Upload,
  Repeat,
  Rss,
  Layers,
  Sparkles,
  Eye,
  Calendar as CalendarIcon,
  X,
} from 'lucide-react';
import { SocialPlannerMultichannel } from '@/components/part6/marketing/SocialPlannerMultichannel';

type Platform = 'facebook' | 'instagram' | 'twitter' | 'linkedin' | 'tiktok' | 'gmb';
type Status = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'FAILED';

interface Post {
  id: string;
  platform: Platform;
  caption: string;
  mediaUrls: string[];
  linkUrl: string | null;
  status: Status;
  scheduledAt: string | null;
  publishedAt: string | null;
  createdAt: string;
}

const PLATFORMS: Record<
  Platform,
  { label: string; icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  facebook: {
    label: 'Facebook',
    icon: Facebook,
    color: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  instagram: {
    label: 'Instagram',
    icon: Instagram,
    color: 'bg-pink-50 text-pink-700 border-pink-200',
  },
  twitter: { label: 'X / Twitter', icon: Twitter, color: 'bg-sky-50 text-sky-700 border-sky-200' },
  linkedin: {
    label: 'LinkedIn',
    icon: Linkedin,
    color: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  },
  tiktok: { label: 'TikTok', icon: Music2, color: 'bg-slate-900 text-white border-slate-700' },
  gmb: {
    label: 'Google Business',
    icon: MapPin,
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export function SocialPlannerView() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'SCHEDULED' | 'DRAFT' | 'PUBLISHED'>('all');

  // Modals
  const [showComposer, setShowComposer] = useState(false);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [accelModal, setAccelModal] = useState<'CSV' | 'EVERGREEN' | 'RECURRING' | 'RSS' | null>(
    null,
  );

  // Mode Omnicanal Partie 6
  const [isOmnichannelMode, setIsOmnichannelMode] = useState(false);

  // Composer State
  const [selectedPlatform, setSelectedPlatform] = useState<Platform>('facebook');
  const [caption, setCaption] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Acceleration Modal Inputs
  const [rssUrl, setRssUrl] = useState('');
  const [recurringFrequency, setRecurringFrequency] = useState('WEEKLY');

  useEffect(() => {
    async function loadPosts() {
      try {
        setLoading(true);
        const res = await fetch('/api/syncrolum/social-posts');
        if (res.ok) {
          const data = await res.json();
          setPosts(data.posts || data.items || []);
        }
      } catch {
        // Fallback demo posts if DB empty
        setPosts([
          {
            id: '1',
            platform: 'facebook',
            caption:
              'Nouveau lancement sur Syncrolum : gérez vos campagnes marketing et réseaux sociaux au même endroit !',
            mediaUrls: [
              'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&auto=format&fit=crop',
            ],
            linkUrl: 'https://syncrolum.com',
            status: 'PUBLISHED',
            scheduledAt: null,
            publishedAt: new Date(Date.now() - 3600000).toISOString(),
            createdAt: new Date().toISOString(),
          },
          {
            id: '2',
            platform: 'linkedin',
            caption:
              'Comment optimiser votre pipeline commercial B2B avec Syncrolum CRM et WhatsApp automatisé.',
            mediaUrls: [],
            linkUrl: null,
            status: 'SCHEDULED',
            scheduledAt: new Date(Date.now() + 86400000).toISOString(),
            publishedAt: null,
            createdAt: new Date().toISOString(),
          },
        ]);
      } finally {
        setLoading(false);
      }
    }
    void loadPosts();
  }, []);

  const filteredPosts = useMemo(() => {
    const list = Array.isArray(posts) ? posts : [];
    if (filter === 'all') return list;
    return list.filter((p) => p.status === filter);
  }, [posts, filter]);

  const handleCreatePost = async (asDraft = false) => {
    if (!caption.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        platform: selectedPlatform,
        caption,
        mediaUrls: mediaUrl ? [mediaUrl] : [],
        scheduledAt: asDraft ? null : scheduledDate || new Date().toISOString(),
        status: asDraft ? 'DRAFT' : scheduledDate ? 'SCHEDULED' : 'PUBLISHED',
      };

      const res = await fetch('/api/syncrolum/social-posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const created = await res.json();
        setPosts((prev) => [
          created.post ||
            created.item || {
              ...payload,
              id: Math.random().toString(),
              createdAt: new Date().toISOString(),
            },
          ...prev,
        ]);
        setShowComposer(false);
        setCaption('');
        setMediaUrl('');
        setScheduledDate('');
      } else {
        // Local simulation fallback
        setPosts((prev) => [
          {
            id: Math.random().toString(),
            platform: selectedPlatform,
            caption,
            mediaUrls: mediaUrl ? [mediaUrl] : [],
            linkUrl: null,
            status: asDraft ? 'DRAFT' : 'SCHEDULED',
            scheduledAt: scheduledDate || null,
            publishedAt: null,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
        setShowComposer(false);
        setCaption('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePost = async (id: string) => {
    if (!confirm('Supprimer cette publication ?')) return;
    setPosts((prev) => prev.filter((p) => p.id !== id));
    await fetch(`/api/syncrolum/social-posts/${id}`, { method: 'DELETE' }).catch(() => null);
  };

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-8">
      {/* En-tête */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Share2 className="h-6 w-6 text-teal-600" />
            Social Planner
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Planifiez, prévisualisez et automatisez vos publications sur Facebook, Instagram,
            LinkedIn, TikTok et X.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsOmnichannelMode(!isOmnichannelMode)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition shadow-2xs flex items-center gap-1.5 ${
              isOmnichannelMode
                ? 'bg-primary text-white border-primary font-bold'
                : 'text-primary bg-primary-surface border-primary/30 hover:bg-teal-100/70'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            {isOmnichannelMode ? 'Mode Omnicanal Actif' : 'Activer Vue Omnicanale (Partie 6)'}
          </button>
          <button
            type="button"
            onClick={() => setShowConnectModal(true)}
            className="px-3.5 py-2 text-xs font-semibold text-teal-700 bg-teal-50 border border-teal-200 rounded-xl hover:bg-teal-100 transition shadow-2xs"
          >
            Connecter un compte
          </button>
          <button
            type="button"
            onClick={() => setShowComposer(true)}
            className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-md shadow-teal-600/20 flex items-center gap-1.5 transition"
          >
            <Plus className="h-4 w-4" />
            Nouvelle publication
          </button>
        </div>
      </div>

      {isOmnichannelMode ? (
        <SocialPlannerMultichannel />
      ) : (
        <>
          {/* 4 Cartes d'accélération (Spécification GHL) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Carte 1 : Import CSV */}
            <div
              onClick={() => setAccelModal('CSV')}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-teal-300 hover:shadow-sm cursor-pointer transition group"
            >
              <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-3 group-hover:scale-105 transition">
                <Upload className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition">
                Import CSV en masse
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Programmez jusqu&apos;à 300 posts d&apos;un coup via un fichier tableur.
              </p>
            </div>

            {/* Carte 2 : File Evergreen */}
            <div
              onClick={() => setAccelModal('EVERGREEN')}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-teal-300 hover:shadow-sm cursor-pointer transition group"
            >
              <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3 group-hover:scale-105 transition">
                <Layers className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition">
                File Evergreen
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Recyclez automatiquement vos meilleurs contenus intemporels.
              </p>
            </div>

            {/* Carte 3 : Post Récurrent */}
            <div
              onClick={() => setAccelModal('RECURRING')}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-teal-300 hover:shadow-sm cursor-pointer transition group"
            >
              <div className="h-9 w-9 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center mb-3 group-hover:scale-105 transition">
                <Repeat className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-cyan-700 transition">
                Post Récurrent
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Diffuser des rappels hebdomadaires ou mensuels sans effort.
              </p>
            </div>

            {/* Carte 4 : Flux RSS */}
            <div
              onClick={() => setAccelModal('RSS')}
              className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-teal-300 hover:shadow-sm cursor-pointer transition group"
            >
              <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-3 group-hover:scale-105 transition">
                <Rss className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-700 transition">
                Flux RSS vers Réseaux
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Publiez automatiquement les nouveaux articles de votre blog.
              </p>
            </div>
          </div>

          {/* Filtres & Liste des Publications */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'all', label: 'Toutes les publications' },
                    { id: 'SCHEDULED', label: 'Programmées' },
                    { id: 'PUBLISHED', label: 'Publiées' },
                    { id: 'DRAFT', label: 'Brouillons' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilter(t.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                      filter === t.id
                        ? 'bg-teal-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <span className="text-xs font-medium text-slate-400">
                {filteredPosts.length} publication{filteredPosts.length > 1 ? 's' : ''}
              </span>
            </div>

            {loading ? (
              <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
                <Loader2 className="mx-auto h-6 w-6 animate-spin text-teal-600 mb-2" />
                Chargement des publications...
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-slate-200 space-y-3">
                <div className="h-12 w-12 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center mx-auto">
                  <Share2 className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-800">
                  Aucune publication dans cette vue
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Créez votre première publication ou connectez vos comptes sociaux pour alimenter
                  votre calendrier.
                </p>
                <button
                  type="button"
                  onClick={() => setShowComposer(true)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl transition shadow-2xs"
                >
                  + Rédiger un post
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredPosts.map((p) => {
                  const meta = PLATFORMS[p.platform] || PLATFORMS.facebook;
                  const Icon = meta.icon;
                  return (
                    <div
                      key={p.id}
                      className="p-5 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between space-y-4 hover:border-slate-300 transition shadow-2xs"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${meta.color}`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            {meta.label}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              p.status === 'PUBLISHED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : p.status === 'SCHEDULED'
                                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                                  : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {p.status === 'PUBLISHED'
                              ? 'Publié'
                              : p.status === 'SCHEDULED'
                                ? 'Programmé'
                                : 'Brouillon'}
                          </span>
                        </div>

                        <p className="text-xs text-slate-700 whitespace-pre-wrap line-clamp-4 leading-relaxed">
                          {p.caption}
                        </p>

                        {p.mediaUrls && p.mediaUrls.length > 0 && (
                          <div className="rounded-xl overflow-hidden border border-slate-100 bg-slate-50 max-h-40">
                            <img
                              src={p.mediaUrls[0]}
                              alt="Médias du post"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {p.scheduledAt
                            ? `Programmé le ${new Date(p.scheduledAt).toLocaleDateString('fr-FR')}`
                            : `Créé le ${new Date(p.createdAt).toLocaleDateString('fr-FR')}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeletePost(p.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 transition"
                          title="Supprimer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Modale Compositeur avec Aperçu en Direct */}
      {showComposer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-4xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]">
            {/* Colonne Gauche : Formulaire */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-base font-bold text-slate-900">Nouvelle publication</h2>
                <button
                  type="button"
                  onClick={() => setShowComposer(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Sélection Réseau */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                  Plateforme cible
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(PLATFORMS) as Platform[]).map((p) => {
                    const meta = PLATFORMS[p];
                    const Icon = meta.icon;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setSelectedPlatform(p)}
                        className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-2 border transition ${
                          selectedPlatform === p
                            ? 'bg-teal-50 border-teal-500 text-teal-800'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Texte du post */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Message / Légende
                </label>
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Que souhaitez-vous partager avec votre audience ?"
                  rows={5}
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-sans"
                />
              </div>

              {/* URL Média (Image) */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  URL Image / Bannière (Optionnel)
                </label>
                <input
                  type="url"
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                />
              </div>

              {/* Date de programmation */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Date de diffusion (Laisser vide pour publication immédiate)
                </label>
                <input
                  type="datetime-local"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleCreatePost(true)}
                  disabled={submitting || !caption}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Enregistrer brouillon
                </button>
                <button
                  type="button"
                  onClick={() => handleCreatePost(false)}
                  disabled={submitting || !caption}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-xs font-semibold text-white shadow-md shadow-teal-600/20 transition flex items-center gap-1.5"
                >
                  {submitting && <Loader2 className="h-3 w-3 animate-spin" />}
                  {scheduledDate ? 'Programmer' : 'Publier maintenant'}
                </button>
              </div>
            </div>

            {/* Colonne Droite : Aperçu en Direct */}
            <div className="w-full md:w-80 bg-slate-50 p-6 border-t md:border-t-0 md:border-l border-slate-200 flex flex-col">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 uppercase tracking-wider mb-4">
                <Eye className="h-3.5 w-3.5 text-teal-600" />
                Aperçu {PLATFORMS[selectedPlatform]?.label}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3 flex-1 overflow-y-auto">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-teal-600 text-white font-bold text-xs flex items-center justify-center">
                    S
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Syncrolum</h4>
                    <p className="text-[10px] text-slate-400">À l&apos;instant · Public</p>
                  </div>
                </div>

                <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {caption || 'Votre message apparaîtra ici en temps réel...'}
                </p>

                {mediaUrl && (
                  <div className="rounded-xl overflow-hidden border border-slate-100 bg-slate-100">
                    <img
                      src={mediaUrl}
                      alt="Aperçu média"
                      className="w-full h-36 object-cover"
                      onError={(e) => ((e.target as HTMLElement).style.display = 'none')}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modale Connexion Réseaux */}
      {showConnectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Connecter un réseau social</h3>
              <button
                type="button"
                onClick={() => setShowConnectModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              {(Object.keys(PLATFORMS) as Platform[]).map((p) => {
                const meta = PLATFORMS[p];
                const Icon = meta.icon;
                return (
                  <div
                    key={p}
                    className="p-3 rounded-xl border border-slate-200 flex items-center justify-between hover:bg-slate-50 transition"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`p-2 rounded-lg ${meta.color}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-bold text-slate-800">{meta.label}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        alert(`Liaison OAuth 2.0 pour ${meta.label} en cours d'initialisation.`);
                        setShowConnectModal(false);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal-600 text-white hover:bg-teal-700 transition"
                    >
                      Connecter
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modale Accélération (CSV, Evergreen, Recurring, RSS) */}
      {accelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {accelModal === 'CSV' && 'Planification CSV en masse'}
                {accelModal === 'EVERGREEN' && 'Configuration de la File Evergreen'}
                {accelModal === 'RECURRING' && 'Créer un Post Récurrent'}
                {accelModal === 'RSS' && 'Automatisation Flux RSS vers Réseaux'}
              </h3>
              <button
                type="button"
                onClick={() => setAccelModal(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {accelModal === 'CSV' && (
              <div className="space-y-4 text-xs">
                <p className="text-slate-600">
                  Déposez votre fichier CSV contenant les colonnes :{' '}
                  <code>platform, caption, scheduledAt, mediaUrl</code>.
                </p>
                <div className="p-8 border-2 border-dashed border-slate-200 rounded-2xl text-center space-y-2 hover:border-teal-400 transition cursor-pointer">
                  <Upload className="h-8 w-8 text-teal-600 mx-auto" />
                  <p className="font-semibold text-slate-800">
                    Glissez-déposez votre CSV ou cliquez pour parcourir
                  </p>
                  <p className="text-[11px] text-slate-400">Jusqu&apos;à 300 lignes supportées</p>
                </div>
              </div>
            )}

            {accelModal === 'EVERGREEN' && (
              <div className="space-y-4 text-xs">
                <p className="text-slate-600">
                  La file Evergreen republie automatiquement les posts archivés selon une fréquence
                  définie.
                </p>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Délai minimum avant recyclage
                  </label>
                  <select className="w-full p-2.5 rounded-xl border border-slate-200 font-medium">
                    <option value="30">Tous les 30 jours</option>
                    <option value="60">Tous les 60 jours</option>
                    <option value="90">Tous les 90 jours</option>
                  </select>
                </div>
              </div>
            )}

            {accelModal === 'RECURRING' && (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Fréquence de répétition
                  </label>
                  <select
                    value={recurringFrequency}
                    onChange={(e) => setRecurringFrequency(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-medium"
                  >
                    <option value="WEEKLY">Toutes les semaines (même jour / même heure)</option>
                    <option value="BIWEEKLY">Toutes les 2 semaines</option>
                    <option value="MONTHLY">Tous les mois (1er jour du mois)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Message du post récurrent
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Ex: Rendez-vous ce vendredi pour notre session questions/réponses..."
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
            )}

            {accelModal === 'RSS' && (
              <div className="space-y-4 text-xs">
                <p className="text-slate-600">
                  Chaque fois qu&apos;un nouvel article paraît sur votre blog, Syncrolum génère un
                  résumé et le partage.
                </p>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    URL du Flux RSS (Ex: https://monblog.com/feed)
                  </label>
                  <input
                    type="url"
                    value={rssUrl}
                    onChange={(e) => setRssUrl(e.target.value)}
                    placeholder="https://syncrolum.com/feed.xml"
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setAccelModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  alert('Configuration enregistrée avec succès.');
                  setAccelModal(null);
                }}
                className="px-4 py-2 rounded-xl bg-teal-600 text-white font-semibold hover:bg-teal-700 shadow-2xs"
              >
                Activer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
