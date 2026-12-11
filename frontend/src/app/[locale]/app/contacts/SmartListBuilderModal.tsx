'use client';

import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Filter, Sparkles, Check } from 'lucide-react';
import type {
  SmartListRules,
  FilterGroup,
  FilterRule,
  FilterField,
  FilterOperator,
  LogicalOperator,
} from '@/lib/syncrolum/filters/types';

interface SmartListBuilderModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (name: string, rules: SmartListRules) => Promise<void>;
  initialName?: string;
  initialRules?: SmartListRules | null;
  mode?: 'create' | 'edit';
}

interface VisualRule {
  id: string;
  field: FilterField;
  operator: FilterOperator;
  value: string | number | boolean | string[] | number[];
}

const FIELD_OPTIONS: Array<{ value: FilterField; label: string; group: string }> = [
  { value: 'contact.tags', label: 'Étiquettes / Tags', group: 'Segmentation' },
  { value: 'contact.stage', label: 'Étape CRM (Statut)', group: 'Cycle de vie' },
  { value: 'contact.created_at', label: 'Date de création', group: 'Temporel' },
  { value: 'has_orders', label: 'Commande payée (Client)', group: 'Monétisation' },
  { value: 'deal.value_cents', label: 'Valeur des opportunités (Cents)', group: 'Monétisation' },
  { value: 'contact.email', label: 'Adresse Email', group: 'Coordonnées' },
  { value: 'contact.phone', label: 'Numéro de Téléphone', group: 'Coordonnées' },
  { value: 'contact.source', label: 'Source du prospect', group: 'Attribution' },
];

function getOperatorsForField(field: FilterField): Array<{ value: FilterOperator; label: string }> {
  switch (field) {
    case 'contact.tags':
    case 'tags':
      return [
        { value: 'CONTAINS', label: 'Contient le tag' },
        { value: 'NOT_CONTAINS', label: 'Ne contient pas le tag' },
        { value: 'IN_LIST', label: 'Fait partie de la liste' },
        { value: 'IS_EMPTY', label: "N'a aucun tag" },
        { value: 'IS_NOT_EMPTY', label: 'A au moins un tag' },
      ];
    case 'contact.stage':
    case 'stage':
      return [
        { value: 'EQUALS', label: 'Est égal à' },
        { value: 'NOT_EQUALS', label: "N'est pas égal à" },
        { value: 'IN_LIST', label: 'Fait partie des étapes' },
      ];
    case 'contact.created_at':
    case 'createdAt':
    case 'contact.last_activity_at':
    case 'updatedAt':
      return [
        { value: 'LAST_X_DAYS', label: 'Dans les X derniers jours' },
        { value: 'GREATER_THAN', label: 'Plus récent que' },
        { value: 'LESS_THAN', label: 'Plus ancien que' },
      ];
    case 'has_orders':
      return [{ value: 'EQUALS', label: 'Est' }];
    case 'deal.value_cents':
      return [
        { value: 'GREATER_THAN', label: 'Supérieur ou égal à (>=)' },
        { value: 'LESS_THAN', label: 'Inférieur ou égal à (<=)' },
        { value: 'EQUALS', label: 'Égal à (=)' },
      ];
    default:
      return [
        { value: 'CONTAINS', label: 'Contient' },
        { value: 'NOT_CONTAINS', label: 'Ne contient pas' },
        { value: 'EQUALS', label: 'Est égal à' },
        { value: 'IS_NOT_EMPTY', label: 'Est renseigné' },
        { value: 'IS_EMPTY', label: 'Est vide' },
      ];
  }
}

