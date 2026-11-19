import { Prisma } from '@prisma/client';
import type { FilterGroup, FilterRule, LogicalOperator } from './types';

export * from './types';

/**
 * Traduit un opérateur abstrait de SmartList en opérateur Prisma natif.
 */
export function buildPrismaCondition(operator: string, value: unknown): unknown {
  switch (operator) {
    case 'EQUALS':
      return { equals: value };
    case 'NOT_EQUALS':
      return { not: value };
    case 'CONTAINS':
      return { contains: String(value), mode: 'insensitive' as const };
    case 'NOT_CONTAINS':
      return { not: { contains: String(value), mode: 'insensitive' as const } };
    case 'GREATER_THAN':
      return { gte: Number(value) };
    case 'LESS_THAN':
      return { lte: Number(value) };
    case 'IS_EMPTY':
      return { equals: null };
    case 'IS_NOT_EMPTY':
      return { not: null };
    case 'IN_LIST':
    case 'IN':
      return { in: Array.isArray(value) ? value : [value] };
    case 'NOT_IN_LIST':
    case 'NOT_IN':
      return { notIn: Array.isArray(value) ? value : [value] };
    default:
      return {};
  }
}

/**
 * Traduit une règle unique en objet Prisma.ContactWhereInput.
 *
 * Mappe en toute sécurité les champs CRM abstraits vers le schéma Neon PostgreSQL :
 * - contact.name -> recherche insensible à la casse sur firstName OU lastName
 * - contact.tags -> opérateurs natifs PostgreSQL text array (has, hasSome)
 * - deal.value_cents -> relation deals (some.valueCents)
 * - custom_field -> chemin JSONB PostgreSQL (customFields.path)
 * - has_orders -> relation orders (some.status = 'PAID')
 */
export function parseRule(rule: FilterRule): Prisma.ContactWhereInput {
  const { field, operator, value } = rule;
  const prismaCondition = buildPrismaCondition(operator, value) as Record<string, unknown>;

  switch (field) {
    case 'contact.name':
    case 'name':
      return {
        OR: [
          { firstName: prismaCondition as Prisma.StringNullableFilter<'Contact'> },
          { lastName: prismaCondition as Prisma.StringNullableFilter<'Contact'> },
        ],
      };

    case 'contact.email':
    case 'email':
      return { email: prismaCondition as Prisma.StringNullableFilter<'Contact'> };

    case 'contact.phone':
    case 'phone':
      return { phone: prismaCondition as Prisma.StringNullableFilter<'Contact'> };

    case 'contact.stage':
    case 'stage':
      if (typeof value === 'string') {
        return { stage: value.toUpperCase() };
      }
      return { stage: prismaCondition as Prisma.StringFilter<'Contact'> };

    case 'contact.source':
    case 'source':
      return { source: prismaCondition as Prisma.StringNullableFilter<'Contact'> };

    case 'contact.tags':
    case 'tags':
      if (operator === 'CONTAINS' || operator === 'EQUALS') {
        return { tags: { has: String(value) } };
      }
      if (operator === 'NOT_CONTAINS' || operator === 'NOT_EQUALS') {
        return { NOT: { tags: { has: String(value) } } };
      }
      if (operator === 'IN_LIST' || operator === 'IN') {
        const arr = Array.isArray(value) ? (value as string[]) : [String(value)];
        return { tags: { hasSome: arr } };
      }
      if (operator === 'NOT_IN_LIST' || operator === 'NOT_IN') {
        const arr = Array.isArray(value) ? (value as string[]) : [String(value)];
        return { NOT: { tags: { hasSome: arr } } };
      }
      if (operator === 'IS_EMPTY') {
        return { tags: { equals: [] } };
      }
      if (operator === 'IS_NOT_EMPTY') {
        return { NOT: { tags: { equals: [] } } };
      }
      return { tags: prismaCondition as Prisma.StringNullableListFilter<'Contact'> };

    case 'contact.created_at':
    case 'createdAt': {
      if (operator === 'LAST_X_DAYS' || operator === 'GREATER_THAN') {
        const num = Number(value);
        if (!isNaN(num) && num > 0 && num < 1000) {
          return { createdAt: { gte: new Date(Date.now() - num * 86400 * 1000) } };
        }
      }
      return { createdAt: prismaCondition as Prisma.DateTimeFilter<'Contact'> };
    }

    case 'contact.last_activity_at':
    case 'updatedAt': {
      if (operator === 'LAST_X_DAYS' || operator === 'GREATER_THAN') {
        const num = Number(value);
        if (!isNaN(num) && num > 0 && num < 1000) {
          return { updatedAt: { gte: new Date(Date.now() - num * 86400 * 1000) } };
        }
      }
      return { updatedAt: prismaCondition as Prisma.DateTimeFilter<'Contact'> };
    }

    // Relation Deal : ex, chercher des contacts selon la valeur financière de leurs opportunités
    case 'deal.value_cents':
      return {
        deals: {
          some: { valueCents: prismaCondition as Prisma.IntNullableFilter<'Deal'> },
        },
      };

    // Relation Order : commande payée
    case 'has_orders':
      return value === false || String(value).toLowerCase() === 'false'
        ? { orders: { none: { status: 'PAID' } } }
        : { orders: { some: { status: 'PAID' } } };

    // Champs personnalisés JSONB dans Neon PostgreSQL
    case 'custom_field':
      if (rule.customFieldId) {
        if (operator === 'IS_EMPTY') {
          return { customFields: { path: [rule.customFieldId], equals: Prisma.AnyNull } };
        }
        if (operator === 'IS_NOT_EMPTY') {
          return { NOT: { customFields: { path: [rule.customFieldId], equals: Prisma.AnyNull } } };
        }
        return {
          customFields: {
            path: [rule.customFieldId],
            equals: (value as Prisma.InputJsonValue) ?? Prisma.AnyNull,
          },
        };
      }
      return {};

    default:
      return {};
  }
}

