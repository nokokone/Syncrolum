/**
 * Sentry helpers for server-side capture inside route handlers / cron jobs.
 *
 * In the monolith, Sentry is initialised by `frontend/instrumentation.ts`
 * via `@sentry/nextjs` (auto-instruments fetch + Node http + RSC). This
 * module just re-exports the SDK and a `captureRouteError` helper for
 * try/catch blocks in route handlers, so callers don't need to import
 * `@sentry/nextjs` directly everywhere.
 *
 * Volet 5 §F-S1 — captureRouteError auto-enriches events with the current
 * `requestId` (from the ALS set by `withRequestContext`), making it trivial
 * to pivot from a Sentry event back to the structured log line emitted by
 * the same request.
 */
import 'server-only';
import * as Sentry from '@sentry/nextjs';
import { getRequestId } from './observability/request-context';

export { Sentry };

/**
 * Capture an exception from a route handler / cron / server action.
 * Use inside catch:
 *
 *   } catch (err) {
 *     captureRouteError(err, { route: 'POST /api/orders', userId });
 *     return NextResponse.json({ error: 'Internal error' }, { status: 500 });
 *   }
 *
 * The current requestId (if any) is auto-attached as both a tag (searchable
 * in Sentry UI) and an extra (visible in the event payload). Pass userId /
 * organizationId / provider / orderId in `context` — anything that helps
 * the on-call pivot.
 */
export function captureRouteError(err: unknown, context: Record<string, unknown> = {}): void {
  const requestId = getRequestId();
  Sentry.withScope((scope) => {
    if (requestId) {
      scope.setTag('requestId', requestId);
      scope.setExtra('requestId', requestId);
    }
    for (const [k, v] of Object.entries(context)) {
      if (v === undefined || v === null) continue;
      // Promote common fields to tags for searchability; others become extras.
      if (k === 'route' || k === 'userId' || k === 'organizationId' || k === 'provider') {
        scope.setTag(k, String(v));
      }
      scope.setExtra(k, v);
    }
    Sentry.captureException(err, { extra: context });
  });
}

/**
 * Capture a non-exception operational signal (DEAD outbox backlog, circuit
 * open, webhook replay refused). Same auto-enrichment as captureRouteError.
 * Default level: 'error'. Use 'warning' for recoverable issues.
 */
export function captureRouteMessage(
  message: string,
  context: Record<string, unknown> = {},
  level: 'error' | 'warning' | 'info' = 'error',
): void {
  const requestId = getRequestId();
  Sentry.withScope((scope) => {
    scope.setLevel(level);
    if (requestId) {
      scope.setTag('requestId', requestId);
      scope.setExtra('requestId', requestId);
    }
    for (const [k, v] of Object.entries(context)) {
      if (v === undefined || v === null) continue;
      if (k === 'route' || k === 'userId' || k === 'organizationId' || k === 'provider') {
        scope.setTag(k, String(v));
      }
      scope.setExtra(k, v);
    }
    Sentry.captureMessage(message);
  });
}
