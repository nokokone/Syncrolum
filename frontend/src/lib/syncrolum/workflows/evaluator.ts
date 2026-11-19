import type { ConditionConfig, ConditionRule, WaitConfig } from './types';

/**
 * Safely extracts a nested property using dot-notation: e.g. "contact.stage" or "contact.tags"
 */
function resolvePath(obj: unknown, path: string): unknown {
  if (!obj || typeof obj !== 'object') return undefined;
  const parts = path.split('.');
  let current: unknown = obj;

  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }

  return current;
}

/**
 * Evaluates a single condition rule against the execution scope.
 */
export function evaluateRule(rule: ConditionRule, scope: Record<string, unknown>): boolean {
  const actualValue = resolvePath(scope, rule.field);
  const targetValue = rule.value;

  switch (rule.operator) {
    case 'EQUALS':
      return String(actualValue ?? '').toLowerCase() === String(targetValue ?? '').toLowerCase();

    case 'NOT_EQUALS':
      return String(actualValue ?? '').toLowerCase() !== String(targetValue ?? '').toLowerCase();

    case 'CONTAINS': {
      if (Array.isArray(actualValue)) {
        return actualValue.some((item) =>
          String(item)
            .toLowerCase()
            .includes(String(targetValue ?? '').toLowerCase()),
        );
      }
      return String(actualValue ?? '')
        .toLowerCase()
        .includes(String(targetValue ?? '').toLowerCase());
    }

    case 'NOT_CONTAINS': {
      if (Array.isArray(actualValue)) {
        return !actualValue.some((item) =>
          String(item)
            .toLowerCase()
            .includes(String(targetValue ?? '').toLowerCase()),
        );
      }
      return !String(actualValue ?? '')
        .toLowerCase()
        .includes(String(targetValue ?? '').toLowerCase());
    }

    case 'IS_EMPTY':
      if (actualValue === null || actualValue === undefined) return true;
      if (typeof actualValue === 'string') return actualValue.trim().length === 0;
      if (Array.isArray(actualValue)) return actualValue.length === 0;
      return false;

    case 'IS_NOT_EMPTY':
      if (actualValue === null || actualValue === undefined) return false;
      if (typeof actualValue === 'string') return actualValue.trim().length > 0;
      if (Array.isArray(actualValue)) return actualValue.length > 0;
      return true;

    case 'GREATER_THAN': {
      const numActual = Number(actualValue);
      const numTarget = Number(targetValue);
      if (isNaN(numActual) || isNaN(numTarget)) return false;
      return numActual > numTarget;
    }

    case 'LESS_THAN': {
      const numActual = Number(actualValue);
      const numTarget = Number(targetValue);
      if (isNaN(numActual) || isNaN(numTarget)) return false;
      return numActual < numTarget;
    }

    default:
      return false;
  }
}

/**
 * Evaluates an entire condition config (multiple rules with AND / OR logic).
 */
export function evaluateCondition(
  config: ConditionConfig,
  scope: Record<string, unknown>,
): boolean {
  if (!config.rules || config.rules.length === 0) {
    return true; // No rules = default pass
  }

  const isOr = config.logicalOperator === 'OR';

  if (isOr) {
    return config.rules.some((rule) => evaluateRule(rule, scope));
  }

  // Default: AND
  return config.rules.every((rule) => evaluateRule(rule, scope));
}

/**
 * Computes the future target Date for a WAIT node.
 */
export function calculateWaitTarget(config: WaitConfig, fromDate: Date = new Date()): Date {
  const target = new Date(fromDate.getTime());

  if (!config.mode || config.mode === 'DELAY') {
    const amount = Math.max(1, config.amount ?? 1);
    const unit = config.unit ?? 'HOURS';

    switch (unit) {
      case 'MINUTES':
        target.setTime(target.getTime() + amount * 60 * 1000);
        break;
      case 'HOURS':
        target.setTime(target.getTime() + amount * 60 * 60 * 1000);
        break;
      case 'DAYS':
        target.setTime(target.getTime() + amount * 24 * 60 * 60 * 1000);
        break;
    }

    return target;
  }

  if (config.mode === 'UNTIL_TIME' && config.timeOfDay) {
    const [hours, minutes] = config.timeOfDay.split(':').map((s) => parseInt(s, 10));
    if (!isNaN(hours ?? NaN) && !isNaN(minutes ?? NaN)) {
      target.setHours(hours!, minutes!, 0, 0);

      // If already past today, advance to next day
      if (target.getTime() <= fromDate.getTime()) {
        target.setDate(target.getDate() + 1);
      }

      // If specific days of week requested (1 = Monday, 7 = Sunday)
      if (config.daysOfWeek && config.daysOfWeek.length > 0) {
        for (let i = 0; i < 7; i++) {
          const day = target.getDay() === 0 ? 7 : target.getDay();
          if (config.daysOfWeek.includes(day)) {
            break;
          }
          target.setDate(target.getDate() + 1);
        }
      }
    }
  }

  return target;
}