/**
 * FONCTION RÉCURSIVE PRINCIPALE
 * Traduit un groupe de filtres entier en clause Where Prisma.
 * Supporte une imbrication infinie de FilterGroup récursifs.
 */
export function buildPrismaWhereClause(group: FilterGroup): Prisma.ContactWhereInput {
  // Si le groupe est vide, on ne filtre rien (ramène tous les contacts)
  if (!group.rules || group.rules.length === 0) {
    return {};
  }

  // Tableau qui stockera toutes les conditions traduites de ce niveau
  const translatedConditions: Prisma.ContactWhereInput[] = group.rules
    .map((ruleOrGroup) => {
      // Si la propriété 'logicalOperator' existe, c'est un sous-groupe (récursivité)
      if ('logicalOperator' in ruleOrGroup) {
        return buildPrismaWhereClause(ruleOrGroup as FilterGroup);
      }
      // Sinon, c'est une règle simple
      return parseRule(ruleOrGroup as FilterRule);
    })
    .filter((c) => Object.keys(c).length > 0);

  if (translatedConditions.length === 0) {
    return {};
  }

  if (translatedConditions.length === 1) {
    return translatedConditions[0]!;
  }

  // On assemble le tout avec AND ou OR selon le groupe
  if (group.logicalOperator === 'AND') {
    return { AND: translatedConditions };
  } else {
    return { OR: translatedConditions };
  }
}

/**
 * Scope Multi-Tenant Sécurisé pour GoHighLevel.
 *
 * Enveloppe l'arbre conditionnel `rulesJson` dans le contexte strict
 * de l'organisation locataire (`organizationId`).
 */
export function buildContactWhereClause(
  rulesJson: unknown,
  organizationId: string,
): Prisma.ContactWhereInput {
  const baseWhere: Prisma.ContactWhereInput = { organizationId };

  if (!rulesJson || typeof rulesJson !== 'object') {
    return baseWhere;
  }

  const rawObj = rulesJson as Record<string, unknown>;
  let rootGroup: FilterGroup | null = null;

  if (rawObj.baseGroup && typeof rawObj.baseGroup === 'object') {
    rootGroup = rawObj.baseGroup as FilterGroup;
  } else if (Array.isArray(rawObj.rules)) {
    rootGroup = {
      logicalOperator: (rawObj.logicalOperator || rawObj.combinator || 'AND') as LogicalOperator,
      rules: rawObj.rules as (FilterRule | FilterGroup)[],
    };
  }

  if (!rootGroup || !Array.isArray(rootGroup.rules) || rootGroup.rules.length === 0) {
    return baseWhere;
  }

  const compiledTree = buildPrismaWhereClause(rootGroup);
  if (!compiledTree || Object.keys(compiledTree).length === 0) {
    return baseWhere;
  }

  return {
    AND: [baseWhere, compiledTree],
  };
}
