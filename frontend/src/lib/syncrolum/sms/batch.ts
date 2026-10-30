import { sendSmsForOrg } from './dispatcher';

/**
 * Send the same body to many recipients with bounded concurrency.
 * Used by SMS campaign sends and bulk notifications. Each send goes through
 * the per-org routing + failover; results are aggregated into counters.
 */
export async function sendSmsBatchForOrg(input: {
  organizationId: string;
  body: string;
  recipients: Array<{ to: string; vars?: Record<string, string | null | undefined> }>;
  concurrency?: number;
}): Promise<{ sent: number; failed: number; noRoute: number; invalid: number }> {
  const concurrency = Math.max(1, Math.min(input.concurrency ?? 5, 20));
  const counters = { sent: 0, failed: 0, noRoute: 0, invalid: 0 };

  const queue = [...input.recipients];
  async function worker() {
    while (queue.length > 0) {
      const r = queue.shift();
      if (!r) return;
      let body = input.body;
      if (r.vars) {
        body = body.replace(/{{\s*(\w+)\s*}}/g, (_m, k: string) => r.vars?.[k] ?? '');
      }
      try {
        const res = await sendSmsForOrg({
          organizationId: input.organizationId,
          to: r.to,
          body,
        });
        if (res.ok) counters.sent++;
        else if (res.reason === 'NO_ROUTE') counters.noRoute++;
        else if (res.reason === 'INVALID_NUMBER') counters.invalid++;
        else counters.failed++;
      } catch {
        counters.failed++;
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return counters;
}
