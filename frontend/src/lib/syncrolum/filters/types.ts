/**
 * Syncrolum Smart Lists — Conditional Tree Type Definitions
 *
 * Defines the recursive structure of filters used across the CRM:
 * - Decouples logical query criteria from raw SQL table schema.
 * - Supports recursive nesting (e.g. (Tag = VIP) AND (Dernier Achat < 30j OR Statut = Relance)).
 * - Shares 100% strict typing between frontend React components and backend Query Builder.
 */

import { z } from 'zod';

// Les opérateurs logiques qui lient les règles entre elles
export type LogicalOperator = 'AND' | 'OR';

// Les opérateurs de comparaison applicables aux champs
export type FilterOperator =
  | 'EQUALS'
  | 'NOT_EQUALS'
  | 'CONTAINS'
  | 'NOT_CONTAINS'
  | 'GREATER_THAN'
  | 'LESS_THAN'
  | 'IS_EMPTY'
  | 'IS_NOT_EMPTY'
  | 'IN_LIST' // Pour sélectionner plusieurs tags d'un coup
  | 'NOT_IN_LIST'
  | 'LAST_X_DAYS'
  | 'IN'
  | 'NOT_IN';

// Les champs natifs indexables du CRM
export type FilterField =
  | 'contact.name'
  | 'contact.email'
  | 'contact.phone'
  | 'contact.tags'
  | 'contact.stage'
  | 'contact.source'
  | 'contact.created_at'
  | 'contact.last_activity_at'
  | 'deal.value_cents'
  | 'custom_field'
  | 'tags'
  | 'stage'
  | 'createdAt'
  | 'updatedAt'
  | 'name'
  | 'email'
  | 'phone'
  | 'source'
  | 'has_orders';

// Règle unitaire
export interface FilterRule {
  field: FilterField;
  customFieldId?: string | undefined; // Requis uniquement si field === 'custom_field'
  operator: FilterOperator;
  value?: string | number | boolean | string[] | number[] | undefined; // Typage flexible selon l'opérateur
}

// Groupe de règles (Récursif)
export interface FilterGroup {
  logicalOperator: LogicalOperator;
  rules: (FilterRule | FilterGroup)[]; // Magie : un groupe peut contenir d'autres groupes
}

// Le schéma racine qui sera stocké dans Prisma (rules_json)
export interface SmartListRules {
  baseGroup?: FilterGroup | undefined;
  combinator?: LogicalOperator | undefined;
  logicalOperator?: LogicalOperator | undefined;
  rules?: (FilterRule | FilterGroup)[] | undefined;
}

// Type guard pour distinguer un FilterGroup récursif d'une FilterRule unitaire
export function isFilterGroup(item: FilterRule | FilterGroup): item is FilterGroup {
  return 'logicalOperator' in item && Array.isArray((item as FilterGroup).rules);
}

// ─────────────────────────────────────────────────────────────────────────────
// Zod Runtime Validation Schemas
// ─────────────────────────────────────────────────────────────────────────────

export const FilterOperatorSchema = z.union([
  z.enum([
    'EQUALS',
    'NOT_EQUALS',
    'CONTAINS',
    'NOT_CONTAINS',
    'GREATER_THAN',
    'LESS_THAN',
    'IS_EMPTY',
    'IS_NOT_EMPTY',
    'IN_LIST',
    'NOT_IN_LIST',
  ]),
  z.enum(['IN', 'NOT_IN', 'LAST_X_DAYS']),
]);

export const FilterFieldSchema = z.union([
  z.enum([
    'contact.name',
    'contact.email',
    'contact.phone',
    'contact.tags',
    'contact.stage',
    'contact.source',
    'contact.created_at',
    'contact.last_activity_at',
    'deal.value_cents',
    'custom_field',
  ]),
  z.string(),
]);

export const FilterRuleSchema: z.ZodType<FilterRule> = z.object({
  field: FilterFieldSchema as unknown as z.ZodType<FilterField>,
  customFieldId: z.string().optional(),
  operator: FilterOperatorSchema as unknown as z.ZodType<FilterOperator>,
  value: z
    .union([
      z.string(),
      z.number(),
      z.boolean(),
      z.array(z.string()),
      z.array(z.number()),
    ])
    .optional(),
});

export const FilterGroupSchema: z.ZodType<FilterGroup> = z.lazy(() =>
  z.object({
    logicalOperator: z.enum(['AND', 'OR']).optional(),
    combinator: z.enum(['AND', 'OR']).optional(),
    rules: z.array(z.union([FilterRuleSchema, FilterGroupSchema])),
  }).transform((val) => ({
    logicalOperator: (val.logicalOperator || val.combinator || 'AND') as LogicalOperator,
    rules: val.rules,
  })),
);

export const SmartListRulesSchema = z.union([
  z.object({
    baseGroup: FilterGroupSchema,
  }),
  FilterGroupSchema.transform((group) => ({
    baseGroup: group,
  })),
]);
