/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import { Tag, Plus, Search, Trash2, Edit2, Check, Filter } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';

interface TagItem {
  id: string;
  name: string;
  color: string;
  targetType: 'CONTACT' | 'OPPORTUNITY' | 'UNIVERSAL';
  usageCount: number;
  createdAt: string;
}

const INITIAL_TAGS: TagItem[] = [
  {
    id: 'tag-1',
    name: 'VIP Client',
    color: '#1FD67A',
    targetType: 'CONTACT',
    usageCount: 42,
    createdAt: '14 Nov 2026',
  },
  {
    id: 'tag-2',
    name: 'Prospect Chaud',
    color: '#0B5D35',
    targetType: 'OPPORTUNITY',
    usageCount: 28,
    createdAt: '18 Nov 2026',
  },
  {
    id: 'tag-3',
    name: 'Campagne BF 2026',
    color: '#0E1512',
    targetType: 'CONTACT',
    usageCount: 115,
    createdAt: '20 Nov 2026',
  },
  {
    id: 'tag-4',
    name: 'Relance Facture',
    color: '#f59e0b',
    targetType: 'UNIVERSAL',
    usageCount: 19,
    createdAt: '22 Nov 2026',
  },
  {
    id: 'tag-5',
    name: 'Partenaire Certifié',
    color: '#0284c7',
    targetType: 'CONTACT',
    usageCount: 7,
    createdAt: '25 Nov 2026',
  },
];

