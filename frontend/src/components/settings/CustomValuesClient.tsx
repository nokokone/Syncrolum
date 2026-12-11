'use client';

import React, { useState, useEffect } from 'react';
import {
  Variable,
  Plus,
  Search,
  FolderPlus,
  Trash2,
  Edit2,
  Copy,
  Check,
  Folder,
  Save,
  Loader2,
  MoreVertical,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

interface CustomValue {
  id: string;
  name: string;
  key: string;
  value: string;
  folderId?: string | null;
  folder?: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

interface CustomValueFolder {
  id: string;
  name: string;
  _count?: { values: number };
}

export function CustomValuesClient() {
  const { toast } = useToast();
  const [tab, setTab] = useState<'values' | 'folders'>('values');
  const [search, setSearch] = useState('');
  const [values, setValues] = useState<CustomValue[]>([]);
  const [folders, setFolders] = useState<CustomValueFolder[]>([]);
  const [loading, setLoading] = useState(true);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Add / Edit Modal
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', value: '', folderId: '' });
  const [saving, setSaving] = useState(false);

  // Add Folder Modal
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [savingFolder, setSavingFolder] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [vRes, fRes] = await Promise.all([
        api<{ values: CustomValue[] }>(
          `/api/syncrolum/settings/custom-values?search=${encodeURIComponent(search)}`,
        ),
        api<{ folders: CustomValueFolder[] }>('/api/syncrolum/settings/custom-values/folders'),
      ]);
      setValues(vRes?.values || []);
      setFolders(fRes?.folders || []);
    } catch {
      toast('Impossible de charger les valeurs personnalisées', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    setCurrentPage(1);
  }, [tab]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadData();
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ name: '', value: '', folderId: '' });
    setShowModal(true);
  };

  const openEditModal = (v: CustomValue) => {
    setEditingId(v.id);
    setForm({ name: v.name, value: v.value, folderId: v.folderId || '' });
    setShowModal(true);
  };

  const handleSaveValue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.value.trim()) return;
    setSaving(true);
    try {
      if (editingId) {
        await api('/api/syncrolum/settings/custom-values', {
          method: 'PATCH',
          body: { id: editingId, ...form, folderId: form.folderId || null },
        });
        toast('Valeur mise à jour !', 'success');
      } else {
        await api('/api/syncrolum/settings/custom-values', {
          method: 'POST',
          body: { ...form, folderId: form.folderId || null },
        });
        toast('Valeur créée avec succès !', 'success');
      }
      setShowModal(false);
      void loadData();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la sauvegarde', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteValue = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette valeur personnalisée ?')) return;
    try {
      await api(`/api/syncrolum/settings/custom-values?id=${id}`, { method: 'DELETE' });
      toast('Valeur supprimée', 'success');
      void loadData();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la suppression', 'error');
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderName.trim()) return;
    setSavingFolder(true);
    try {
      await api('/api/syncrolum/settings/custom-values/folders', {
        method: 'POST',
        body: { name: folderName },
      });
      toast('Dossier créé avec succès !', 'success');
      setShowFolderModal(false);
      setFolderName('');
      void loadData();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la création du dossier', 'error');
    } finally {
      setSavingFolder(false);
    }
  };

  const handleDeleteFolder = async (id: string) => {
    if (!confirm('Supprimer ce dossier ? Les valeurs associées seront conservées.')) return;
    try {
      await api(`/api/syncrolum/settings/custom-values/folders?id=${id}`, {
        method: 'DELETE',
      });
      toast('Dossier supprimé', 'success');
      void loadData();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la suppression', 'error');
    }
  };

  // Pagination slice
  const totalPages = Math.ceil(values.length / pageSize) || 1;
  const pagedValues = values.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Variable className="w-5 h-5 text-teal-700" />
            <span>Valeurs Personnalisées</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Centralisez vos variables globales (liens, coordonnées, tarifs, mentions légales)
            réutilisables dans tous vos tunnels, emails et SMS.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFolderModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-sm transition"
          >
            <FolderPlus className="w-4 h-4 text-slate-500" />
            <span>Ajouter un dossier</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle valeur personnalisée</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab('values')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition ${
            tab === 'values'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Toutes les valeurs ({values.length})
        </button>
        <button
          onClick={() => setTab('folders')}
          className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition ${
            tab === 'folders'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Dossiers ({folders.length})
        </button>
      </div>

      {/* Toolbar Search */}
      <div className="p-3 bg-white border border-slate-200 rounded-xl">
        <form onSubmit={handleSearchSubmit} className="relative w-full">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher par nom, clé ou contenu..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
          />
        </form>
      </div>

      {/* Content View */}
      {tab === 'folders' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {folders.length === 0 ? (
            <div className="col-span-full py-16 text-center text-xs text-slate-500 bg-white border border-slate-200 rounded-xl">
              Aucun dossier. Cliquez sur « Ajouter un dossier » pour structurer vos valeurs
              globales.
            </div>
          ) : (
            folders.map((f) => (
              <div
                key={f.id}
                className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm flex items-center justify-between hover:border-teal-200 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                    <Folder className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">{f.name}</h3>
                    <p className="text-[10px] text-slate-400">{f._count?.values ?? 0} valeurs</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteFolder(f.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          {loading ? (
            <div className="py-20 flex items-center justify-center text-teal-700">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : values.length === 0 ? (
            <div className="py-16 text-center text-slate-500 text-xs">
              Aucune valeur personnalisée trouvée.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-medium">
                    <th className="py-3 px-4">Nom de la variable</th>
                    <th className="py-3 px-4">Dossier</th>
                    <th className="py-3 px-4">Clé unique (Merge Tag)</th>
                    <th className="py-3 px-4">Valeur actuelle</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pagedValues.map((v) => {
                    const tagKey = `{{ ${v.key} }}`;
                    return (
                      <tr key={v.id} className="hover:bg-slate-50/60 transition">
                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-900 block">{v.name}</span>
                        </td>

                        <td className="py-3 px-4 text-slate-600">
                          {v.folder?.name ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-teal-800 bg-teal-50 px-2 py-0.5 rounded">
                              <Folder className="w-3 h-3" />
                              <span>{v.folder.name}</span>
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Aucun</span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-slate-100 rounded text-[11px] font-mono text-slate-700">
                            <span>{tagKey}</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(tagKey);
                                toast('Clé copiée !', 'success');
                              }}
                              className="hover:text-teal-700"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>
                        </td>

                        <td className="py-3 px-4 max-w-xs truncate text-slate-800 font-mono text-[11px]">
                          {v.value}
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(v)}
                              className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-slate-100 rounded-lg transition"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteValue(v.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          {values.length > pageSize && (
            <div className="p-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span>
                Page {currentPage} sur {totalPages} ({values.length} valeurs au total)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => p - 1)}
                  className="px-2.5 py-1 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
                >
                  Précédent
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => p + 1)}
                  className="px-2.5 py-1 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
                >
                  Suivant
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Value Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveValue}
            className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Variable className="w-4 h-4 text-teal-700" />
              <span>
                {editingId ? 'Modifier la valeur personnalisée' : 'Nouvelle valeur personnalisée'}
              </span>
            </h3>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nom de la variable *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Lien Calendly Directeur, Tarification Standard..."
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Valeur / Contenu *
              </label>
              <textarea
                rows={4}
                required
                placeholder="Saisissez le texte, lien ou chiffre..."
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                className="w-full text-xs p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 font-mono text-[11px]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Dossier (Optionnel)
              </label>
              <select
                value={form.folderId}
                onChange={(e) => setForm({ ...form, folderId: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="">Aucun dossier</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-3 py-1.5 border border-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-100"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{editingId ? 'Mettre à jour' : 'Enregistrer'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Folder Modal */}
      {showFolderModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateFolder}
            className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FolderPlus className="w-4 h-4 text-teal-700" />
              <span>Nouveau dossier de valeurs</span>
            </h3>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nom du dossier *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Coordonnées Entreprise, Liens Réseaux..."
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowFolderModal(false)}
                className="px-3 py-1.5 border border-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-100"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={savingFolder}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                {savingFolder ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Créer le dossier</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
