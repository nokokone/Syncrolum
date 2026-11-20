'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import {
  Users,
  Plus,
  Search,
  Pencil,
  Trash2,
  Download,
  Upload as UploadIcon,
  Loader2,
  Tag,
  Filter,
  Settings,
  Star,
  GitBranch,
} from 'lucide-react';
import SmartListEditor from './SmartListEditor';
import ContactProfile360 from './ContactProfile360';
import { MlmNetworkView } from './MlmNetworkView';
import type { SmartListItem } from './SmartListTabBar';
import type { SmartListRules } from '@/lib/syncrolum/filters/query-builder';

type Contact = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  jobTitle: string | null;
  stage: string;
  mlmRole?: string | null;
  sponsorId?: string | null;
  tags?: string[] | null;
  notes: string | null;
  createdAt: string;
};

const STAGES = ['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED'] as const;

function formatAddedDate(isoString: string): string {
  try {
    const d = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return "Aujourd'hui";
    if (diffDays === 1) return 'Hier';
    if (diffDays < 7) return `Il y a ${diffDays} jours`;
    if (diffDays < 30) {
      const weeks = Math.floor(diffDays / 7);
      return `Il y a ${weeks} sem`;
    }
    return d.toISOString().slice(0, 10);
  } catch {
    return isoString.slice(0, 10);
  }
}

function getInitials(c: Contact): string {
  const f = c.firstName?.trim()?.[0] ?? '';
  const l = c.lastName?.trim()?.[0] ?? '';
  const initials = (f + l).toUpperCase();
  if (initials) return initials;
  if (c.email) return c.email.slice(0, 2).toUpperCase();
  return 'CO';
}

function getStageBadgeClass(stage: string): string {
  const s = stage.toUpperCase();
  if (s === 'LEAD_CHAUD' || s === 'LEAD') return 'bg-orange-50 text-orange-700 border-orange-200';
  if (s === 'CLIENT' || s === 'CUSTOMER')
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (s === 'PROSPECT') return 'bg-blue-50 text-blue-700 border-blue-200';
  if (s === 'CHURNED') return 'bg-red-50 text-red-700 border-red-200';
  return 'bg-gray-100 text-gray-700 border-gray-200';
}

