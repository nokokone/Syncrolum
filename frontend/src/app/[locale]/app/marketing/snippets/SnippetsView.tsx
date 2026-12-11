'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Scissors,
  Plus,
  Trash2,
  Copy,
  Check,
  Pencil,
  Loader2,
  Search,
  Folder,
  FolderPlus,
  Mail,
  MessageSquare,
  Phone,
  Sparkles,
  X,
} from 'lucide-react';

interface SnippetFolder {
  id: string;
  name: string;
  _count?: { snippets: number };
}

interface SnippetItem {
  id: string;
  name: string;
  slug: string;
  body: string;
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'ALL';
  folderId?: string | null;
  folder?: { id: string; name: string } | null;
  updatedAt: string;
}

const VARIABLES = [
  { label: 'Prénom', tag: '{{contact.first_name}}' },
  { label: 'Nom', tag: '{{contact.last_name}}' },
  { label: 'Email', tag: '{{contact.email}}' },
  { label: 'Téléphone', tag: '{{contact.phone}}' },
  { label: 'Organisation', tag: '{{organization.name}}' },
  { label: 'Lien désabonnement', tag: '{{unsubscribe_link}}' },
];

export function SnippetsView() {
  const [snippets, setSnippets] = useState<SnippetItem[]>([]);
  const [folders, setFolders] = useState<SnippetFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [channelFilter, setChannelFilter] = useState<string>('ALL');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Modales
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingSnippet, setEditingSnippet] = useState<SnippetItem | null>(null);
  const [name, setName] = useState('');
  const [channel, setChannel] = useState<'EMAIL' | 'SMS' | 'WHATSAPP' | 'ALL'>('ALL');
  const [folderId, setFolderId] = useState<string>('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);

  // Folder modal
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);

  // Copied indicator
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [snipRes, foldRes] = await Promise.all([
        fetch('/api/syncrolum/marketing/snippets'),
        fetch('/api/syncrolum/marketing/snippets/folders'),
      ]);
      if (snipRes.ok) {
        const data = await snipRes.json();
        setSnippets(data.items || []);
      }
      if (foldRes.ok) {
        const foldData = await foldRes.json();
        setFolders(foldData.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCopyShortcode = async (slug: string, id: string) => {
    try {
      await navigator.clipboard.writeText(`{{snippet:${slug}}}`);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      /* ignore */
    }
  };

  const handleOpenEditor = (item?: SnippetItem) => {
    if (item) {
      setEditingSnippet(item);
      setName(item.name);
      setChannel(item.channel);
      setFolderId(item.folderId || '');
      setBody(item.body);
    } else {
      setEditingSnippet(null);
      setName('');
      setChannel('ALL');
      setFolderId(selectedFolderId || '');
      setBody('');
    }
    setIsEditorOpen(true);
  };

  const handleSaveSnippet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !body.trim()) return;
    setSaving(true);
    try {
      if (editingSnippet) {
        const res = await fetch(`/api/syncrolum/marketing/snippets/${editingSnippet.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            channel,
            folderId: folderId || null,
            body,
          }),
        });
        if (res.ok) {
          setIsEditorOpen(false);
          void loadData();
        }
      } else {
        const res = await fetch('/api/syncrolum/marketing/snippets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            channel,
            folderId: folderId || null,
            body,
          }),
        });
        if (res.ok) {
          setIsEditorOpen(false);
          void loadData();
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSnippet = async (id: string) => {
    if (!confirm('Supprimer cet extrait réutilisable ?')) return;
    try {
      const res = await fetch(`/api/syncrolum/marketing/snippets/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSnippets((prev) => prev.filter((s) => s.id !== id));
      }
    } catch {
      alert('Erreur lors de la suppression');
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setCreatingFolder(true);
    try {
      const res = await fetch('/api/syncrolum/marketing/snippets/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newFolderName }),
      });
      if (res.ok) {
        setNewFolderName('');
        setIsFolderModalOpen(false);
        void loadData();
      }
    } finally {
      setCreatingFolder(false);
    }
  };

  const insertVariable = (tag: string) => {
    setBody((prev) => prev + (prev ? ' ' : '') + tag);
  };

  const filteredSnippets = snippets.filter((s) => {
    const matchChannel =
      channelFilter === 'ALL' || s.channel === 'ALL' || s.channel === channelFilter;
    const matchFolder = !selectedFolderId || s.folderId === selectedFolderId;
    const matchSearch =
      !search.trim() ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.slug.toLowerCase().includes(search.toLowerCase()) ||
      s.body.toLowerCase().includes(search.toLowerCase());
    return matchChannel && matchFolder && matchSearch;
  });

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
              <Scissors className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Snippets & Extraits</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Blocs de texte et formules réutilisables (Email, SMS, WhatsApp). Injectables avec le
            shortcode{' '}
            <code className="bg-slate-100 text-teal-700 px-1 py-0.5 rounded font-mono font-bold">
              {'{{snippet:slug}}'}
            </code>
            .
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsFolderModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <FolderPlus className="w-4 h-4 text-slate-500" />
            <span>Nouveau dossier</span>
          </button>
          <button
            onClick={() => handleOpenEditor()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Créer un snippet</span>
          </button>
        </div>
      </div>

      {/* Barre d'outils / Filtres */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          {/* Canaux */}
          <button
            onClick={() => setChannelFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              channelFilter === 'ALL'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            Tous les canaux
          </button>
          <button
            onClick={() => setChannelFilter('EMAIL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              channelFilter === 'EMAIL'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Email</span>
          </button>
          <button
            onClick={() => setChannelFilter('SMS')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              channelFilter === 'SMS'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>SMS</span>
          </button>
          <button
            onClick={() => setChannelFilter('WHATSAPP')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              channelFilter === 'WHATSAPP'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Dossiers Dropdown */}
          <select
            value={selectedFolderId || ''}
            onChange={(e) => setSelectedFolderId(e.target.value || null)}
            className="px-3 py-1.5 rounded-xl text-xs border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">Tous les dossiers</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f._count?.snippets || 0})
              </option>
            ))}
          </select>

          {/* Recherche */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-xl text-xs border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 w-44 font-medium"
            />
          </div>
        </div>
      </div>

      {/* Grille des Snippets */}
      {loading ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin text-teal-600 mx-auto mb-2" />
          Chargement de vos snippets...
        </div>
      ) : filteredSnippets.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
          <Scissors className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-800">Aucun snippet trouvé</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Créez votre premier extrait de texte réutilisable pour accélérer vos réponses en inbox
            et vos emails.
          </p>
          <button
            onClick={() => handleOpenEditor()}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Créer un snippet</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSnippets.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-teal-300 hover:shadow-md transition flex flex-col justify-between group"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition">
                      {item.name}
                    </h3>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          item.channel === 'EMAIL'
                            ? 'bg-teal-50 text-teal-700 border border-teal-200'
                            : item.channel === 'SMS'
                              ? 'bg-sky-50 text-sky-700 border border-sky-200'
                              : item.channel === 'WHATSAPP'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item.channel}
                      </span>
                      {item.folder && (
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Folder className="w-3 h-3" />
                          {item.folder.name}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
                    <button
                      onClick={() => handleOpenEditor(item)}
                      className="p-1 text-slate-400 hover:text-teal-600 rounded-lg hover:bg-slate-50 transition"
                      title="Modifier"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteSnippet(item.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-50 transition"
                      title="Supprimer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 text-xs text-slate-600 font-mono whitespace-pre-wrap line-clamp-4 border border-slate-100">
                  {item.body}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => handleCopyShortcode(item.slug, item.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-slate-500 hover:text-teal-700 transition"
                >
                  {copiedId === item.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-teal-600" />
                      <span className="text-teal-600 font-bold">Copié !</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{`{{snippet:${item.slug}}}`}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modale Création / Édition Snippet */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {editingSnippet ? 'Modifier le snippet' : 'Créer un snippet réutilisable'}
              </h3>
              <button
                onClick={() => setIsEditorOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSnippet} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nom du snippet *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Signature commerciale avec lien de réservation"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Canal cible</label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                  >
                    <option value="ALL">Tous les canaux</option>
                    <option value="EMAIL">Email uniquement</option>
                    <option value="SMS">SMS uniquement</option>
                    <option value="WHATSAPP">WhatsApp uniquement</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Dossier (optionnel)</label>
                  <select
                    value={folderId}
                    onChange={(e) => setFolderId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                  >
                    <option value="">Aucun dossier</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-slate-700">Contenu du texte *</label>
                  <span className="text-[10px] text-teal-700 font-medium flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Variables dynamiques
                  </span>
                </div>

                {/* Variable chips */}
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {VARIABLES.map((v) => (
                    <button
                      key={v.tag}
                      type="button"
                      onClick={() => insertVariable(v.tag)}
                      className="px-2 py-0.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 text-[10px] font-mono font-medium transition cursor-pointer border border-teal-200"
                    >
                      +{v.label}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={6}
                  required
                  placeholder="Tapez le texte de l'extrait ici..."
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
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
                  <span>{editingSnippet ? 'Mettre à jour' : 'Enregistrer le snippet'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modale Nouveau Dossier */}
      {isFolderModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Nouveau dossier de snippets</h3>
              <button
                onClick={() => setIsFolderModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateFolder} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nom du dossier *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Ventes, Support, Onboarding"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFolderModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creatingFolder}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {creatingFolder && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Créer le dossier</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