export function SmartListBuilderModal({
  open,
  onClose,
  onSave,
  initialName = '',
  initialRules = null,
  mode = 'create',
}: SmartListBuilderModalProps) {
  const [name, setName] = useState(initialName);
  const [logicalOperator, setLogicalOperator] = useState<LogicalOperator>('AND');
  const [rules, setRules] = useState<VisualRule[]>([
    {
      id: 'r_1',
      field: 'contact.tags',
      operator: 'CONTAINS',
      value: 'VIP',
    },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize state when editing or reopening
  useEffect(() => {
    if (open) {
      setName(initialName);
      if (initialRules) {
        const rootGroup: FilterGroup | null =
          initialRules.baseGroup ??
          (initialRules.rules
            ? {
                logicalOperator: initialRules.logicalOperator || initialRules.combinator || 'AND',
                rules: initialRules.rules,
              }
            : null);

        if (rootGroup && Array.isArray(rootGroup.rules) && rootGroup.rules.length > 0) {
          setLogicalOperator(rootGroup.logicalOperator || 'AND');
          const visualRules: VisualRule[] = [];
          rootGroup.rules.forEach((item, idx) => {
            if (!('logicalOperator' in item)) {
              visualRules.push({
                id: `r_${idx}_${Date.now()}`,
                field: item.field,
                operator: item.operator,
                value: item.value ?? '',
              });
            }
          });
          if (visualRules.length > 0) {
            setRules(visualRules);
            return;
          }
        }
      }
      // Default initial rule
      setRules([
        {
          id: `r_${Date.now()}`,
          field: 'contact.tags',
          operator: 'CONTAINS',
          value: '',
        },
      ]);
    }
  }, [open, initialName, initialRules]);

  if (!open) return null;

  function handleAddRule() {
    setRules((prev) => [
      ...prev,
      {
        id: `r_${Date.now()}`,
        field: 'contact.stage',
        operator: 'EQUALS',
        value: 'CUSTOMER',
      },
    ]);
  }

  function handleRemoveRule(id: string) {
    if (rules.length <= 1) return;
    setRules((prev) => prev.filter((r) => r.id !== id));
  }

  function handleUpdateRule(id: string, updates: Partial<VisualRule>) {
    setRules((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const updated = { ...r, ...updates };
        // If field changed, adapt operator if not valid
        if (updates.field && updates.field !== r.field) {
          const ops = getOperatorsForField(updates.field);
          if (!ops.some((o) => o.value === updated.operator)) {
            updated.operator = ops[0]!.value;
          }
          if (updates.field === 'contact.stage') {
            updated.value = 'CUSTOMER';
          } else if (updates.field === 'has_orders') {
            updated.value = true;
          } else if (updates.field === 'contact.created_at') {
            updated.value = 7;
          }
        }
        return updated;
      }),
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Veuillez donner un nom à cette Smart List.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const compiledRules: FilterRule[] = rules.map((r) => {
        let val: string | number | boolean | string[] | number[] | undefined = r.value;
        if (r.field === 'has_orders') {
          val = r.value === true || String(r.value) === 'true';
        } else if (
          r.field === 'deal.value_cents' ||
          (r.field === 'contact.created_at' && r.operator === 'LAST_X_DAYS')
        ) {
          val = Number(r.value);
        } else if (r.operator === 'IN_LIST' && typeof r.value === 'string') {
          val = r.value
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        }

        return {
          field: r.field,
          operator: r.operator,
          value: val,
        };
      });

      const ast: SmartListRules = {
        baseGroup: {
          logicalOperator,
          rules: compiledRules,
        },
      };

      await onSave(name.trim(), ast);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 font-sans">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <Filter className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-gray-900 tracking-tight">
                {mode === 'edit' ? 'Éditer la Smart List' : 'Créer une Smart List'}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Définissez les critères dynamiques d'évaluation des prospects en temps réel.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Nom de la liste */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700">
              Nom de la vue personnalisée *
            </label>
            <input
              type="text"
              required
              placeholder="Ex: VIP Ivoiriens, Leads Chauds (7j), Relance 48h..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm font-semibold text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 shadow-sm"
              autoFocus
            />
          </div>

          {/* Constructeur de conditions */}
          <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
              <span className="text-xs font-bold uppercase tracking-wide text-gray-700 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                Règles de filtrage
              </span>

              {/* Combinateur logique ET / OU */}
              <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-gray-200 text-xs shadow-sm">
                <span className="text-gray-500 font-medium px-2">Combiner avec :</span>
                <button
                  type="button"
                  onClick={() => setLogicalOperator('AND')}
                  className={`px-2.5 py-1 rounded font-bold transition ${
                    logicalOperator === 'AND'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  ET (Toutes)
                </button>
                <button
                  type="button"
                  onClick={() => setLogicalOperator('OR')}
                  className={`px-2.5 py-1 rounded font-bold transition ${
                    logicalOperator === 'OR'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  OU (Au moins une)
                </button>
              </div>
            </div>

            {/* Liste dynamique des règles */}
            <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
              {rules.map((rule, index) => {
                const availableOps = getOperatorsForField(rule.field);
                return (
                  <div
                    key={rule.id}
                    className="flex flex-wrap items-center gap-2 rounded-xl bg-white p-3 border border-gray-200 shadow-xs"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-[10px] font-black text-blue-700">
                      {index + 1}
                    </span>

                    {/* Champ */}
                    <select
                      value={rule.field}
                      onChange={(e) =>
                        handleUpdateRule(rule.id, { field: e.target.value as FilterField })
                      }
                      className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-bold text-gray-800 bg-white focus:border-blue-500 focus:outline-none"
                    >
                      {FIELD_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>

                    {/* Opérateur */}
                    <select
                      value={rule.operator}
                      onChange={(e) =>
                        handleUpdateRule(rule.id, { operator: e.target.value as FilterOperator })
                      }
                      className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 bg-white focus:border-blue-500 focus:outline-none"
                    >
                      {availableOps.map((op) => (
                        <option key={op.value} value={op.value}>
                          {op.label}
                        </option>
                      ))}
                    </select>

                    {/* Valeur spécifique selon le champ */}
                    <div className="flex-1 min-w-[140px]">
                      {rule.field === 'contact.stage' ? (
                        <select
                          value={String(rule.value)}
                          onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
                          className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-800 bg-white focus:border-blue-500 focus:outline-none"
                        >
                          <option value="LEAD">LEAD (Prospect froid)</option>
                          <option value="PROSPECT">PROSPECT (Qualifié)</option>
                          <option value="CUSTOMER">CUSTOMER (Client payant)</option>
                          <option value="CHURNED">CHURNED (Perdu / Churn)</option>
                        </select>
                      ) : rule.field === 'has_orders' ? (
                        <select
                          value={String(rule.value)}
                          onChange={(e) =>
                            handleUpdateRule(rule.id, { value: e.target.value === 'true' })
                          }
                          className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-800 bg-white focus:border-blue-500 focus:outline-none"
                        >
                          <option value="true">Oui (Au moins 1 commande payée)</option>
                          <option value="false">Non (Aucune commande payée)</option>
                        </select>
                      ) : rule.field === 'contact.created_at' && rule.operator === 'LAST_X_DAYS' ? (
                        <select
                          value={String(rule.value)}
                          onChange={(e) =>
                            handleUpdateRule(rule.id, { value: Number(e.target.value) })
                          }
                          className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-800 bg-white focus:border-blue-500 focus:outline-none"
                        >
                          <option value="1">Ces dernières 24h</option>
                          <option value="7">Ces 7 derniers jours</option>
                          <option value="14">Ces 14 derniers jours</option>
                          <option value="30">Ces 30 derniers jours</option>
                          <option value="90">Ces 90 derniers jours</option>
                        </select>
                      ) : rule.operator === 'IS_EMPTY' || rule.operator === 'IS_NOT_EMPTY' ? (
                        <span className="text-xs italic text-gray-400 px-2 py-1 bg-gray-50 rounded block text-center">
                          (Aucune valeur requise)
                        </span>
                      ) : (
                        <input
                          type={rule.field === 'deal.value_cents' ? 'number' : 'text'}
                          placeholder={
                            rule.operator === 'IN_LIST'
                              ? 'Séparer par des virgules (ex: VIP, Abidjan)'
                              : rule.field === 'deal.value_cents'
                                ? 'Montant en cents (ex: 25000)'
                                : 'Valeur recherchée...'
                          }
                          value={String(rule.value ?? '')}
                          onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
                          className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-900 focus:border-blue-500 focus:outline-none"
                        />
                      )}
                    </div>

                    {/* Supprimer la règle */}
                    <button
                      type="button"
                      disabled={rules.length <= 1}
                      onClick={() => handleRemoveRule(rule.id)}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition disabled:opacity-30 disabled:pointer-events-none"
                      title="Supprimer cette condition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Bouton ajouter une règle */}
            <button
              type="button"
              onClick={handleAddRule}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50/70 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Ajouter une condition</span>
            </button>
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 border border-red-200">
              {error}
            </p>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-between border-t border-gray-100 pt-4">
            <span className="text-xs text-gray-400">
              {rules.length} condition{rules.length > 1 ? 's' : ''} configurée
              {rules.length > 1 ? 's' : ''}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-50 transition"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving || !name.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-md hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {saving ? (
                  'Enregistrement...'
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>{mode === 'edit' ? 'Mettre à jour' : 'Sauvegarder la Smart List'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
