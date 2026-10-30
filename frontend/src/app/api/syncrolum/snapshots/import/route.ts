// POST /api/syncrolum/snapshots/import
//
// Accepts { content: SnapshotContent, saveAsSnapshot?: boolean, name?: string }.
// Applies the content to the caller's current org (importSnapshotIntoOrganization).
// If saveAsSnapshot=true, also writes a Snapshot row so the user can
// re-download the file they imported.
//
// Validation: we check `content.version` matches SNAPSHOT_VERSION; the engine
// re-validates and throws a tagged error if not.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import {
  importSnapshotIntoOrganization,
  SNAPSHOT_VERSION,
  type SnapshotContent,
} from '@/lib/syncrolum/snapshots';

const Body = z.object({
  content: z
    .object({
      version: z.string(),
      exportedAt: z.string().optional(),
      orgName: z.string().optional(),
      pipelines: z.array(z.unknown()).optional(),
      customFields: z.array(z.unknown()).optional(),
      forms: z.array(z.unknown()).optional(),
      snippets: z.array(z.unknown()).optional(),
      triggerLinks: z.array(z.unknown()).optional(),
      automations: z.array(z.unknown()).optional(),
      sites: z.array(z.unknown()).optional(),
      bookingSettings: z.unknown().optional(),
    })
    .passthrough(),
  saveAsSnapshot: z.boolean().optional(),
  name: z.string().trim().min(1).max(120).optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const json = await req.json().catch(() => null);
    const parsed = Body.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const content = parsed.data.content as unknown as SnapshotContent;
    if (content.version !== SNAPSHOT_VERSION) {
      return jsonError('UNSUPPORTED_SNAPSHOT_VERSION', 400);
    }

    try {
      const counts = await importSnapshotIntoOrganization(auth.organizationId, content);
      log.info('snapshot imported', { ...counts, orgId: auth.organizationId });

      if (parsed.data.saveAsSnapshot) {
        const serialized = JSON.stringify(content);
        await prisma.snapshot.create({
          data: {
            organizationId: auth.organizationId,
            name: parsed.data.name ?? `Import ${new Date().toLocaleDateString('fr-FR')}`,
            sizeBytes: Buffer.byteLength(serialized, 'utf8'),
            itemCount:
              counts.pipelines +
              counts.customFields +
              counts.forms +
              counts.snippets +
              counts.triggerLinks +
              counts.automations +
              counts.sites +
              counts.sitePages +
              counts.bookingSettings,
            contentJson: content as unknown as Prisma.InputJsonValue,
          },
        });
      }

      return NextResponse.json({ ok: true, counts });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'unknown';
      if (msg.startsWith('UNSUPPORTED_SNAPSHOT_VERSION')) {
        return jsonError('UNSUPPORTED_SNAPSHOT_VERSION', 400);
      }
      log.warn('snapshot import failed', { err: msg });
      return jsonError('IMPORT_FAILED', 500);
    }
  });
}