export function ContactsClient() {
  const searchParams = useSearchParams();
  const initialListId = searchParams.get('listId') || searchParams.get('smartListId') || null;

  const [items, setItems] = useState<Contact[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [smartLists, setSmartLists] = useState<SmartListItem[]>([]);
  const [activeListId, setActiveListId] = useState<string | null>(initialListId);
  const [viewMode, setViewMode] = useState<'CONTACTS' | 'NETWORK'>('CONTACTS');
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);

  // Smart List Builder Modal state
  const [showBuilderModal, setShowBuilderModal] = useState(false);
  const [builderMode, setBuilderMode] = useState<'create' | 'edit'>('create');

  // Contact Profile 360 state
  const [profileContactId, setProfileContactId] = useState<string | null>(null);

  // Bulk actions state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showBulkTagModal, setShowBulkTagModal] = useState(false);
  const [showBulkStageModal, setShowBulkStageModal] = useState(false);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [bulkTagValue, setBulkTagValue] = useState('');
  const [bulkStageValue, setBulkStageValue] = useState<
    'LEAD' | 'PROSPECT' | 'CUSTOMER' | 'CHURNED'
  >('PROSPECT');
  const [bulkProcessing, setBulkProcessing] = useState(false);

  const activeSmartList = smartLists.find((l) => l.id === activeListId) || null;

  function toggleSelectAll() {
    if (items.length > 0 && selectedIds.length === items.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((c) => c.id));
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function handleBulkAddTag(e: React.FormEvent) {
    e.preventDefault();
    if (!bulkTagValue.trim() || selectedIds.length === 0) return;
    setBulkProcessing(true);
    try {
      await api('/api/syncrolum/contacts/bulk', {
        method: 'POST',
        body: {
          contactIds: selectedIds,
          action: 'ADD_TAG',
          payload: { tag: bulkTagValue.trim() },
        },
      });
      setShowBulkTagModal(false);
      setBulkTagValue('');
      setSelectedIds([]);
      void load(search, activeListId);
    } catch {
      /* silent */
    } finally {
      setBulkProcessing(false);
    }
  }

  async function handleBulkSetStage(e: React.FormEvent) {
    e.preventDefault();
    if (selectedIds.length === 0) return;
    setBulkProcessing(true);
    try {
      await api('/api/syncrolum/contacts/bulk', {
        method: 'POST',
        body: {
          contactIds: selectedIds,
          action: 'SET_STAGE',
          payload: { stage: bulkStageValue },
        },
      });
      setShowBulkStageModal(false);
      setSelectedIds([]);
      void load(search, activeListId);
    } catch {
      /* silent */
    } finally {
      setBulkProcessing(false);
    }
  }

  async function handleBulkDelete() {
    if (selectedIds.length === 0) return;
    setBulkProcessing(true);
    try {
      await api('/api/syncrolum/contacts/bulk', {
        method: 'POST',
        body: {
          contactIds: selectedIds,
          action: 'DELETE',
        },
      });
      setShowBulkDeleteModal(false);
      setSelectedIds([]);
      void load(search, activeListId);
    } catch {
      /* silent */
    } finally {
      setBulkProcessing(false);
    }
  }

  const loadSmartLists = useCallback(async () => {
    try {
      const res = await api<{ items: SmartListItem[] }>('/api/syncrolum/smart-lists');
      setSmartLists(res.items);
    } catch {
      /* silent */
    }
  }, []);

  const load = useCallback(
    async (q = '', listId: string | null = activeListId) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (q) params.set('search', q);
        if (listId) params.set('smartListId', listId);

        const qs = params.toString();
        const data = await api<{ items: Contact[]; count: number }>(
          '/api/syncrolum/contacts' + (qs ? `?${qs}` : ''),
        );
        setItems(data.items);
        if (!listId && !q) {
          setTotalCount(data.count);
        }
      } catch {
        /* silent — empty state will show */
      } finally {
        setLoading(false);
      }
    },
    [activeListId],
  );

  useEffect(() => {
    void loadSmartLists();
    void load(search, activeListId);
  }, [loadSmartLists, load, search, activeListId]);

  useEffect(() => {
    const t = setTimeout(() => void load(search, activeListId), 300);
    return () => clearTimeout(t);
  }, [search, activeListId, load]);

  function handleSelectList(id: string | null) {
    setViewMode('CONTACTS');
    setActiveListId(id);
    const url = new URL(window.location.href);
    if (id) {
      url.searchParams.set('listId', id);
    } else {
      url.searchParams.delete('listId');
      url.searchParams.delete('smartListId');
    }
    window.history.pushState({}, '', url.toString());
  }

  async function handleSaveSmartList(name: string, rules: SmartListRules) {
    try {
      if (builderMode === 'edit' && activeListId) {
        await api(`/api/syncrolum/smart-lists/${activeListId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, rulesJson: rules }),
        });
        await loadSmartLists();
        setShowBuilderModal(false);
        void load(search, activeListId);
      } else {
        const res = await api<{ smartList: SmartListItem }>('/api/syncrolum/smart-lists', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, rulesJson: rules }),
        });
        await loadSmartLists();
        setShowBuilderModal(false);
        handleSelectList(res.smartList.id);
      }
    } catch {
      /* silent */
    }
  }

  async function handleDeleteList(id: string) {
    try {
      await api(`/api/syncrolum/smart-lists/${id}`, { method: 'DELETE' });
      await loadSmartLists();
      if (activeListId === id) {
        handleSelectList(null);
      }
    } catch {
      /* silent */
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/contacts/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      void load(search, activeListId);
    } catch {
      /* silent */
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      {/* Header du CRM — Calibre GoHighLevel */}
      <div className="px-8 py-6 bg-white border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Smart Contacts</h1>
          <p className="text-sm text-gray-500 mt-1">Gérez et segmentez votre base de prospects.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href="/api/syncrolum/contacts/export"
            className="flex items-center gap-2 px-3.5 py-2.5 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl shadow-xs hover:bg-gray-50 transition-all text-xs"
            title="Télécharger un CSV"
          >
            <Download size={15} /> Export
          </a>
          <button
            type="button"
            onClick={() => setShowImport(true)}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl shadow-xs hover:bg-gray-50 transition-all text-xs"
          >
            <UploadIcon size={15} /> Importer
          </button>
          <button
            type="button"
            onClick={() => {
              setBuilderMode('create');
              setShowBuilderModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl shadow-xs hover:bg-gray-50 transition-all text-sm"
          >
            <Filter size={16} /> Créer une Smart List
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white font-bold rounded-xl shadow-md hover:bg-blue-700 transition-all text-sm"
          >
            <Plus size={16} /> Nouveau Contact
          </button>
        </div>
      </div>

      {/* Barre des Smart Lists (Onglets Horizontaux) */}
      <div className="px-8 bg-white border-b border-gray-200 flex items-center gap-1 overflow-x-auto">
        {/* Onglet "Tous les contacts" natif et immuable */}
        <button
          type="button"
          onClick={() => {
            setViewMode('CONTACTS');
            handleSelectList(null);
          }}
          className={`flex items-center gap-2 px-5 py-4 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
            viewMode === 'CONTACTS' && activeListId === null
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50/50'
          }`}
        >
          <Users size={16} />
          <span>Tous les contacts</span>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 ml-1">
            {totalCount || items.length}
          </span>
        </button>

        {/* Onglet "Mon Réseau MLM (Parrainage)" */}
        <button
          type="button"
          onClick={() => {
            setViewMode('NETWORK');
          }}
          className={`flex items-center gap-2 px-5 py-4 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
            viewMode === 'NETWORK'
              ? 'border-indigo-600 text-indigo-700'
              : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50/50'
          }`}
        >
          <GitBranch size={16} />
          <span>Mon Réseau MLM (Parrainage)</span>
        </button>

        {/* Smart Lists personnalisées de l'utilisateur */}
        {smartLists.map((list) => {
          const isActive = activeListId === list.id;
          return (
            <div key={list.id} className="relative flex items-center group">
              <button
                type="button"
                onClick={() => handleSelectList(list.id)}
                className={`flex items-center gap-2 px-5 py-4 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-blue-600 text-blue-700'
                    : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50/50'
                }`}
              >
                <Star
                  size={16}
                  className={
                    isActive
                      ? 'text-orange-500 fill-orange-500'
                      : 'text-gray-400 group-hover:text-orange-400'
                  }
                />
                <span>{list.name}</span>
              </button>
              {isActive && (
                <button
                  type="button"
                  onClick={() => handleDeleteList(list.id)}
                  title="Supprimer cette vue"
                  className="mr-2 rounded p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 transition"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {viewMode === 'NETWORK' ? (
        <div className="flex-1 p-8">
          <MlmNetworkView />
        </div>
      ) : (
        /* Contenu principal : Toolbar, Bulk Actions & Table */
        <div className="flex-1 p-8 flex flex-col gap-6">
          {/* Toolbar de recherche contextuelle & Édition des filtres */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="relative w-full max-w-md">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />
              <input
                type="text"
                placeholder={`Rechercher dans "${activeSmartList ? activeSmartList.name : 'Tous les contacts'}"...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50 transition-all shadow-xs"
              />
            </div>

            {/* Outil conditionnel : "Éditer les filtres" (actif uniquement si une Smart List est sélectionnée) */}
            {activeListId !== null && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBuilderMode('edit');
                    setShowBuilderModal(true);
                  }}
                  className="flex items-center gap-2 px-3.5 py-2 bg-white border border-gray-200 text-gray-700 font-bold rounded-lg hover:bg-gray-50 text-xs shadow-xs transition"
                >
                  <Settings size={14} /> Éditer les filtres
                </button>
              </div>
            )}
          </div>

          {/* Barre flottante d'actions de masse (Bulk Actions Toolbar) */}
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-sm shadow-xs animate-in fade-in">
              <div className="flex items-center gap-2 font-medium text-blue-900">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                  {selectedIds.length}
                </span>
                <span>
                  {selectedIds.length} contact{selectedIds.length > 1 ? 's' : ''} sélectionné
                  {selectedIds.length > 1 ? 's' : ''}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulkTagModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-800 shadow-xs hover:bg-gray-50 transition"
                >
                  <Tag size={14} className="text-gray-500" />
                  Ajouter un tag
                </button>
                <button
                  type="button"
                  onClick={() => setShowBulkStageModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-800 shadow-xs hover:bg-gray-50 transition"
                >
                  Changer d'étape
                </button>
                <button
                  type="button"
                  onClick={() => setShowBulkDeleteModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 px-3 py-1.5 text-xs font-bold hover:bg-red-100 transition"
                >
                  <Trash2 size={14} />
                  Supprimer ({selectedIds.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="ml-2 text-xs text-gray-500 underline hover:text-gray-800"
                >
                  Désélectionner
                </button>
              </div>
            </div>
          )}

          {/* Tableau des contacts GoHighLevel-grade */}
          {loading ? (
            <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center text-gray-500 shadow-xs">
              Chargement des contacts en cours…
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-2xl flex flex-col items-center justify-center p-12 text-center shadow-xs">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100">
                <Users size={24} />
              </div>
              <h2 className="mt-5 text-lg font-black text-gray-900 tracking-tight">
                {search ? 'Aucun résultat' : 'Aucun contact dans cette vue'}
              </h2>
              <p className="mt-2 max-w-sm text-sm text-gray-500">
                {search
                  ? 'Essayez une autre recherche ou réinitialisez les filtres.'
                  : 'Ajoutez votre premier prospect ou importez une liste CSV.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setShowForm(true);
                }}
                className="mt-6 flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white font-bold rounded-xl shadow-md hover:bg-blue-700 text-sm transition"
              >
                <Plus size={16} />
                Nouveau Contact
              </button>
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-2xl shadow-xs overflow-hidden flex-1">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/80 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-200">
                      <th className="w-10 px-6 py-4 text-center">
                        <input
                          type="checkbox"
                          checked={items.length > 0 && selectedIds.length === items.length}
                          onChange={toggleSelectAll}
                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          aria-label="Tout sélectionner"
                        />
                      </th>
                      <th className="px-6 py-4 font-bold">Contact</th>
                      <th className="px-6 py-4 font-bold">Statut</th>
                      <th className="px-6 py-4 font-bold">Tags</th>
                      <th className="px-6 py-4 font-bold">Ajouté le</th>
                      <th className="px-6 py-4 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {items.map((contact) => (
                      <tr
                        key={contact.id}
                        className={`hover:bg-blue-50/30 transition-colors group ${
                          selectedIds.includes(contact.id) ? 'bg-blue-50/40' : ''
                        }`}
                      >
                        <td className="w-10 px-6 py-4 text-center">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(contact.id)}
                            onChange={() => toggleSelect(contact.id)}
                            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            aria-label={`Sélectionner ${contact.firstName || 'contact'}`}
                          />
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setProfileContactId(contact.id)}
                              className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-black flex items-center justify-center text-sm border border-blue-200 shrink-0 cursor-pointer hover:ring-2 hover:ring-blue-400 transition-all text-left"
                              title="Ouvrir la Fiche Contact 360°"
                            >
                              {getInitials(contact)}
                            </button>
                            <div>
                              <button
                                type="button"
                                onClick={() => setProfileContactId(contact.id)}
                                className="font-bold text-gray-900 hover:text-blue-600 hover:underline block text-left"
                                title="Ouvrir la Fiche Contact 360°"
                              >
                                {[contact.firstName, contact.lastName].filter(Boolean).join(' ') ||
                                  contact.email ||
                                  'Sans nom'}
                              </button>
                              <p className="text-xs font-medium text-gray-500 mt-0.5">
                                {contact.phone || 'Pas de numéro'} •{' '}
                                {contact.email || "Pas d'email"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-2.5 py-1 text-xs font-bold rounded-md border ${getStageBadgeClass(
                              contact.stage,
                            )}`}
                          >
                            {contact.stage}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1.5">
                            {contact.tags && contact.tags.length > 0 ? (
                              contact.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="px-2 py-0.5 bg-gray-100 text-gray-600 text-[10px] font-bold uppercase rounded border border-gray-200"
                                >
                                  {tag}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-gray-400">—</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-gray-500">
                          {formatAddedDate(contact.createdAt)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(contact);
                                setShowForm(true);
                              }}
                              className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition"
                              aria-label="Éditer"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleting(contact)}
                              className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 transition"
                              aria-label="Supprimer"
                            >
                              <Trash2 size={16} />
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
        </div>
      )}

      {/* Tiroir Latéral (Slide-over / Drawer) Récursif */}
      <SmartListEditor
        isOpen={showBuilderModal}
        onClose={() => setShowBuilderModal(false)}
        onSave={handleSaveSmartList}
        initialData={
          builderMode === 'edit' && activeSmartList
            ? { name: activeSmartList.name, rules: activeSmartList.rulesJson }
            : null
        }
      />

      {/* Fiche Contact 360° (Triple Panneau GoHighLevel-Grade) */}
      <ContactProfile360
        isOpen={Boolean(profileContactId)}
        onClose={() => setProfileContactId(null)}
        contactId={profileContactId || ''}
      />

      <ContactForm
        open={showForm}
        onClose={() => setShowForm(false)}
        contact={editing}
        onSaved={() => {
          setShowForm(false);
          void load(search);
        }}
      />

      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={
          deleting
            ? [deleting.firstName, deleting.lastName].filter(Boolean).join(' ') ||
              deleting.email ||
              'ce contact'
            : ''
        }
      />

      <ImportModal
        open={showImport}
        onClose={() => setShowImport(false)}
        onDone={() => void load()}
      />

      {/* Modal: Ajouter un tag en masse */}
      <Modal
        open={showBulkTagModal}
        onClose={() => setShowBulkTagModal(false)}
        title={`Ajouter un tag (${selectedIds.length} contact${selectedIds.length > 1 ? 's' : ''})`}
        maxWidth="md"
      >
        <form onSubmit={handleBulkAddTag} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Nom de l'étiquette / Tag
            </label>
            <input
              type="text"
              value={bulkTagValue}
              onChange={(e) => setBulkTagValue(e.target.value)}
              placeholder="Ex: VIP, PROSPECT_CHAUD, CAMPAGNE_NOV"
              className="input"
              autoFocus
              required
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowBulkTagModal(false)}
              className="btn btn-secondary flex-1"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={bulkProcessing || !bulkTagValue.trim()}
              className="btn btn-primary flex-1"
            >
              {bulkProcessing ? 'Application…' : 'Appliquer aux contacts'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Changer d'étape en masse */}
      <Modal
        open={showBulkStageModal}
        onClose={() => setShowBulkStageModal(false)}
        title={`Changer d'étape (${selectedIds.length} contact${selectedIds.length > 1 ? 's' : ''})`}
        maxWidth="md"
      >
        <form onSubmit={handleBulkSetStage} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Nouvelle étape</label>
            <select
              value={bulkStageValue}
              onChange={(e) => setBulkStageValue(e.target.value as typeof bulkStageValue)}
              className="input"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowBulkStageModal(false)}
              className="btn btn-secondary flex-1"
            >
              Annuler
            </button>
            <button type="submit" disabled={bulkProcessing} className="btn btn-primary flex-1">
              {bulkProcessing ? 'Mise à jour…' : "Mettre à jour l'étape"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Confirmation suppression en masse */}
      <ConfirmDelete
        open={showBulkDeleteModal}
        onClose={() => setShowBulkDeleteModal(false)}
        onConfirm={handleBulkDelete}
        itemLabel={`${selectedIds.length} contact${selectedIds.length > 1 ? 's' : ''}`}
      />
    </div>
  );
}

