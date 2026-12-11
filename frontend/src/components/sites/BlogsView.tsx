'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import {
  FileText,
  Plus,
  Trash2,
  ExternalLink,
  BookOpen,
  Calendar,
  Sparkles,
  Search,
  CheckCircle2,
  Clock,
  ArrowLeft,
  Eye,
} from 'lucide-react';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';

type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  contentHtml: string;
  coverImageUrl: string | null;
  authorName: string;
  category: string;
  tags: string[];
  wordCount: number;
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
};

type BlogSite = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  domain: string | null;
  status: 'DRAFT' | 'PUBLISHED';
  createdAt: string;
  _count?: { posts: number };
};

type BlogKpi = {
  totalPosts: number;
  publishedSites: number;
  weeklyVisitors: number;
};

export function BlogsView() {
  const { toast } = useToast();
  const [blogs, setBlogs] = useState<BlogSite[]>([]);
  const [kpi, setKpi] = useState<BlogKpi>({ totalPosts: 0, publishedSites: 0, weeklyVisitors: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedBlog, setSelectedBlog] = useState<BlogSite | null>(null);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);

  // New Blog Modal
  const [showNewBlog, setShowNewBlog] = useState(false);
  const [blogName, setBlogName] = useState('');
  const [blogDesc, setBlogDesc] = useState('');
  const [blogDomain, setBlogDomain] = useState('');

  // Post Editor Drawer/Modal
  const [editingPost, setEditingPost] = useState<Partial<BlogPost> | null>(null);
  const [isNewPost, setIsNewPost] = useState(false);
  const [savingPost, setSavingPost] = useState(false);

  // Delete
  const [deletingBlog, setDeletingBlog] = useState<BlogSite | null>(null);
  const [deletingPost, setDeletingPost] = useState<BlogPost | null>(null);

  const loadBlogs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ blogs?: BlogSite[]; items?: BlogSite[]; kpi?: BlogKpi }>(
        '/api/syncrolum/sites/blogs',
      );
      const bList = data.blogs || data.items || [];
      setBlogs(bList);
      if (data.kpi) setKpi(data.kpi);
      if (bList.length > 0 && !selectedBlog) {
        setSelectedBlog(bList[0] || null);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedBlog]);

  const loadPosts = useCallback(async (blogId: string) => {
    setLoadingPosts(true);
    try {
      const data = await api<{ posts?: BlogPost[]; items?: BlogPost[] }>(
        `/api/syncrolum/sites/blogs/${blogId}/posts`,
      );
      setPosts(data.posts || data.items || []);
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    void loadBlogs();
  }, [loadBlogs]);

  useEffect(() => {
    if (selectedBlog) {
      void loadPosts(selectedBlog.id);
    }
  }, [selectedBlog, loadPosts]);

  async function handleCreateBlog(e: React.FormEvent) {
    e.preventDefault();
    if (!blogName) return;
    try {
      const res = await api<{ ok: boolean; blog: BlogSite }>('/api/syncrolum/sites/blogs', {
        method: 'POST',
        body: { name: blogName, description: blogDesc, domain: blogDomain },
      });
      setShowNewBlog(false);
      setBlogName('');
      setBlogDesc('');
      setBlogDomain('');
      toast('Blog créé avec succès !', 'success');
      await loadBlogs();
      setSelectedBlog(res.blog);
    } catch {
      toast('Impossible de créer le blog', 'error');
    }
  }

  async function handleSavePost(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBlog || !editingPost?.title) return;
    setSavingPost(true);
    try {
      if (isNewPost) {
        await api(`/api/syncrolum/sites/blogs/${selectedBlog.id}/posts`, {
          method: 'POST',
          body: {
            title: editingPost.title,
            excerpt: editingPost.excerpt,
            contentHtml: editingPost.contentHtml || '',
            category: editingPost.category || 'Général',
            authorName: editingPost.authorName || 'Équipe Syncrolum',
            isPublished: editingPost.isPublished || false,
          },
        });
      } else if (editingPost.id) {
        await api(`/api/syncrolum/sites/blogs/${selectedBlog.id}/posts/${editingPost.id}`, {
          method: 'PATCH',
          body: {
            title: editingPost.title,
            excerpt: editingPost.excerpt,
            contentHtml: editingPost.contentHtml,
            category: editingPost.category,
            authorName: editingPost.authorName,
            isPublished: editingPost.isPublished,
          },
        });
      }
      toast('Article enregistré avec succès !', 'success');
      setEditingPost(null);
      void loadPosts(selectedBlog.id);
      void loadBlogs();
    } catch {
      toast('Erreur lors de l’enregistrement de l’article', 'error');
    } finally {
      setSavingPost(false);
    }
  }

  async function handleDeleteBlog() {
    if (!deletingBlog) return;
    try {
      await api(`/api/syncrolum/sites/blogs/${deletingBlog.id}`, { method: 'DELETE' });
      setDeletingBlog(null);
      setSelectedBlog(null);
      void loadBlogs();
    } catch {
      /* silent */
    }
  }

  async function handleDeletePost() {
    if (!deletingPost || !selectedBlog) return;
    try {
      await api(`/api/syncrolum/sites/blogs/${selectedBlog.id}/posts/${deletingPost.id}`, {
        method: 'DELETE',
      });
      setDeletingPost(null);
      void loadPosts(selectedBlog.id);
      void loadBlogs();
    } catch {
      /* silent */
    }
  }

  const liveWordCount = (editingPost?.contentHtml || '')
    .replace(/<[^>]*>/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total articles publiés</span>
            <FileText className="h-4 w-4 text-teal-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{kpi.totalPosts}</p>
          <p className="text-xs text-slate-500 mt-1">Sur l&apos;ensemble de vos blogs</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Sites de blog actifs</span>
            <BookOpen className="h-4 w-4 text-teal-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{kpi.publishedSites}</p>
          <p className="text-xs text-emerald-600 font-semibold mt-1">100% en ligne</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Visiteurs / Semaine</span>
            <Sparkles className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-teal-700 mt-2">
            {kpi.weeklyVisitors.toLocaleString('fr-FR')}
          </p>
          <p className="text-xs text-emerald-600 font-semibold mt-1">Trafic SEO organique</p>
        </div>
      </div>

      {/* Main Blog Management Area */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-700">Sélectionnez le Blog :</span>
            <select
              value={selectedBlog?.id || ''}
              onChange={(e) => {
                const b = blogs.find((x) => x.id === e.target.value);
                setSelectedBlog(b || null);
              }}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-900 outline-none focus:border-teal-500"
            >
              {blogs.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b._count?.posts ?? 0} articles)
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewBlog(true)}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              + Nouveau Blog
            </button>
            {selectedBlog && (
              <button
                type="button"
                onClick={() => {
                  setIsNewPost(true);
                  setEditingPost({
                    title: '',
                    excerpt: '',
                    contentHtml: '',
                    category: 'Stratégie & MLM',
                    authorName: 'Équipe Syncrolum',
                    isPublished: true,
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition"
              >
                <Plus className="h-4 w-4" />
                Nouvel Article
              </button>
            )}
          </div>
        </div>

        {/* Posts Table */}
        {loadingPosts ? (
          <div className="p-8 text-center text-xs text-slate-400">Chargement des articles…</div>
        ) : posts.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            Aucun article pour ce blog. Cliquez sur &quot;Nouvel Article&quot; pour commencer à
            publier !
          </div>
        ) : (
          <div className="overflow-hidden border border-slate-100 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Titre de l&apos;article</th>
                  <th className="py-3 px-4">Catégorie</th>
                  <th className="py-3 px-4">Mots</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {posts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3.5 px-4 font-bold text-slate-900 max-w-xs truncate">
                      {p.title}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                        {p.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">{p.wordCount} mots</td>
                    <td className="py-3.5 px-4">
                      {p.isPublished ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="h-3 w-3" /> En ligne
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          <Clock className="h-3 w-3" /> Brouillon
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {new Date(p.createdAt).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewPost(false);
                            setEditingPost(p);
                          }}
                          className="font-bold text-teal-600 hover:text-teal-700 text-xs"
                        >
                          Éditer
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingPost(p)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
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

      {/* Modal Créer un Blog */}
      <Modal
        open={showNewBlog}
        onClose={() => setShowNewBlog(false)}
        title="Créer un nouveau Blog"
        maxWidth="md"
      >
        <form onSubmit={handleCreateBlog} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Nom du Blog</label>
            <input
              type="text"
              required
              value={blogName}
              onChange={(e) => setBlogName(e.target.value)}
              placeholder="Ex: Le Journal du Leader MLM"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Méta-description (Max 100 caractères)
            </label>
            <input
              type="text"
              maxLength={100}
              value={blogDesc}
              onChange={(e) => setBlogDesc(e.target.value)}
              placeholder="Conseils et stratégies pour accélérer votre duplication d’équipe."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
            />
            <span className="text-[10px] text-slate-400">{blogDesc.length}/100 caractères</span>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Domaine rattaché (Optionnel)
            </label>
            <input
              type="text"
              value={blogDomain}
              onChange={(e) => setBlogDomain(e.target.value)}
              placeholder="blog.votresite.com"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500 font-mono"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewBlog(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700"
            >
              Créer le blog
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal / Drawer Éditer un Article avec Compteur de Mots */}
      <Modal
        open={!!editingPost}
        onClose={() => setEditingPost(null)}
        title={isNewPost ? 'Rédiger un nouvel article' : 'Modifier l’article'}
        maxWidth="xl"
      >
        <form onSubmit={handleSavePost} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Titre de l&apos;article</label>
              <input
                type="text"
                required
                value={editingPost?.title || ''}
                onChange={(e) => setEditingPost({ ...editingPost, title: e.target.value })}
                placeholder="Ex: Les 5 Clés de la Duplication d’Équipe en 2026"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Catégorie</label>
              <input
                type="text"
                value={editingPost?.category || 'Général'}
                onChange={(e) => setEditingPost({ ...editingPost, category: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Extrait court (Résumé SEO)
            </label>
            <textarea
              rows={2}
              value={editingPost?.excerpt || ''}
              onChange={(e) => setEditingPost({ ...editingPost, excerpt: e.target.value })}
              placeholder="Aperçu affiché dans les résultats Google et réseaux sociaux..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-slate-700">
                Contenu de l&apos;article (HTML / Markdown)
              </label>
              <span className="font-mono text-teal-700 font-bold bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                {liveWordCount} mots
              </span>
            </div>
            <textarea
              rows={8}
              value={editingPost?.contentHtml || ''}
              onChange={(e) => setEditingPost({ ...editingPost, contentHtml: e.target.value })}
              placeholder="Rédigez ici votre contenu ou collez votre texte formaté..."
              className="w-full rounded-lg border border-slate-200 p-3 text-slate-900 outline-none focus:border-teal-500 font-mono text-xs leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
              <input
                type="checkbox"
                checked={editingPost?.isPublished ?? true}
                onChange={(e) => setEditingPost({ ...editingPost, isPublished: e.target.checked })}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span>Publier immédiatement cet article en ligne</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 font-semibold text-slate-700 hover:bg-slate-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={savingPost}
                className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700 shadow-xs"
              >
                {savingPost ? 'Enregistrement…' : 'Enregistrer l’article'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Modals */}
      <ConfirmDelete
        open={!!deletingBlog}
        onClose={() => setDeletingBlog(null)}
        onConfirm={handleDeleteBlog}
        itemLabel={deletingBlog?.name || 'ce blog'}
      />
      <ConfirmDelete
        open={!!deletingPost}
        onClose={() => setDeletingPost(null)}
        onConfirm={handleDeletePost}
        itemLabel={deletingPost?.title || 'cet article'}
      />
    </div>
  );
}
