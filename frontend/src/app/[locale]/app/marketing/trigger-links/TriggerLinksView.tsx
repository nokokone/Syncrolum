'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Link2,
  Plus,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  BarChart3,
  Users,
  Power,
  Loader2,
  Search,
  Pencil,
  X,
  Zap,
} from 'lucide-react';

interface TriggerLinkItem {
  id: string;
  slug: string;
  name: string;
  destinationUrl: string;
  description: string | null;
  isActive: boolean;
  totalClicks: number;
  uniqueClicks: number;
  createdAt: string;
}

export function TriggerLinksView() {
  const [links, setLinks] = useState<TriggerLinkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modale
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<TriggerLinkItem | null>(null);
  const [name, setName] = useState('');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Copied indicator
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadLinks = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/syncrolum/trigger-links');
      if (res.ok) {
        const data = await res.json();
        setLinks(data.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLinks();
  }, [loadLinks]);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const getPublicUrl = (l: TriggerLinkItem) => `${origin}/l/${l.slug}`;

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      /* ignore */
    }
  };

  const handleOpenModal = (link?: TriggerLinkItem) => {
    setError(null);
    if (link) {
      setEditingLink(link);
      setName(link.name);
      setDestinationUrl(link.destinationUrl);
      setSlug(link.slug);
      setDescription(link.description || '');
    } else {
      setEditingLink(null);
      setName('');
      setDestinationUrl('');
      setSlug('');
      setDescription('');
    }
    setIsModalOpen(true);
  };

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !destinationUrl.trim()) return;
    setSaving(true);
    setError(null);
    try {
      let finalUrl = destinationUrl.trim();
      if (!/^https?:\/\//i.test(finalUrl)) {
        finalUrl = `https://${finalUrl}`;
      }

      if (editingLink) {
        const res = await fetch(`/api/syncrolum/trigger-links/${editingLink.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            destinationUrl: finalUrl,
            description: description.trim() || null,
          }),
        });
        if (res.ok) {
          setIsModalOpen(false);
          void loadLinks();
        } else {
          const err = await res.json();
          setError(err.message || 'Erreur lors de la mise à jour');
        }
      } else {
        const res = await fetch('/api/syncrolum/trigger-links', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            destinationUrl: finalUrl,
            slug: slug.trim() || undefined,
            description: description.trim() || undefined,
          }),
        });
        if (res.ok) {
          setIsModalOpen(false);
          void loadLinks();
        } else {
          const err = await res.json();
          setError(err.message || 'Erreur lors de la création');
        }
      }
    } catch {
      setError('Erreur réseau');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (link: TriggerLinkItem) => {
    try {
      const res = await fetch(`/api/syncrolum/trigger-links/${link.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !link.isActive }),
      });
      if (res.ok) {
        setLinks((prev) =>
          prev.map((l) => (l.id === link.id ? { ...l, isActive: !link.isActive } : l)),
        );
      }
    } catch {
      /* ignore */
    }
  };

  const handleDeleteLink = async (id: string) => {
    if (!confirm('Supprimer ce lien déclencheur ?')) return;
    try {
      const res = await fetch(`/api/syncrolum/trigger-links/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setLinks((prev) => prev.filter((l) => l.id !== id));
      }
    } catch {
      alert('Erreur lors de la suppression');
    }
  };

  const totalClicks = links.reduce((sum, l) => sum + l.totalClicks, 0);
  const totalUnique = links.reduce((sum, l) => sum + l.uniqueClicks, 0);

  const filteredLinks = links.filter((l) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      l.name.toLowerCase().includes(q) ||
      l.slug.toLowerCase().includes(q) ||
      l.destinationUrl.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
              <Link2 className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Trigger Links (Liens Déclencheurs)</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Liens intelligents avec tracking de clics. Chaque clic met à jour automatiquement le
            profil du contact et peut déclencher un workflow d&apos;automatisation.
          </p>
        </div>

        <button
          onClick={() => handleOpenModal()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>+ Créer un Trigger Link</span>
        </button>
      </div>

      {/* Cartes Métriques */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
            <Link2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{links.length}</div>
            <div className="text-xs font-medium text-slate-500">Liens actifs & configurés</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{totalClicks}</div>
            <div className="text-xs font-medium text-slate-500">Clics cumulés</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-700">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{totalUnique}</div>
            <div className="text-xs font-medium text-slate-500">Visiteurs uniques tracés</div>
          </div>
        </div>
      </div>

      {/* Barre de recherche */}
      <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher par nom, URL ou slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl text-xs border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
          />
        </div>
      </div>

      {/* Tableau des Liens */}
      {loading ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin text-teal-600 mx-auto mb-2" />
          Chargement de vos liens déclencheurs...
        </div>
      ) : filteredLinks.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
          <Link2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-800">Aucun Trigger Link</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Créez votre premier lien traçable pour déclencher des actions CRM dès qu&apos;un contact
            clique.
          </p>
          <button
            onClick={() => handleOpenModal()}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Créer un lien</span>
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Nom & Destination</th>
                  <th className="py-3 px-4">Lien Court & Shortcode</th>
                  <th className="py-3 px-4 text-center">Clics</th>
                  <th className="py-3 px-4 text-center">Statut</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredLinks.map((link) => (
                  <tr key={link.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 text-sm">{link.name}</div>
                      <a
                        href={link.destinationUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-500 hover:text-teal-700 flex items-center gap-1 text-[11px] truncate max-w-xs mt-0.5"
                      >
                        <span className="truncate">{link.destinationUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </td>

                    <td className="py-3.5 px-4 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 text-[11px]">
                          {getPublicUrl(link)}
                        </span>
                        <button
                          onClick={() => copyText(getPublicUrl(link), `url-${link.id}`)}
                          className="text-slate-400 hover:text-teal-700 p-0.5 transition cursor-pointer"
                          title="Copier l'URL courte"
                        >
                          {copiedId === `url-${link.id}` ? (
                            <Check className="w-3.5 h-3.5 text-teal-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded text-[10px]">
                          {`{{trigger_link.${link.slug}}}`}
                        </span>
                        <button
                          onClick={() =>
                            copyText(`{{trigger_link.${link.slug}}}`, `tag-${link.id}`)
                          }
                          className="text-slate-400 hover:text-teal-700 p-0.5 transition cursor-pointer"
                          title="Copier le shortcode"
                        >
                          {copiedId === `tag-${link.id}` ? (
                            <Check className="w-3.5 h-3.5 text-teal-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <div className="font-bold text-slate-900">{link.totalClicks}</div>
                      <div className="text-[10px] text-slate-400">{link.uniqueClicks} uniques</div>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => handleToggleActive(link)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                          link.isActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <Power className="w-3 h-3" />
                        <span>{link.isActive ? 'Actif' : 'Inactif'}</span>
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleOpenModal(link)}
                          className="p-1 text-slate-400 hover:text-teal-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                          title="Modifier"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteLink(link.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                          title="Supprimer"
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
        </div>
      )}

      {/* Modale Création / Édition */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {editingLink ? 'Modifier le Trigger Link' : 'Nouveau Trigger Link'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSaveLink} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nom du lien *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Prise de RDV VIP, Offre Black Friday"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">URL de destination *</label>
                <input
                  type="url"
                  required
                  placeholder="https://syncrolum.com/tarifs"
                  value={destinationUrl}
                  onChange={(e) => setDestinationUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {!editingLink && (
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Slug personnalisé (optionnel)
                  </label>
                  <div className="flex items-center">
                    <span className="px-3 py-2 bg-slate-100 border border-r-0 border-slate-200 rounded-l-xl text-slate-500 text-xs font-mono">
                      /l/
                    </span>
                    <input
                      type="text"
                      placeholder="mon-offre"
                      value={slug}
                      onChange={(e) =>
                        setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                      }
                      className="w-full px-3 py-2 rounded-r-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono text-xs"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Description (optionnelle)
                </label>
                <textarea
                  rows={3}
                  placeholder="Note interne sur le rôle de ce lien..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingLink ? 'Enregistrer' : 'Créer le lien'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
