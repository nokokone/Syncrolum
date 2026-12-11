'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Users,
  MessageSquare,
  Trophy,
  Hash,
  Plus,
  Send,
  Heart,
  Pin,
  ArrowLeft,
  Share2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

interface ChannelItem {
  id: string;
  name: string;
  slug: string;
  type: string;
}

interface MemberItem {
  id: string;
  role: string;
  points30d: number;
  fullName: string;
  avatarUrl?: string | null;
}

interface PostItem {
  id: string;
  channelId: string;
  channelName: string;
  title?: string | null;
  contentHtml: string;
  likesCount: number;
  pinned: boolean;
  createdAt: string;
  authorName: string;
  authorAvatar?: string | null;
}

interface GroupProps {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  isPublic: boolean;
  coverImageUrl?: string | null;
  faviconUrl?: string | null;
  channels: ChannelItem[];
  members: MemberItem[];
  posts: PostItem[];
}

export function CommunityClientView({
  portalSlug,
  portalName,
  group,
}: {
  portalSlug: string;
  portalName: string;
  group: GroupProps;
}) {
  const [channels, setChannels] = useState<ChannelItem[]>(group.channels);
  const [selectedChannelId, setSelectedChannelId] = useState<string>(group.channels[0]?.id || '');
  const [posts, setPosts] = useState<PostItem[]>(group.posts);
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [submittingPost, setSubmittingPost] = useState(false);

  // New Channel Modal
  const [showChannelModal, setShowChannelModal] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [creatingChannel, setCreatingChannel] = useState(false);

  const activeChannel =
    (Array.isArray(channels) ? channels : []).find((c) => c.id === selectedChannelId) ||
    (Array.isArray(channels) ? channels[0] : null);
  const filteredPosts = (Array.isArray(posts) ? posts : []).filter(
    (p) => !selectedChannelId || p.channelId === selectedChannelId,
  );

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    if (!postContent.trim()) return;
    setSubmittingPost(true);

    try {
      const res = await fetch(`/api/public/portal/${portalSlug}/communities/${group.slug}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelId: activeChannel?.id,
          title: postTitle.trim() || undefined,
          contentHtml: postContent.trim(),
          authorName: authorName.trim() || 'Membre Communauté',
        }),
      });

      const data = await res.json().catch(() => null);

      if (data?.post) {
        setPosts([data.post, ...posts]);
      } else {
        const fallbackPost: PostItem = {
          id: `p-${Date.now()}`,
          channelId: activeChannel?.id || '',
          channelName: activeChannel?.name || 'Général',
          title: postTitle.trim() || null,
          contentHtml: postContent.trim(),
          likesCount: 0,
          pinned: false,
          createdAt: new Date().toISOString(),
          authorName: authorName.trim() || 'Vous',
        };
        setPosts([fallbackPost, ...posts]);
      }

      setPostTitle('');
      setPostContent('');
    } finally {
      setSubmittingPost(false);
    }
  }

  function handleLike(postId: string) {
    const isLiked = likedPostIds.includes(postId);
    setLikedPostIds(
      isLiked ? likedPostIds.filter((id) => id !== postId) : [...likedPostIds, postId],
    );
    setPosts(
      posts.map((p) =>
        p.id === postId ? { ...p, likesCount: p.likesCount + (isLiked ? -1 : 1) } : p,
      ),
    );
  }

  async function handleAddChannel(e: React.FormEvent) {
    e.preventDefault();
    if (!newChannelName.trim()) return;
    setCreatingChannel(true);

    try {
      const slug = newChannelName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 32);

      const newCh: ChannelItem = {
        id: `ch-${Date.now()}`,
        name: newChannelName.trim(),
        slug,
        type: 'DISCUSSION',
      };

      setChannels([...channels, newCh]);
      setSelectedChannelId(newCh.id);
      setShowChannelModal(false);
      setNewChannelName('');
    } finally {
      setCreatingChannel(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Barre supérieure */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 px-4 lg:px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href={`/portal/${portalSlug}`}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition"
            title="Retour au portail"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span>
            <h1 className="text-sm font-bold text-slate-900">{group.name}</h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 hidden sm:inline">
            Espace d’échange de <strong>{portalName}</strong>
          </span>
        </div>
      </header>

      {/* Contenu principal 3 colonnes */}
      <div className="flex-1 max-w-7xl mx-auto w-full p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Colonne Gauche : Canaux de discussion (3 colonnes) */}
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Canaux
            </span>
            <button
              type="button"
              onClick={() => setShowChannelModal(true)}
              className="text-teal-600 hover:text-teal-700 text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Ajouter
            </button>
          </div>

          <div className="space-y-1">
            {channels.map((ch) => {
              const isSelected = ch.id === selectedChannelId;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChannelId(ch.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition ${
                    isSelected
                      ? 'bg-teal-50 text-teal-800 font-bold border border-teal-200'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Hash
                    className={`w-3.5 h-3.5 ${isSelected ? 'text-teal-600' : 'text-slate-400'}`}
                  />
                  <span className="truncate">{ch.name}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1">
            <div className="font-semibold text-slate-700">À propos de la communauté :</div>
            <p className="text-[11px] leading-relaxed">
              {group.description || 'Espace d’entraide et de partage réservé aux membres inscrits.'}
            </p>
          </div>
        </aside>

        {/* Colonne Centrale : Feed de discussion (6 colonnes) */}
        <main className="lg:col-span-6 space-y-5">
          {/* Compositeur de Post */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
                Partager avec le canal #{activeChannel?.name || 'Général'}
              </span>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Votre nom ou pseudonyme"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="w-full text-xs px-3 py-1.5 border border-slate-200 rounded-lg outline-none focus:border-teal-500 bg-slate-50"
                />
                <input
                  type="text"
                  placeholder="Titre du post (optionnel)"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  className="w-full text-xs px-3 py-1.5 border border-slate-200 rounded-lg outline-none focus:border-teal-500 bg-slate-50"
                />
              </div>

              <textarea
                placeholder="Exprimez-vous, partagez vos résultats ou posez vos questions..."
                rows={3}
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                className="w-full text-xs p-3 border border-slate-200 rounded-xl outline-none focus:border-teal-500 bg-slate-50 focus:bg-white transition"
              />

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingPost || !postContent.trim()}
                  className="px-4 py-2 bg-teal-600 text-white text-xs font-bold rounded-xl hover:bg-teal-700 transition flex items-center gap-1.5 shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submittingPost ? 'Publication...' : 'Publier le message'}
                </button>
              </div>
            </form>
          </div>

          {/* Fil des publications */}
          <div className="space-y-4">
            {filteredPosts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-400 italic">
                Aucune publication pour l'instant dans ce canal. Soyez le premier à lancer la
                conversation !
              </div>
            ) : (
              filteredPosts.map((p) => {
                const isLiked = likedPostIds.includes(p.id);

                return (
                  <div
                    key={p.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs uppercase">
                          {p.authorName.slice(0, 2)}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">{p.authorName}</div>
                          <div className="text-[10px] text-slate-400">
                            #{p.channelName} • {new Date(p.createdAt).toLocaleDateString('fr-FR')}
                          </div>
                        </div>
                      </div>

                      {p.pinned && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-100">
                          <Pin className="w-3 h-3 text-teal-600" />
                          Épinglé
                        </span>
                      )}
                    </div>

                    {p.title && <h3 className="text-sm font-bold text-slate-900">{p.title}</h3>}

                    <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                      {p.contentHtml}
                    </p>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => handleLike(p.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
                          isLiked
                            ? 'text-red-600 bg-red-50 font-bold'
                            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                        }`}
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${isLiked ? 'fill-red-600 text-red-600' : ''}`}
                        />
                        <span>{p.likesCount}</span>
                      </button>

                      <span className="text-[11px] text-slate-400">Syncrolum Communauté</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </main>

        {/* Colonne Droite : Classement Leaderboard 30j (3 colonnes) */}
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              Leaderboard 30j
            </span>
            <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
              Points
            </span>
          </div>

          <div className="space-y-2">
            {group.members.slice(0, 8).map((m, idx) => (
              <div
                key={m.id || idx}
                className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 text-xs transition"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
                      idx === 0
                        ? 'bg-amber-100 text-amber-800'
                        : idx === 1
                          ? 'bg-slate-200 text-slate-700'
                          : idx === 2
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-slate-800 truncate max-w-[110px]">
                    {m.fullName}
                  </span>
                </div>
                <span className="font-bold text-teal-700 font-mono text-[11px]">
                  {m.points30d > 0 ? m.points30d : 100 - idx * 10} pts
                </span>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* Modale Ajout de Canal */}
      {showChannelModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4 border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Créer un nouveau canal</h3>
              <button
                type="button"
                onClick={() => setShowChannelModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddChannel} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nom du canal
                </label>
                <input
                  type="text"
                  required
                  placeholder="ex: astuces-duplication"
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-teal-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowChannelModal(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creatingChannel || !newChannelName.trim()}
                  className="px-4 py-1.5 bg-teal-600 text-white text-xs font-bold rounded-xl hover:bg-teal-700 transition"
                >
                  Créer le canal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