export function TagsSettingsClient() {
  const { toast } = useToast();
  const [tags, setTags] = useState<TagItem[]>(INITIAL_TAGS);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [showModal, setShowModal] = useState(false);
  const [tagName, setTagName] = useState('');
  const [tagColor, setTagColor] = useState('#1FD67A');
  const [tagTarget, setTagTarget] = useState<'CONTACT' | 'OPPORTUNITY' | 'UNIVERSAL'>('CONTACT');

  const filteredTags = tags.filter((t) => {
    const matchesSearch = t.name.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filterType === 'ALL' || t.targetType === filterType;
    return matchesSearch && matchesFilter;
  });

  const handleCreateTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagName.trim()) return;

    const newTag: TagItem = {
      id: `tag-${Date.now()}`,
      name: tagName.trim(),
      color: tagColor,
      targetType: tagTarget,
      usageCount: 0,
      createdAt: 'Aujourd’hui',
    };

    setTags([newTag, ...tags]);
    setTagName('');
    setShowModal(false);
    toast(`Tag « ${newTag.name} » créé avec succès !`, 'success');
  };

  const handleDeleteTag = (id: string, name: string) => {
    setTags(tags.filter((t) => t.id !== id));
    toast(`Tag « ${name} » supprimé.`, 'info');
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="pb-4 border-b border-[#E3DDD2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0E1512] flex items-center gap-2">
            <Tag className="w-5 h-5 text-[#0B5D35]" />
            <span>Tags & Labels</span>
          </h1>
          <p className="text-xs text-[#6E7A74] mt-0.5">
            Gestion centralisée des tags et labels pour segmenter vos contacts et opportunités
            commerciales.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className={`${BUTTON_CLASSES.primary} h-9 px-4 text-xs`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Créer un tag</span>
        </button>
      </div>

      {/* Cartes statistiques */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="p-4 bg-white border border-[#E3DDD2] rounded-[14px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-1">
          <span className="text-[11px] font-mono font-medium text-[#6E7A74]">TOTAL DES TAGS</span>
          <div className="text-xl font-bold text-[#0E1512]">{tags.length}</div>
        </div>
        <div className="p-4 bg-white border border-[#E3DDD2] rounded-[14px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-1">
          <span className="text-[11px] font-mono font-medium text-[#6E7A74]">TAGS CONTACTS</span>
          <div className="text-xl font-bold text-[#0B5D35]">
            {tags.filter((t) => t.targetType === 'CONTACT' || t.targetType === 'UNIVERSAL').length}
          </div>
        </div>
        <div className="p-4 bg-white border border-[#E3DDD2] rounded-[14px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-1">
          <span className="text-[11px] font-mono font-medium text-[#6E7A74]">
            TAGS OPPORTUNITÉS
          </span>
          <div className="text-xl font-bold text-[#0E1512]">
            {
              tags.filter((t) => t.targetType === 'OPPORTUNITY' || t.targetType === 'UNIVERSAL')
                .length
            }
          </div>
        </div>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="bg-white border border-[#E3DDD2] rounded-[14px] p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#6E7A74]" />
          <input
            type="text"
            placeholder="Rechercher un tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512] focus:outline-none focus:border-[#0E1512]"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-[#6E7A74]" />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-1.5 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512] text-xs"
          >
            <option value="ALL">Tous les types</option>
            <option value="CONTACT">Contacts uniquement</option>
            <option value="OPPORTUNITY">Opportunités uniquement</option>
            <option value="UNIVERSAL">Universels</option>
          </select>
        </div>
      </div>

      {/* Tableau des tags */}
      <div className="bg-white border border-[#E3DDD2] rounded-[16px] overflow-hidden shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] text-xs">
        <div className="divide-y divide-[#E3DDD2]/70">
          {filteredTags.length === 0 ? (
            <div className="p-8 text-center text-[#6E7A74]">
              Aucun tag ne correspond à votre recherche.
            </div>
          ) : (
            filteredTags.map((tag) => (
              <div
                key={tag.id}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAF8F4] transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: tag.color }}
                  />
                  <div>
                    <span className="font-semibold text-[#0E1512] block">{tag.name}</span>
                    <span className="text-[11px] text-[#6E7A74]">
                      Créé le {tag.createdAt} • Cible :{' '}
                      {tag.targetType === 'UNIVERSAL'
                        ? 'Universel'
                        : tag.targetType === 'CONTACT'
                          ? 'Contact'
                          : 'Opportunité'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-mono text-[11px] px-2.5 py-1 rounded-full bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512]">
                    {tag.usageCount} élément{tag.usageCount > 1 ? 's' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteTag(tag.id, tag.name)}
                    className="p-1.5 text-[#6E7A74] hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                    title="Supprimer le tag"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal Création de Tag */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#E3DDD2] rounded-[20px] max-w-md w-full p-6 space-y-4 shadow-2xl text-xs">
            <h2 className="text-base font-bold text-[#0E1512]">Nouveau Tag</h2>
            <form onSubmit={handleCreateTag} className="space-y-4">
              <div className="space-y-1">
                <label className="block font-semibold text-[#0E1512]">Nom du tag *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Client Premium, Prospect Froid..."
                  value={tagName}
                  onChange={(e) => setTagName(e.target.value)}
                  className="w-full px-3 py-2 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold text-[#0E1512]">Type d’objet</label>
                  <select
                    value={tagTarget}
                    onChange={(e) => setTagTarget(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-[#0E1512]"
                  >
                    <option value="CONTACT">Contacts</option>
                    <option value="OPPORTUNITY">Opportunités</option>
                    <option value="UNIVERSAL">Universel</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold text-[#0E1512]">Couleur d’accent</label>
                  <div className="flex items-center gap-2 pt-1">
                    {['#1FD67A', '#0B5D35', '#0E1512', '#0284c7', '#f59e0b', '#dc2626'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setTagColor(c)}
                        className={`w-6 h-6 rounded-full border-2 transition-transform ${
                          tagColor === c ? 'border-[#0E1512] scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E3DDD2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className={`${BUTTON_CLASSES.secondary} h-9 px-4 text-xs`}
                >
                  Annuler
                </button>
                <button type="submit" className={`${BUTTON_CLASSES.primary} h-9 px-4 text-xs`}>
                  Créer le tag
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