// Minimal CSV import dialog. Supports both the Syncrolum export format and
// a wide variety of column names (Email, email_address, E-mail, …) so a
// user can paste a Google Contacts / HubSpot export straight in without
// re-mapping.
function ImportModal({
  open,
  onClose,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{
    total: number;
    created: number;
    updated: number;
    skipped: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setResult(null);
    setError(null);
    onClose();
  };

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setError(null);
    setResult(null);
    try {
      const text = await file.text();
      const rows = parseCsv(text);
      if (rows.length === 0) {
        setError('Fichier vide ou invalide.');
        setUploading(false);
        return;
      }
      const data = await api<{
        summary: { total: number; created: number; updated: number; skipped: number };
      }>(`/api/syncrolum/contacts/import`, {
        method: 'POST',
        body: { rows },
      });
      setResult(data.summary);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import impossible.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <Modal open={open} onClose={close} title="Importer des contacts (CSV)" maxWidth="lg">
      {result ? (
        <div className="space-y-4">
          <div className="rounded-lg bg-success/10 p-4 text-sm text-success">
            Import terminé. <strong>{result.created}</strong> créés,{' '}
            <strong>{result.updated}</strong> mis à jour, <strong>{result.skipped}</strong> ignorés
            sur <strong>{result.total}</strong> lignes.
          </div>
          <button type="button" onClick={close} className="btn btn-primary w-full">
            Fermer
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-ink-700">
            Chargez un fichier <code>.csv</code>. La première ligne doit contenir les en-têtes de
            colonnes. Colonnes reconnues :
          </p>
          <ul className="list-disc space-y-0.5 pl-5 text-xs text-ink-600">
            <li>
              <code>firstName</code>, <code>lastName</code> (ou <code>name</code>,{' '}
              <code>fullName</code>)
            </li>
            <li>
              <code>email</code> (ou <code>email_address</code>, <code>e-mail</code>)
            </li>
            <li>
              <code>phone</code>, <code>company</code>, <code>jobTitle</code>, <code>notes</code>
            </li>
            <li>
              <code>stage</code> (LEAD, PROSPECT, CUSTOMER, CHURNED)
            </li>
            <li>
              <code>tags</code> (séparés par <code>;</code>)
            </li>
          </ul>

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-ink-300 bg-ink-50 p-6 text-sm text-ink-700 hover:border-brand-500 hover:text-brand-700">
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Import en cours…
              </>
            ) : (
              <>
                <UploadIcon className="h-5 w-5" />
                Choisir un fichier CSV
              </>
            )}
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleFile}
              disabled={uploading}
            />
          </label>

          {error && (
            <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
          )}
        </div>
      )}
    </Modal>
  );
}

