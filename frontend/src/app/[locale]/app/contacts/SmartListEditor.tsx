'use client';

import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, GitMerge, Save, SlidersHorizontal } from 'lucide-react';
import type {
  FilterGroup,
  FilterRule,
  SmartListRules,
  LogicalOperator,
  FilterField,
  FilterOperator,
} from '@/lib/syncrolum/filters/types';

interface SmartListEditorProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (name: string, rules: SmartListRules) => void | Promise<void>;
  initialData?: { name: string; rules: SmartListRules } | null;
}

export default function SmartListEditor({
  isOpen,
  onClose,
  onSave,
  initialData,
}: SmartListEditorProps) {
  const [listName, setListName] = useState(initialData?.name || '');

  // État local de l'arbre conditionnel (initialisé avec un groupe AND vide)
  const [rulesTree, setRulesTree] = useState<FilterGroup>(() => {
    if (initialData?.rules?.baseGroup) return initialData.rules.baseGroup;
    return { logicalOperator: 'AND', rules: [] };
  });

  useEffect(() => {
    if (isOpen) {
      setListName(initialData?.name || '');
      if (initialData?.rules?.baseGroup) {
        setRulesTree(initialData.rules.baseGroup);
      } else if (
        initialData?.rules &&
        Array.isArray((initialData.rules as unknown as { rules?: unknown[] }).rules)
      ) {
        const raw = initialData.rules as unknown as {
          logicalOperator?: LogicalOperator;
          combinator?: LogicalOperator;
          rules: (FilterRule | FilterGroup)[];
        };
        setRulesTree({
          logicalOperator: raw.logicalOperator || raw.combinator || 'AND',
          rules: raw.rules,
        });
      } else {
        setRulesTree({
          logicalOperator: 'AND',
          rules: [{ field: 'contact.tags', operator: 'CONTAINS', value: '' }],
        });
      }
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  // Composant Récursif Interne pour le rendu d'un Groupe
  const RuleGroup = ({
    group,
    path,
    updateGroup,
  }: {
    group: FilterGroup;
    path: number[];
    updateGroup: (path: number[], newGroup: FilterGroup) => void;
  }) => {
    // Ajoute une règle simple
    const addRule = () => {
      const newRule: FilterRule = { field: 'contact.tags', operator: 'CONTAINS', value: '' };
      updateGroup(path, { ...group, rules: [...group.rules, newRule] });
    };

    // Ajoute un sous-groupe (AND/OR)
    const addSubGroup = () => {
      const newSubGroup: FilterGroup = { logicalOperator: 'OR', rules: [] };
      updateGroup(path, { ...group, rules: [...group.rules, newSubGroup] });
    };

    // Supprime une règle ou un sous-groupe
    const removeChild = (index: number) => {
      const newRules = [...group.rules];
      newRules.splice(index, 1);
      updateGroup(path, { ...group, rules: newRules });
    };

    // Met à jour une règle spécifique
    const updateRule = (index: number, updatedRule: FilterRule) => {
      const newRules = [...group.rules];
      newRules[index] = updatedRule;
      updateGroup(path, { ...group, rules: newRules });
    };

    return (
      <div
        className={`p-4 rounded-xl border transition-all ${
          path.length === 0 ? 'border-transparent p-0' : 'border-blue-200 bg-blue-50/30'
        }`}
      >
        {/* En-tête du groupe : Opérateur Logique ET/OU */}
        {group.rules.length > 1 && (
          <div className="flex items-center gap-2 mb-4 bg-white p-2 rounded-lg border border-gray-200 shadow-xs">
            <span className="text-xs font-bold text-gray-500 uppercase">Valider</span>
            <select
              value={group.logicalOperator}
              onChange={(e) =>
                updateGroup(path, { ...group, logicalOperator: e.target.value as LogicalOperator })
              }
              className="bg-gray-100 border-none rounded-lg text-xs font-bold text-gray-800 px-2 py-1 focus:ring-2 focus:ring-blue-500"
            >
              <option value="AND">TOUTES (ET)</option>
              <option value="OR">UNE DE CES (OU)</option>
            </select>
            <span className="text-xs font-bold text-gray-500 uppercase">
              les conditions suivantes :
            </span>
          </div>
        )}

        {/* Liste des règles de ce groupe */}
        <div className="flex flex-col gap-3">
          {group.rules.map((child, index) => (
            <div key={index} className="flex gap-2">
              {/* Si c'est un sous-groupe (récursivité infinie) */}
              {'logicalOperator' in child ? (
                <div className="flex-1 relative pl-4 border-l-2 border-blue-400 ml-2 py-1">
                  <RuleGroup
                    group={child}
                    path={[...path, index]}
                    updateGroup={(_childPath, newChild) => {
                      const newRules = [...group.rules];
                      newRules[index] = newChild;
                      updateGroup(path, { ...group, rules: newRules });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => removeChild(index)}
                    className="absolute top-2 -left-3 w-6 h-6 bg-red-100 text-red-600 rounded-full flex items-center justify-center hover:bg-red-200 transition shadow-xs"
                    title="Supprimer ce sous-groupe"
                  >
                    <X size={12} />
                  </button>
                </div>
              ) : (
                /* Si c'est une règle simple */
                <div className="flex-1 flex flex-col sm:flex-row items-center gap-2 bg-white p-3 rounded-xl border border-gray-200 shadow-xs hover:border-gray-300 transition">
                  <select
                    value={(child as FilterRule).field}
                    onChange={(e) =>
                      updateRule(index, {
                        ...(child as FilterRule),
                        field: e.target.value as FilterField,
                      })
                    }
                    className="w-full sm:w-1/3 bg-gray-50 border-gray-200 rounded-lg text-xs font-bold text-gray-800 py-1.5 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="contact.tags">Tags</option>
                    <option value="contact.stage">Statut (Stage)</option>
                    <option value="contact.source">Source</option>
                    <option value="contact.created_at">Date de création</option>
                    <option value="deal.value_cents">Valeur Client</option>
                    <option value="has_orders">Commande Payée</option>
                    <option value="contact.email">Email</option>
                    <option value="contact.phone">Téléphone</option>
                  </select>

                  <select
                    value={(child as FilterRule).operator}
                    onChange={(e) =>
                      updateRule(index, {
                        ...(child as FilterRule),
                        operator: e.target.value as FilterOperator,
                      })
                    }
                    className="w-full sm:w-1/3 bg-gray-50 border-gray-200 rounded-lg text-xs font-semibold text-gray-700 py-1.5 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="CONTAINS">Contient</option>
                    <option value="EQUALS">Est exactement</option>
                    <option value="NOT_EQUALS">N'est pas égal à</option>
                    <option value="NOT_CONTAINS">Ne contient pas</option>
                    <option value="IN_LIST">Dans la liste</option>
                    <option value="GREATER_THAN">Supérieur ou égal à</option>
                    <option value="LESS_THAN">Inférieur ou égal à</option>
                    <option value="LAST_X_DAYS">Dans les X derniers jours</option>
                    <option value="IS_NOT_EMPTY">N'est pas vide</option>
                    <option value="IS_EMPTY">Est vide</option>
                  </select>

                  <input
                    type="text"
                    placeholder="Valeur..."
                    value={
                      (child as FilterRule).value !== undefined &&
                      (child as FilterRule).value !== null
                        ? String((child as FilterRule).value)
                        : ''
                    }
                    onChange={(e) =>
                      updateRule(index, { ...(child as FilterRule), value: e.target.value })
                    }
                    className="w-full sm:w-1/3 border-gray-200 rounded-lg text-xs py-1.5 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />

                  <button
                    type="button"
                    onClick={() => removeChild(index)}
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                    title="Supprimer cette condition"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </div>
          ))}

          {/* Boutons d'ajout pour ce groupe */}
          <div className="flex items-center gap-2 mt-2">
            <button
              type="button"
              onClick={addRule}
              className="flex items-center gap-1 text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition"
            >
              <Plus size={14} /> Ajouter un filtre
            </button>
            <button
              type="button"
              onClick={addSubGroup}
              className="flex items-center gap-1 text-xs font-bold text-teal-600 bg-teal-50 px-3 py-1.5 rounded-lg hover:bg-teal-100 transition"
            >
              <GitMerge size={14} /> Ajouter un sous-groupe
            </button>
          </div>
        </div>
      </div>
    );
  };

  // --- RENDU DU TIROIR (DRAWER / SLIDE-OVER) ---
  return (
    <>
      {/* Overlay sombre */}
      <div
        className="fixed inset-0 bg-gray-900/40 z-40 transition-opacity backdrop-blur-xs"
        onClick={onClose}
      />

      {/* Panneau coulissant (Slide-Over Drawer) */}
      <div className="fixed inset-y-0 right-0 w-full max-w-2xl bg-white shadow-2xl z-50 flex flex-col transform transition-transform duration-300 font-sans">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <SlidersHorizontal size={18} />
            </div>
            <div>
              <h2 className="text-lg font-black text-gray-900">Éditeur de Smart List</h2>
              <p className="text-xs text-gray-500">Configurez votre segmentation en temps réel.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-white rounded-full border border-gray-200 text-gray-500 hover:bg-gray-100 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Contenu / Formulaire */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Nom de la liste */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              Nom de la Smart List *
            </label>
            <input
              type="text"
              placeholder="Ex: VIP Ivoiriens, Leads Chauds (7j)..."
              value={listName}
              onChange={(e) => setListName(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl font-medium focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-50 transition-all text-sm"
              autoFocus
            />
          </div>

          {/* Arbre de règles récursif */}
          <div>
            <h3 className="text-sm font-bold text-gray-700 mb-4 border-b border-gray-200 pb-2">
              Critères de segmentation
            </h3>
            <RuleGroup
              group={rulesTree}
              path={[]}
              updateGroup={(_path, newGroup) => setRulesTree(newGroup)}
            />
          </div>
        </div>

        {/* Footer / Actions */}
        <div className="p-6 border-t border-gray-200 bg-gray-50 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 bg-white border border-gray-300 text-gray-700 font-bold rounded-xl hover:bg-gray-100 transition"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={() => onSave(listName.trim(), { baseGroup: rulesTree })}
            disabled={!listName.trim() || rulesTree.rules.length === 0}
            className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white font-bold rounded-xl shadow-md hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save size={18} /> Sauvegarder la Liste
          </button>
        </div>
      </div>
    </>
  );
}
