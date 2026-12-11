'use client';

import { useState } from 'react';
import {
  Users,
  Plus,
  Search,
  MessageSquare,
  Sparkles,
  Trophy,
  Calendar,
  BookOpen,
  Pin,
  Send,
  UserPlus,
  Shield,
  ArrowLeft,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { api } from '@/lib/api';

export interface CommunityGroupItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isPublic: boolean;
  faviconUrl: string | null;
  coverImageUrl: string | null;
  ownerEmail: string | null;
  channels?: Array<{ id: string; name: string; slug: string; type: string }>;
  members?: Array<{
    id: string;
    role: string;
    points30d: number;
    member: { fullName: string | null; email: string; avatarUrl: string | null };
  }>;
  _count?: { members: number; posts: number; courses: number };
}

export interface LeaderboardItem {
  rank: number;
  memberId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: string;
  points30d: number;
}

export interface CommunityPostItem {
  id: string;
  channelId: string;
  title: string | null;
  contentHtml: string;
  pinned: boolean;
  createdAt: string;
  member?: { id: string; fullName: string | null; email: string; avatarUrl: string | null };
}

interface CommunitiesViewProps {
  initialGroups: CommunityGroupItem[];
  portalSlug: string;
  subTab?: 'groups' | 'settings' | 'mobile';
}