// Minimal RFC-4180-ish CSV parser. Supports quoted fields with escaped
// double-quotes and multiline cells. Does NOT support alternate delimiters
// (comma only). Maps a wide set of column aliases to our schema.
function parseCsv(input: string): Array<Record<string, unknown>> {
  // Strip BOM (U+FEFF) if the file was saved with one.
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  // Split into rows while respecting quoted newlines.
  const rows: string[][] = [];
  let field = '';
  let row: string[] = [];
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else {
      if (c === '"') inQuotes = true;
      else if (c === ',') {
        row.push(field);
        field = '';
      } else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += c;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  if (rows.length < 2) return [];
  const header = rows[0]!.map((h) => h.trim().toLowerCase());

  const findIdx = (names: string[]) => {
    for (const n of names) {
      const i = header.indexOf(n.toLowerCase());
      if (i !== -1) return i;
    }
    return -1;
  };
  const colFirstName = findIdx(['firstname', 'first_name', 'prénom', 'prenom']);
  const colLastName = findIdx(['lastname', 'last_name', 'nom']);
  const colFullName = findIdx(['name', 'fullname', 'full_name', 'nom complet']);
  const colEmail = findIdx(['email', 'email_address', 'e-mail', 'courriel']);
  const colPhone = findIdx(['phone', 'telephone', 'téléphone', 'mobile']);
  const colCompany = findIdx(['company', 'entreprise', 'societe', 'société']);
  const colJob = findIdx(['jobtitle', 'job_title', 'title', 'fonction', 'poste']);
  const colStage = findIdx(['stage', 'etape', 'étape']);
  const colTags = findIdx(['tags', 'étiquettes']);
  const colSource = findIdx(['source']);
  const colNotes = findIdx(['notes', 'commentaire', 'remarques']);

  const out: Array<Record<string, unknown>> = [];
  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r]!;
    if (cells.every((c) => c.trim() === '')) continue;
    const get = (idx: number) => (idx === -1 ? '' : (cells[idx] ?? '').trim());

    let firstName = get(colFirstName);
    let lastName = get(colLastName);
    if (!firstName && !lastName && colFullName !== -1) {
      const parts = get(colFullName).split(/\s+/);
      firstName = parts[0] ?? '';
      lastName = parts.slice(1).join(' ');
    }
    const stage = get(colStage).toUpperCase();
    const validStage = ['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED'].includes(stage)
      ? (stage as 'LEAD' | 'PROSPECT' | 'CUSTOMER' | 'CHURNED')
      : undefined;
    const tagsStr = get(colTags);
    const tags = tagsStr
      ? tagsStr
          .split(';')
          .map((t) => t.trim())
          .filter(Boolean)
      : undefined;

    const row: Record<string, unknown> = {};
    if (firstName) row.firstName = firstName;
    if (lastName) row.lastName = lastName;
    const email = get(colEmail);
    if (email) row.email = email;
    const phone = get(colPhone);
    if (phone) row.phone = phone;
    const company = get(colCompany);
    if (company) row.company = company;
    const job = get(colJob);
    if (job) row.jobTitle = job;
    if (validStage) row.stage = validStage;
    if (tags && tags.length > 0) row.tags = tags;
    const source = get(colSource);
    if (source) row.source = source;
    const notes = get(colNotes);
    if (notes) row.notes = notes;

    out.push(row);
  }
  return out;
}

