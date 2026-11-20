// GET  /api/syncrolum/snapshots - list saved snapshots & leader duplication snapshots
// POST /api/syncrolum/snapshots - create a leader duplication snapshot or legacy backup
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { requireUserAndOrg, jsonError } from '../_helpers';
import { exportOrganizationSnapshot } from '@/lib/syncrolum/snapshots';

const CreateLeaderSnapshotSchema = z.object({
  isLeaderSnapshot: z.literal(true).optional(),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).optional(),
  shareCode: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[A-Za-z0-9_-]+$/, 'Le code ne doit contenir que des lettres, chiffres et tirets')
    .optional(),
  includeFunnels: z.boolean().default(true),
  includeAgents: z.boolean().default(true),
  includeCourses: z.boolean().default(true),
});

const CreateLegacySnapshotSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).optional(),
});

function generateDefaultShareCode(prefix = 'SYNC'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${rand}`;
}

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const [items, leaderSnapshots] = await Promise.all([
      prisma.snapshot.findMany({
        where: { organizationId: auth.organizationId },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          description: true,
          sizeBytes: true,
          itemCount: true,
          createdAt: true,
        },
      }),
      prisma.leaderSnapshot.findMany({
        where: { organizationId: auth.organizationId },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return NextResponse.json({ items, leaderSnapshots });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    let json: unknown;
    try {
      json = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400);
    }

    const isLeader =
      typeof json === 'object' &&
      json !== null &&
      ('isLeaderSnapshot' in json ||
        'includeFunnels' in json ||
        'includeAgents' in json ||
        'includeCourses' in json ||
        'shareCode' in json);

    if (isLeader) {
      const parsed = CreateLeaderSnapshotSchema.safeParse(json);
      if (!parsed.success) {
        return jsonError('VALIDATION_FAILED', 422, 'Données de snapshot invalides.');
      }

      const { name, description, includeFunnels, includeAgents, includeCourses } = parsed.data;

      // Generate or normalize share code
      let candidateCode = parsed.data.shareCode?.toUpperCase();
      if (!candidateCode) {
        const org = await prisma.organization.findUnique({
          where: { id: auth.organizationId },
          select: { slug: true },
        });
        const prefix = `SYNC-${(org?.slug || 'LEAD').slice(0, 4).toUpperCase()}`;
        candidateCode = generateDefaultShareCode(prefix);
      }

      // Check collision
      const existing = await prisma.leaderSnapshot.findUnique({
        where: { shareCode: candidateCode },
      });
      if (existing) {
        candidateCode = `${candidateCode}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
      }

      const leaderSnapshot = await prisma.leaderSnapshot.create({
        data: {
          organizationId: auth.organizationId,
          name,
          description: description ?? null,
          shareCode: candidateCode,
          includeFunnels,
          includeAgents,
          includeCourses,
          isActive: true,
        },
      });

      return NextResponse.json({ ok: true, leaderSnapshot }, { status: 201 });
    }

    // Legacy Snapshot backup
    const parsed = CreateLegacySnapshotSchema.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const { content, itemCount, sizeBytes } = await exportOrganizationSnapshot(auth.organizationId);
    const snapshot = await prisma.snapshot.create({
      data: {
        organizationId: auth.organizationId,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        sizeBytes,
        itemCount,
        contentJson: content as unknown as Prisma.InputJsonValue,
      },
      select: {
        id: true,
        name: true,
        description: true,
        sizeBytes: true,
        itemCount: true,
        createdAt: true,
      },
    });
    log.info('snapshot created', {
      snapshotId: snapshot.id,
      sizeBytes,
      itemCount,
    });
    return NextResponse.json({ ok: true, snapshot }, { status: 201 });
  });
}
