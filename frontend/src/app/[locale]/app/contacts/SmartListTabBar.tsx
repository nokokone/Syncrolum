'use client';

import { useState } from 'react';
import { ListFilter, Plus, Trash2, X, SlidersHorizontal } from 'lucide-react';
import type { SmartListRules, FilterRule } from '@/lib/syncrolum/filters/query-builder';

export interface SmartListItem {
  id: string;
  name: string;
  rulesJson: SmartListRules;
}

interface SmartListTabBarProps {
  smartLists: SmartListItem[];
  activeListId: string | null;
  totalContactsCount: number;
  onSelectList: (id: string | null) => void;
  onCreateList: (name: string, rules: SmartListRules) => Promise<void>;
  onDeleteList: (id: string) => Promise<void>;
}

export function SmartListTabBar({
  smartLists,
  activeListId,
  totalContactsCount,
  onSelectList,
  onCreateList,
  onDeleteList,
}: SmartListTabBarProps) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [selectedStage, setSelectedStage] = useState('');
  const [selectedDateRange, setSelectedDateRange] = useState('');
  const [hasOrdersOnly, setHasOrdersOnly] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newListName.trim()) return;

    setSaving(true);
    try {
      const rules: FilterRule[] = [];

      if (selectedTag.trim()) {
        rules.push({
          field: 'contact.tags',
          operator: 'CONTAINS',
          value: selectedTag.trim(),
        });
      }

      if (selectedStage) {
        rules.push({
          field: 'contact.stage',
          operator: 'EQUALS',
          value: selectedStage,
        });
      }

      if (selectedDateRange === '7') {
        rules.push({
          field: 'contact.created_at',
          operator: 'LAST_X_DAYS',
          value: 7,
        });
      } else if (selectedDateRange === '30') {
        rules.push({
          field: 'contact.created_at',
          operator: 'LAST_X_DAYS',
          value: 30,
        });
      }

      if (hasOrdersOnly) {
        rules.push({
          field: 'has_orders',
          operator: 'EQUALS',
          value: true,
        });
      }

      const rulesPayload: SmartListRules = {
        baseGroup: {
          logicalOperator: 'AND',
          rules,
        },
      };

      await onCreateList(newListName.trim(), rulesPayload);
      setShowCreateModal(false);
      setNewListName('');
      setSelectedTag('');
      setSelectedStage('');
      setSelectedDateRange('');
      setHasOrdersOnly(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="border-b border-ink-200">
      {/* Tab Navigation */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto py-2">
        <div className="flex items-center gap-1.5">
          {/* Default Tab: Tous les contacts */}
          <button
            type="button"
            onClick={() => onSelectList(null)}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              activeListId === null
                ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-500/20'
                : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900'
            }`}
          >
            <span>Tous les contacts</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                activeListId === null ? 'bg-brand-100 text-brand-800' : 'bg-ink-100 text-ink-600'
              }`}
            >
              {totalContactsCount}
            </span>
          </button>

          {/* User-defined Smart Lists */}
          {smartLists.map((list) => {
            const isActive = activeListId === list.id;
            return (
              <div key={list.id} className="relative inline-flex items-center">
                <button
                  type="button"
                  onClick={() => onSelectList(list.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-500/20'
                      : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900'
                  }`}
                >
                  <ListFilter className="h-3.5 w-3.5" />
                  <span>{list.name}</span>
                </button>

                {isActive && (
                  <button
                    type="button"
                    onClick={() => onDeleteList(list.id)}
                    title="Supprimer cette vue"
                    className="ml-1 rounded p-1 text-ink-400 hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Action: Create new Smart List */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-ink-300 px-3 py-1.5 text-xs font-medium text-ink-700 hover:border-brand-500 hover:bg-brand-50/50 hover:text-brand-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nouvelle Smart List</span>
          </button>
        </div>
      </div>

      {/* Modal: Create Smart List */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-ink-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-ink-100 pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-5 w-5 text-brand-600" />
                <h3 className="text-lg font-bold text-ink-900">Créer une Smart List</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700">
                  Nom de la vue *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: VIP Sénégal (Derniers 30 jours)"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              {/* Conditional Filters Builder */}
              <div className="space-y-3 rounded-xl border border-ink-100 bg-ink-50/50 p-4">
                <span className="text-xs font-bold uppercase tracking-wide text-ink-500">
                  Critères de segmentation en temps réel
                </span>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-ink-700">
                      Contient le tag
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: VIP, Salarié, Relance"
                      value={selectedTag}
                      onChange={(e) => setSelectedTag(e.target.value)}
                      className="mt-1 block w-full rounded-lg border border-ink-200 px-3 py-2 text-xs text-ink-900 focus:border-brand-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-ink-700">Étape CRM</label>
                    <select
                      value={selectedStage}
                      onChange={(e) => setSelectedStage(e.target.value)}
                      className="mt-1 block w-full rounded-lg border border-ink-200 px-3 py-2 text-xs text-ink-900 focus:border-brand-500 focus:outline-none"
                    >
                      <option value="">Toutes les étapes</option>
                      <option value="LEAD">LEAD (Prospect froid)</option>
                      <option value="PROSPECT">PROSPECT (Intérêt qualifié)</option>
                      <option value="CUSTOMER">CUSTOMER (Client payant)</option>
                      <option value="CHURNED">CHURNED (Perdu / Désabonné)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-ink-700">
                      Date de création
                    </label>
                    <select
                      value={selectedDateRange}
                      onChange={(e) => setSelectedDateRange(e.target.value)}
                      className="mt-1 block w-full rounded-lg border border-ink-200 px-3 py-2 text-xs text-ink-900 focus:border-brand-500 focus:outline-none"
                    >
                      <option value="">Toutes les dates</option>
                      <option value="7">Créé ces 7 derniers jours</option>
                      <option value="30">Créé ces 30 derniers jours</option>
                    </select>
                  </div>

                  <div className="flex items-center pt-5">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-ink-800">
                      <input
                        type="checkbox"
                        checked={hasOrdersOnly}
                        onChange={(e) => setHasOrdersOnly(e.target.checked)}
                        className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
                      />
                      <span>Clients avec commandes payées</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg px-4 py-2 text-sm font-medium text-ink-600 hover:bg-ink-100"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving || !newListName.trim()}
                  className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-bold text-white shadow hover:bg-brand-700 disabled:opacity-50"
                >
                  {saving ? 'Enregistrement...' : 'Sauvegarder la Smart List'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
