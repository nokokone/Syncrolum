// GET    /api/syncrolum/snapshots/[id]
// PATCH  /api/syncrolum/snapshots/[id] - toggle active or edit LeaderSnapshot
// DELETE /api/syncrolum/snapshots/[id]
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const PatchLeaderSnapshotSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(400).nullable().optional(),
  isActive: z.boolean().optional(),
  includeFunnels: z.boolean().optional(),
  includeAgents: z.boolean().optional(),
  includeCourses: z.boolean().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    // Check LeaderSnapshot first
    const leaderSnapshot = await prisma.leaderSnapshot.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (leaderSnapshot) {
      return NextResponse.json({ ok: true, leaderSnapshot });
    }

    // Check legacy Snapshot
    const snapshot = await prisma.snapshot.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!snapshot) return jsonError('NOT_FOUND', 404);
    return NextResponse.json({ ok: true, snapshot });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const leaderSnapshot = await prisma.leaderSnapshot.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!leaderSnapshot) {
      return jsonError('NOT_FOUND', 404, 'LeaderSnapshot introuvable.');
    }

    let json: unknown;
    try {
      json = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400);
    }

    const parsed = PatchLeaderSnapshotSchema.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 422, 'Paramètres invalides.');

    const updateData: {
      name?: string;
      description?: string | null;
      isActive?: boolean;
      includeFunnels?: boolean;
      includeAgents?: boolean;
      includeCourses?: boolean;
    } = {};
    if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
    if (parsed.data.description !== undefined) updateData.description = parsed.data.description;
    if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;
    if (parsed.data.includeFunnels !== undefined)
      updateData.includeFunnels = parsed.data.includeFunnels;
    if (parsed.data.includeAgents !== undefined)
      updateData.includeAgents = parsed.data.includeAgents;
    if (parsed.data.includeCourses !== undefined)
      updateData.includeCourses = parsed.data.includeCourses;

    const updated = await prisma.leaderSnapshot.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ ok: true, leaderSnapshot: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    // Try deleting LeaderSnapshot first
    const leaderRow = await prisma.leaderSnapshot.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (leaderRow) {
      await prisma.leaderSnapshot.delete({ where: { id } });
      return NextResponse.json({ ok: true });
    }

    // Try deleting legacy Snapshot
    const legacyRow = await prisma.snapshot.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!legacyRow) return jsonError('NOT_FOUND', 404);
    await prisma.snapshot.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