export function CommunitiesView({
  initialGroups,
  portalSlug,
  subTab = 'groups',
}: CommunitiesViewProps) {
  const [groups, setGroups] = useState<CommunityGroupItem[]>(initialGroups);
  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<CommunityGroupItem | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  const [posts, setPosts] = useState<CommunityPostItem[]>([]);
  const [activeTab, setActiveTab] = useState<
    'discussion' | 'learning' | 'events' | 'leaderboard' | 'members' | 'chat'
  >('discussion');

  // Modale création groupe
  const [createModal, setCreateModal] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createDesc, setCreateDesc] = useState('');
  const [createIsPublic, setCreateIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);

  // Modale invitation membre
  const [inviteModal, setInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'MEMBER' | 'MODERATOR' | 'ADMIN'>('MEMBER');
  const [inviting, setInviting] = useState(false);

  // Modale transfert propriété
  const [transferModal, setTransferModal] = useState(false);
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [transferring, setTransferring] = useState(false);

  // Nouveau post
  const [newPostContent, setNewPostContent] = useState('');
  const [posting, setPosting] = useState(false);

  async function reloadGroups() {
    try {
      const res = await api<{ groups: CommunityGroupItem[] }>(
        '/api/syncrolum/memberships/communities',
      );
      setGroups(res.groups || []);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleOpenGroup(groupId: string) {
    try {
      const res = await api<{ group: CommunityGroupItem; leaderboard: any[] }>(
        `/api/syncrolum/memberships/communities/${groupId}`,
      );
      if (res.group) {
        setSelectedGroup(res.group);
        setLeaderboard(res.leaderboard || []);
        // Charger les posts
        const postsRes = await api<{ posts: CommunityPostItem[] }>(
          `/api/syncrolum/memberships/communities/${groupId}/posts`,
        );
        setPosts(postsRes.posts || []);
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!createName.trim()) return;
    setCreating(true);
    try {
      const res = await api<{ success: boolean; group: CommunityGroupItem }>(
        '/api/syncrolum/memberships/communities',
        {
          method: 'POST',
          body: JSON.stringify({
            name: createName.trim(),
            description: createDesc.trim().slice(0, 150) || undefined,
            isPublic: createIsPublic,
          }),
        },
      );
      if (res.group) {
        await reloadGroups();
        setCreateModal(false);
        setCreateName('');
        setCreateDesc('');
        handleOpenGroup(res.group.id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  }

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGroup || !newPostContent.trim()) return;
    setPosting(true);
    try {
      const firstChannel = selectedGroup.channels?.[0];
      if (!firstChannel) return;
      await api(`/api/syncrolum/memberships/communities/${selectedGroup.id}/posts`, {
        method: 'POST',
        body: JSON.stringify({
          channelId: firstChannel.id,
          contentHtml: newPostContent.trim(),
        }),
      });
      setNewPostContent('');
      const postsRes = await api<{ posts: any[] }>(
        `/api/syncrolum/memberships/communities/${selectedGroup.id}/posts`,
      );
      setPosts(postsRes.posts || []);
    } catch (err) {
      console.error(err);
    } finally {
      setPosting(false);
    }
  }

  async function handleInviteMember(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGroup || !inviteEmail.trim()) return;
    setInviting(true);
    try {
      await api(`/api/syncrolum/memberships/communities/${selectedGroup.id}/invite`, {
        method: 'POST',
        body: JSON.stringify({
          email: inviteEmail.trim(),
          role: inviteRole,
        }),
      });
      setInviteModal(false);
      setInviteEmail('');
      handleOpenGroup(selectedGroup.id);
    } catch (err) {
      console.error(err);
    } finally {
      setInviting(false);
    }
  }

  async function handleTransferOwnership(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGroup || !newOwnerEmail.trim()) return;
    setTransferring(true);
    try {
      await api(`/api/syncrolum/memberships/communities/${selectedGroup.id}/transfer-ownership`, {
        method: 'POST',
        body: JSON.stringify({ newOwnerEmail: newOwnerEmail.trim() }),
      });
      setTransferModal(false);
      setNewOwnerEmail('');
      handleOpenGroup(selectedGroup.id);
      reloadGroups();
    } catch (err) {
      console.error(err);
    } finally {
      setTransferring(false);
    }
  }

  // VUE GROUPE COMMUNAUTAIRE SÉLECTIONNÉ
  if (selectedGroup) {
    const groupPublicUrl = `/portal/${portalSlug}/communities/${selectedGroup.slug}`;

    return (
      <div className="space-y-6">
        {/* Header Groupe */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 border border-slate-200 rounded-xl shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedGroup(null)}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
              title="Retour aux groupes"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">{selectedGroup.name}</h3>
                <span className="text-[11px] px-2 py-0.5 rounded bg-teal-50 text-teal-700 font-medium">
                  {selectedGroup.isPublic ? 'Communauté Publique' : 'Groupe Privé'}
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Propriétaire : {selectedGroup.ownerEmail || 'Admin'} •{' '}
                {selectedGroup._count?.members || 0} membres
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setInviteModal(true)}
              className="px-3 py-1.5 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition flex items-center gap-1.5 shadow-sm"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Inviter un membre
            </button>
            <button
              onClick={() => setTransferModal(true)}
              className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-200 transition"
            >
              Transférer la propriété
            </button>
            <a
              href={groupPublicUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 bg-teal-50 text-teal-700 text-xs font-medium rounded-lg hover:bg-teal-100 transition flex items-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Vue Publique
            </a>
          </div>
        </div>

        {/* Sous-navigation 6 onglets */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2 text-xs font-medium text-slate-600">
          {[
            { id: 'discussion', label: 'Discussion & Fil', icon: MessageSquare },
            { id: 'leaderboard', label: 'Classement 30 Jours', icon: Trophy },
            { id: 'members', label: 'Membres', icon: Users },
            { id: 'learning', label: 'Apprentissage', icon: BookOpen },
            { id: 'events', label: 'Événements', icon: Calendar },
            { id: 'chat', label: 'Chat Libre', icon: Sparkles },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() =>
                  setActiveTab(
                    tab.id as
                      | 'discussion'
                      | 'learning'
                      | 'events'
                      | 'leaderboard'
                      | 'members'
                      | 'chat',
                  )
                }
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition ${
                  activeTab === tab.id
                    ? 'bg-teal-50 text-teal-700 font-bold'
                    : 'hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* VUE DISCUSSION */}
        {activeTab === 'discussion' && (
          <div className="space-y-4 max-w-2xl">
            {/* Boîte de publication */}
            <div className="bg-white p-4 border border-slate-200 rounded-xl shadow-sm space-y-3">
              <textarea
                rows={3}
                placeholder="Partagez une idée, une question ou une victoire avec la communauté..."
                value={newPostContent}
                onChange={(e) => setNewPostContent(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
              />
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  Canal : Général (+10 points membre)
                </span>
                <button
                  onClick={handleCreatePost}
                  disabled={posting || !newPostContent.trim()}
                  className="px-4 py-1.5 bg-teal-600 text-white rounded-lg text-xs font-semibold hover:bg-teal-700 transition flex items-center gap-1.5"
                >
                  {posting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  Publier
                </button>
              </div>
            </div>

            {/* Liste des posts */}
            <div className="space-y-3">
              {posts.length === 0 ? (
                <div className="p-8 text-center bg-white border border-slate-200 rounded-xl text-xs text-slate-400 italic">
                  Aucun message pour l'instant. Soyez le premier à lancer la conversation !
                </div>
              ) : (
                posts.map((post) => (
                  <div
                    key={post.id}
                    className="bg-white p-4 border border-slate-200 rounded-xl shadow-sm space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center font-bold text-xs uppercase">
                          {((post.member?.fullName || post.member?.email) ?? '').slice(0, 2)}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {post.member?.fullName || post.member?.email}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {new Date(post.createdAt).toLocaleDateString('fr-FR')}
                          </div>
                        </div>
                      </div>
                      {post.pinned && (
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-semibold flex items-center gap-1">
                          <Pin className="w-3 h-3" /> Épinglé
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                      {post.contentHtml}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* VUE LEADERBOARD 30 JOURS */}
        {activeTab === 'leaderboard' && (
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm space-y-4 max-w-xl">
            <div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                Classement des Membres les Plus Actifs (30 derniers jours)
              </h4>
              <p className="text-xs text-slate-500">
                Les points récompensent les publications, réponses et entraide.
              </p>
            </div>

            <div className="divide-y divide-slate-100">
              {leaderboard.map((item) => (
                <div key={item.memberId} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] ${
                        item.rank === 1
                          ? 'bg-amber-100 text-amber-800'
                          : item.rank === 2
                            ? 'bg-slate-200 text-slate-700'
                            : item.rank === 3
                              ? 'bg-amber-50 text-amber-900'
                              : 'text-slate-400'
                      }`}
                    >
                      {item.rank}
                    </span>
                    <div>
                      <div className="font-bold text-slate-800">{item.name}</div>
                      <div className="text-[11px] text-slate-400">{item.role}</div>
                    </div>
                  </div>
                  <span className="font-bold text-teal-700 font-mono">{item.points30d} pts</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VUE MEMBRES */}
        {activeTab === 'members' && (
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm space-y-4 max-w-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">
                Membres du Groupe ({selectedGroup.members?.length || 0})
              </h4>
              <button
                onClick={() => setInviteModal(true)}
                className="px-3 py-1.5 bg-teal-600 text-white rounded-lg text-xs font-semibold hover:bg-teal-700 transition"
              >
                + Inviter
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {(selectedGroup.members || []).map((m) => (
                <div key={m.id} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center font-bold text-xs uppercase">
                      {(m.member.fullName || m.member.email).slice(0, 2)}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">
                        {m.member.fullName || 'Membre'}
                      </div>
                      <div className="text-slate-400">{m.member.email}</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VUE APPRENTISSAGE */}
        {activeTab === 'learning' && (
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm text-xs text-slate-500">
            Formations liées à ce groupe communautaire. Les membres y accèdent directement depuis
            leur portail.
          </div>
        )}

        {/* VUE ÉVÉNEMENTS */}
        {activeTab === 'events' && (
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm text-xs text-slate-500">
            Sessions en direct et webinaires réservés aux membres du groupe.
          </div>
        )}

        {/* VUE CHAT */}
        {activeTab === 'chat' && (
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm text-xs text-slate-500">
            Salon de discussion instantané actif.
          </div>
        )}

        {/* MODALE INVITATION */}
        {inviteModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 border border-slate-200">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-semibold text-slate-900">
                  Inviter dans {selectedGroup.name}
                </h4>
                <button
                  onClick={() => setInviteModal(false)}
                  className="text-slate-400 hover:text-slate-600 text-sm"
                >
                  ✕
                </button>
              </div>
              <form onSubmit={handleInviteMember} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email du membre
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="membre@exemple.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Rôle accordé
                  </label>
                  <select
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(e.target.value as 'MEMBER' | 'MODERATOR' | 'ADMIN')
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none bg-white"
                  >
                    <option value="MEMBER">Membre Standard</option>
                    <option value="MODERATOR">Modérateur</option>
                    <option value="ADMIN">Administrateur</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={inviting}
                  className="w-full py-2 bg-teal-600 text-white rounded-lg text-xs font-semibold hover:bg-teal-700 transition flex items-center justify-center gap-2"
                >
                  {inviting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UserPlus className="w-3.5 h-3.5" />
                  )}
                  Valider l’invitation
                </button>
              </form>
            </div>
          </div>
        )}

        {/* MODALE TRANSFERT PROPRIÉTÉ */}
        {transferModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 border border-slate-200">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-semibold text-slate-900">
                  Transférer la Propriété du Groupe
                </h4>
                <button
                  onClick={() => setTransferModal(false)}
                  className="text-slate-400 hover:text-slate-600 text-sm"
                >
                  ✕
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Cette action transfère l’administration suprême du groupe à un autre membre. Votre
                compte restera Administrateur.
              </p>
              <form onSubmit={handleTransferOwnership} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email du nouveau propriétaire
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="nouveau.proprietaire@domaine.com"
                    value={newOwnerEmail}
                    onChange={(e) => setNewOwnerEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={transferring}
                  className="w-full py-2 bg-rose-600 text-white rounded-lg text-xs font-semibold hover:bg-rose-700 transition flex items-center justify-center gap-2"
                >
                  {transferring ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Shield className="w-3.5 h-3.5" />
                  )}
                  Confirmer le Transfert
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // VUE LISTE DES GROUPES
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Rechercher un groupe communautaire..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500 bg-white shadow-sm"
          />
        </div>

        <button
          onClick={() => setCreateModal(true)}
          className="px-4 py-2 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition flex items-center gap-2 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Créer un Groupe
        </button>
      </div>

      {groups.length === 0 ? (
        <div className="p-12 text-center bg-white border border-slate-200 rounded-xl space-y-3">
          <Users className="w-10 h-10 text-teal-600 mx-auto opacity-70" />
          <h4 className="text-sm font-bold text-slate-900">Aucun groupe communautaire</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Créez votre premier espace communautaire avec des canaux de discussion, des événements
            et un classement gamifié.
          </p>
          <button
            onClick={() => setCreateModal(true)}
            className="px-4 py-2 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition inline-flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" />
            Créer un groupe
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {groups.map((group) => (
            <div
              key={group.id}
              onClick={() => handleOpenGroup(group.id)}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-teal-500 hover:shadow-md transition cursor-pointer flex flex-col group"
            >
              <div className="h-32 bg-gradient-to-r from-teal-500 to-emerald-600 flex items-center justify-center text-white relative">
                <Users className="w-8 h-8 opacity-80" />
                <span className="absolute top-2.5 right-2.5 text-[10px] bg-white/20 backdrop-blur-sm px-2 py-0.5 rounded font-bold">
                  {group.isPublic ? 'Public' : 'Privé'}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition">
                    {group.name}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {group.description || 'Espace d’échange exclusif pour les membres.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>{group._count?.members || 0} membres</span>
                  <span>{group._count?.posts || 0} posts</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODALE CRÉATION GROUPE */}
      {createModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 border border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-teal-600" />
                Créer un Groupe Communautaire
              </h4>
              <button
                onClick={() => setCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nom du groupe
                </label>
                <input
                  type="text"
                  required
                  placeholder="ex: Cercle des Leaders Syncrolum"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description brève ({createDesc.length}/150)
                </label>
                <textarea
                  rows={2}
                  maxLength={150}
                  placeholder="Objectif du groupe..."
                  value={createDesc}
                  onChange={(e) => setCreateDesc(e.target.value.slice(0, 150))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={createIsPublic}
                  onChange={(e) => setCreateIsPublic(e.target.checked)}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <span>Groupe visible publiquement sur le portail</span>
              </label>

              <button
                type="submit"
                disabled={creating}
                className="w-full py-2.5 bg-teal-600 text-white rounded-lg text-xs font-semibold hover:bg-teal-700 transition flex items-center justify-center gap-2"
              >
                {creating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                Créer le Groupe
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