function ContactForm({
  open,
  onClose,
  contact,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  contact: Contact | null;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const payload = {
      firstName: String(f.get('firstName') || '').trim() || null,
      lastName: String(f.get('lastName') || '').trim() || null,
      email: String(f.get('email') || '').trim() || null,
      phone: String(f.get('phone') || '').trim() || null,
      company: String(f.get('company') || '').trim() || null,
      jobTitle: String(f.get('jobTitle') || '').trim() || null,
      stage: String(f.get('stage') || 'LEAD') as Contact['stage'],
      mlmRole: String(f.get('mlmRole') || 'PROSPECT'),
      notes: String(f.get('notes') || '').trim() || null,
    };
    try {
      if (contact) {
        await api(`/api/syncrolum/contacts/${contact.id}`, { method: 'PATCH', body: payload });
      } else {
        await api('/api/syncrolum/contacts', { method: 'POST', body: payload });
      }
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CONTACT_EMAIL_EXISTS') {
        setError('Un contact avec cet email existe déjà.');
      } else if (err instanceof ApiError && err.code === 'EMPTY_CONTACT') {
        setError('Au moins un champ doit être renseigné.');
      } else {
        setError('Une erreur est survenue. Réessayez.');
      }
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={contact ? 'Modifier le contact' : 'Nouveau contact'}
      maxWidth="lg"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Prénom</label>
            <input name="firstName" defaultValue={contact?.firstName ?? ''} className="input" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Nom</label>
            <input name="lastName" defaultValue={contact?.lastName ?? ''} className="input" />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Email</label>
            <input
              type="email"
              name="email"
              defaultValue={contact?.email ?? ''}
              className="input"
              autoComplete="off"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Téléphone</label>
            <input
              name="phone"
              defaultValue={contact?.phone ?? ''}
              className="input"
              autoComplete="off"
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Entreprise</label>
            <input name="company" defaultValue={contact?.company ?? ''} className="input" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Poste</label>
            <input name="jobTitle" defaultValue={contact?.jobTitle ?? ''} className="input" />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Étape</label>
          <select name="stage" defaultValue={contact?.stage ?? 'LEAD'} className="input">
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Statut Réseau MLM</label>
          <select name="mlmRole" defaultValue={contact?.mlmRole ?? 'PROSPECT'} className="input">
            <option value="PROSPECT">Prospect (Non inscrit dans le réseau)</option>
            <option value="FILLEUL">Filleul (Nouveau distributeur)</option>
            <option value="ACTIF">Actif (A activé son pack ou validé son Plan 48h)</option>
            <option value="LEADER">Leader (Gère une équipe et duplique)</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Notes</label>
          <textarea
            name="notes"
            rows={3}
            defaultValue={contact?.notes ?? ''}
            className="input resize-y"
          />
        </div>

        {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? 'Enregistrement…' : contact ? 'Mettre à jour' : 'Créer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
