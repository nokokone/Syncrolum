// V5 §F-S4 — POST /api/admin/outbox/[id]/requeue
//
// Manual SUPERADMIN-only requeue of a DEAD outbox event. The outbox DLQ
// (status=DEAD, attempts≥MAX_ATTEMPTS, lastError stored) exists to stop
// the retry storm once an event has failed too many times. Once the
// root cause is fixed, an operator uses this endpoint to re-trigger the
// event:
//
//   status  = PENDING
//   attempts = 0
//   lastError = null
//   scheduledAt = now()
//
// The next outbox-drain cron tick picks it up and dispatches it, as if
// the event had just been enqueued.
//
// Audit (CLAUDE.md invariant "Admin mutations MUST go through logAdminAction"):
//   action: 'outbox.requeue'
//   metadata: { outboxId, kind, previousAttempts, previousLastError }
//
// Rate-limit: shares the per-admin budget with other back-office routes.
export const runtime = 'nodejs';

import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { verifyCsrf } from '@/lib/server/auth';
import { requireSuperadmin } from '@/lib/server/middleware';
import { prisma } from '@/lib/server/prisma';
import { logAdminAction } from '@/lib/server/admin/audit';
import { enforceAdminRateLimit } from '@/lib/server/middleware/rate-limit-by-userid';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { captureRouteError } from '@/lib/server/sentry';

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const reqCtx = makeRequestContext(req.headers);
  return withRequestContext(reqCtx, async () => {
    const csrfFail = verifyCsrf(req);
    if (csrfFail) return csrfFail;

    const auth = await requireSuperadmin();
    if (auth instanceof NextResponse) return auth;

    const limited = await enforceAdminRateLimit(auth.admin.id);
    if (limited) return limited;

    const { id } = await ctx.params;

    try {
      const result = await prisma.$transaction(async (tx) => {
        const current = await tx.outboxEvent.findUnique({ where: { id } });
        if (!current) {
          return { kind: 'NOT_FOUND' as const };
        }
        if (current.status !== 'DEAD') {
          return { kind: 'NOT_DEAD' as const, status: current.status };
        }

        const updated = await tx.outboxEvent.update({
          where: { id },
          data: {
            status: 'PENDING',
            attempts: 0,
            lastError: null,
            scheduledAt: new Date(),
          },
        });

        await logAdminAction(tx, {
          actorId: auth.admin.id,
          action: 'outbox.requeue',
          targetType: 'OutboxEvent',
          targetId: id,
          metadata: {
            outboxId: id,
            kind: current.kind,
            previousAttempts: current.attempts,
            previousLastError: current.lastError,
          },
        });

        return { kind: 'OK' as const, event: updated };
      });

      if (result.kind === 'NOT_FOUND') {
        return NextResponse.json(
          { error: 'OUTBOX_NOT_FOUND', message: 'Outbox event not found.' },
          { status: 404 },
        );
      }
      if (result.kind === 'NOT_DEAD') {
        return NextResponse.json(
          {
            error: 'OUTBOX_NOT_DEAD',
            message: `Outbox event is in ${result.status} state — only DEAD events can be requeued.`,
          },
          { status: 409 },
        );
      }

      return NextResponse.json(
        {
          id: result.event.id,
          kind: result.event.kind,
          status: result.event.status,
          scheduledAt: result.event.scheduledAt.toISOString(),
        },
        { status: 200 },
      );
    } catch (err) {
      captureRouteError(err, {
        route: 'POST /api/admin/outbox/[id]/requeue',
        outboxId: id,
      });
      return NextResponse.json(
        { error: 'REQUEUE_FAILED', message: 'Internal error while requeueing.' },
        { status: 500 },
      );
    }
  });
}
