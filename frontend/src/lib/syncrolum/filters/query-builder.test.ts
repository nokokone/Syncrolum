import { describe, it, expect } from 'vitest';
import {
  buildContactWhereClause,
  buildPrismaWhereClause,
  buildPrismaCondition,
  parseRule,
  type SmartListRules,
  type FilterGroup,
} from './query-builder';

describe('Smart List Dynamic Query Builder', () => {
  const orgId = 'org_test_123';

  it('returns base organization scope when rulesJson is empty or null', () => {
    const where = buildContactWhereClause(null, orgId);
    expect(where).toEqual({ organizationId: orgId });
  });

  it('compiles tag filter (CONTAINS)', () => {
    const rules: SmartListRules = {
      combinator: 'AND',
      rules: [
        {
          field: 'tags',
          operator: 'CONTAINS',
          value: 'VIP',
        },
      ],
    };

    const where = buildContactWhereClause(rules, orgId);
    expect(where).toEqual({
      AND: [
        { organizationId: orgId },
        { tags: { has: 'VIP' } },
      ],
    });
  });

  it('compiles stage filter (EQUALS / IN)', () => {
    const rules: SmartListRules = {
      combinator: 'AND',
      rules: [
        {
          field: 'stage',
          operator: 'EQUALS',
          value: 'CUSTOMER',
        },
      ],
    };

    const where = buildContactWhereClause(rules, orgId);
    expect(where).toEqual({
      AND: [
        { organizationId: orgId },
        { stage: 'CUSTOMER' },
      ],
    });
  });

  it('compiles relative date filter (LAST_X_DAYS)', () => {
    const rules: SmartListRules = {
      combinator: 'AND',
      rules: [
        {
          field: 'createdAt',
          operator: 'LAST_X_DAYS',
          value: 7,
        },
      ],
    };

    const where = buildContactWhereClause(rules, orgId) as {
      AND: [unknown, { createdAt: { gte: Date } }];
    };
    expect(where.AND[0]).toEqual({ organizationId: orgId });
    expect(where.AND[1].createdAt.gte).toBeInstanceOf(Date);
    const diffDays = (Date.now() - where.AND[1].createdAt.gte.getTime()) / (1000 * 60 * 60 * 24);
    expect(Math.round(diffDays)).toBe(7);
  });

  it('compiles has_orders relation filter', () => {
    const rules: SmartListRules = {
      combinator: 'AND',
      rules: [
        {
          field: 'has_orders',
          operator: 'EQUALS',
          value: true,
        },
      ],
    };

    const where = buildContactWhereClause(rules, orgId);
    expect(where).toEqual({
      AND: [
        { organizationId: orgId },
        { orders: { some: { status: 'PAID' } } },
      ],
    });
  });

  it('compiles complex nested AND / OR groups', () => {
    const rules: SmartListRules = {
      combinator: 'OR',
      rules: [
        {
          field: 'tags',
          operator: 'CONTAINS',
          value: 'VIP',
        },
        {
          field: 'stage',
          operator: 'EQUALS',
          value: 'CUSTOMER',
        },
      ],
    };

    const where = buildContactWhereClause(rules, orgId);
    expect(where).toEqual({
      AND: [
        { organizationId: orgId },
        {
          OR: [
            { tags: { has: 'VIP' } },
            { stage: 'CUSTOMER' },
          ],
        },
      ],
    });
  });

  describe('Canonical AST (SmartListRules with baseGroup)', () => {
    it('compiles canonical recursive tree: (VIP) AND (deal > 10000 OR stage = CUSTOMER)', () => {
      const ast: SmartListRules = {
        baseGroup: {
          logicalOperator: 'AND',
          rules: [
            {
              field: 'contact.tags',
              operator: 'CONTAINS',
              value: 'VIP',
            },
            {
              logicalOperator: 'OR',
              rules: [
                {
                  field: 'deal.value_cents',
                  operator: 'GREATER_THAN',
                  value: 10000,
                },
                {
                  field: 'contact.stage',
                  operator: 'EQUALS',
                  value: 'CUSTOMER',
                },
              ],
            },
          ],
        },
      };

      const where = buildContactWhereClause(ast, orgId);
      expect(where).toEqual({
        AND: [
          { organizationId: orgId },
          {
            AND: [
              { tags: { has: 'VIP' } },
              {
                OR: [
                  { deals: { some: { valueCents: { gte: 10000 } } } },
                  { stage: 'CUSTOMER' },
                ],
              },
            ],
          },
        ],
      });
    });

    it('compiles custom_field JSONB query', () => {
      const ast: SmartListRules = {
        baseGroup: {
          logicalOperator: 'AND',
          rules: [
            {
              field: 'custom_field',
              customFieldId: 'cf_secteur',
              operator: 'EQUALS',
              value: 'Immobilier',
            },
          ],
        },
      };

      const where = buildContactWhereClause(ast, orgId);
      expect(where).toEqual({
        AND: [
          { organizationId: orgId },
          {
            customFields: {
              path: ['cf_secteur'],
              equals: 'Immobilier',
            },
          },
        ],
      });
    });

    it('compiles IN_LIST operator on contact.tags', () => {
      const ast: SmartListRules = {
        baseGroup: {
          logicalOperator: 'AND',
          rules: [
            {
              field: 'contact.tags',
              operator: 'IN_LIST',
              value: ['VIP', 'PROSPECT_CHAUD'],
            },
          ],
        },
      };

      const where = buildContactWhereClause(ast, orgId);
      expect(where).toEqual({
        AND: [
          { organizationId: orgId },
          { tags: { hasSome: ['VIP', 'PROSPECT_CHAUD'] } },
        ],
      });
    });
  });

  describe('buildPrismaCondition unit checks', () => {
    it('maps EQUALS, NOT_EQUALS, CONTAINS, NOT_CONTAINS, IN_LIST', () => {
      expect(buildPrismaCondition('EQUALS', 'test')).toEqual({ equals: 'test' });
      expect(buildPrismaCondition('NOT_EQUALS', 'test')).toEqual({ not: 'test' });
      expect(buildPrismaCondition('CONTAINS', 'abc')).toEqual({ contains: 'abc', mode: 'insensitive' });
      expect(buildPrismaCondition('NOT_CONTAINS', 'abc')).toEqual({ not: { contains: 'abc', mode: 'insensitive' } });
      expect(buildPrismaCondition('IN_LIST', ['a', 'b'])).toEqual({ in: ['a', 'b'] });
    });
  });

  describe('parseRule unit checks', () => {
    it('maps contact.name to OR on firstName / lastName', () => {
      const parsed = parseRule({
        field: 'contact.name',
        operator: 'CONTAINS',
        value: 'Dupont',
      });
      expect(parsed).toEqual({
        OR: [
          { firstName: { contains: 'Dupont', mode: 'insensitive' } },
          { lastName: { contains: 'Dupont', mode: 'insensitive' } },
        ],
      });
    });

    it('maps deal.value_cents to deals.some.valueCents', () => {
      const parsed = parseRule({
        field: 'deal.value_cents',
        operator: 'GREATER_THAN',
        value: 5000,
      });
      expect(parsed).toEqual({
        deals: {
          some: { valueCents: { gte: 5000 } },
        },
      });
    });
  });

  describe('buildPrismaWhereClause recursive checks', () => {
    it('returns empty object if group is empty', () => {
      const where = buildPrismaWhereClause({ logicalOperator: 'AND', rules: [] });
      expect(where).toEqual({});
    });

    it('compiles recursive nested groups without organization scope', () => {
      const group: FilterGroup = {
        logicalOperator: 'OR',
        rules: [
          {
            field: 'contact.stage',
            operator: 'EQUALS',
            value: 'CUSTOMER',
          },
          {
            logicalOperator: 'AND',
            rules: [
              {
                field: 'contact.tags',
                operator: 'CONTAINS',
                value: 'VIP',
              },
              {
                field: 'contact.source',
                operator: 'EQUALS',
                value: 'referral',
              },
            ],
          },
        ],
      };

      const where = buildPrismaWhereClause(group);
      expect(where).toEqual({
        OR: [
          { stage: 'CUSTOMER' },
          {
            AND: [
              { tags: { has: 'VIP' } },
              { source: { equals: 'referral' } },
            ],
          },
        ],
      });
    });
  });
});

