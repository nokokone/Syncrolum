/* eslint-disable @typescript-eslint/no-explicit-any */
// Mock/WIP route — `any` typings are intentional until the Prisma model lands.
import { NextRequest, NextResponse } from 'next/server';
import { prisma as basePrisma } from '@/lib/prisma';
import {
  CACHE_KEYS,
  CACHE_TTL_SECONDS,
  invalidateCacheKeys,
  readCache,
  writeCache,
} from '@/lib/upstashCache';
import { INITIAL_SOCIAL_POSTS } from '@/data/socialPlannerMockData';
import { requireUserAndOrg, userHasOrgAccess } from '@/app/api/syncrolum/_helpers';
import { createLogger } from '@/lib/server/logger';
const log = createLogger();

export const runtime = 'nodejs';

/**
 * Fix E-02 (voir .planning/AUDIT_SECURITE.md) : avant correction, l'ancien
 * `workspaceId` lu depuis la query/body ouvrait un IDOR complet (toute requête
 * anonyme pouvait lister / créer / modifier / supprimer les publications
 * d'une autre organisation). Désormais toutes les méthodes passent par
 * requireUserAndOrg + userHasOrgAccess.
 */
async function resolveWorkspaceId(
  req: NextRequest,
  {
    needCsrf,
    workspaceIdCandidate,
  }: { needCsrf: boolean; workspaceIdCandidate?: string | undefined },
): Promise<{ userId: string; workspaceId: string } | NextResponse> {
  const auth = await requireUserAndOrg(req, { needCsrf });
  if (auth instanceof NextResponse) return auth;
  const explicit =
    workspaceIdCandidate && workspaceIdCandidate.trim() ? workspaceIdCandidate.trim() : undefined;
  if (explicit && explicit !== auth.organizationId) {
    if (!(await userHasOrgAccess(auth.userId, explicit))) {
      return NextResponse.json(
        { error: 'FORBIDDEN', message: 'Accès non autorisé à cette organisation.' },
        { status: 403 },
      );
    }
    return { userId: auth.userId, workspaceId: explicit };
  }
  return { userId: auth.userId, workspaceId: auth.organizationId };
}

const prisma = basePrisma as any;

/** Vrai si la publication porte cet id (ou code) ET appartient à l'organisation. */
function isSameOrgPost(post: any, id: string, organizationId: string): boolean {
  return (post.id === id || post.externalCode === id) && post.workspaceId === organizationId;
}

function normalizeStatus(raw: unknown): 'Programmé' | 'Publié' | 'En_attente' | 'Brouillon' {
  if (raw === 'En attente' || raw === 'En_attente') return 'En_attente';
  if (raw === 'Publié') return 'Publié';
  if (raw === 'Brouillon') return 'Brouillon';
  return 'Programmé';
}

let inMemoryPosts: any[] = INITIAL_SOCIAL_POSTS.map((p, idx) => ({
  id: p.id,
  externalCode: p.id,
  workspaceId: 'SUB-8821',
  slotLabel: p.slotLabel,
  dateText: p.dateText,
  isoDate: '2026-11-28',
  timeText: p.timeText,
  timezone: p.timezone || 'GMT+0',
  channels: p.channels,
  status: normalizeStatus(p.status),
  ownerName: p.ownerName,
  ownerRole: p.ownerRole,
  title: p.title,
  excerpt: p.excerpt,
  mediaSummary: p.mediaSummary,
  linkedCampaign: p.linkedCampaign ?? null,
  createdAt: new Date(Date.now() - idx * 3600000),
  updatedAt: new Date(Date.now() - idx * 3600000),
}));

export async function GET(req: NextRequest) {
  const resolved = await resolveWorkspaceId(req, {
    needCsrf: false,
    workspaceIdCandidate: req.nextUrl.searchParams.get('workspaceId') ?? undefined,
  });
  if (resolved instanceof NextResponse) return resolved;
  const { workspaceId } = resolved;
  try {
    const cacheKey = CACHE_KEYS.socialPosts(workspaceId);

    const cached = await readCache<unknown[]>(cacheKey);
    if (cached) {
      return NextResponse.json({ posts: cached, cached: true });
    }

    let posts: any[] = [];
    if (prisma.socialPost?.findMany) {
      try {
        posts = await prisma.socialPost.findMany({
          where: workspaceId ? { workspaceId } : undefined,
          orderBy: [{ createdAt: 'desc' }],
        });
      } catch (dbErr) {
        log.warn('SocialPost DB findMany fallback:', { dbErr: dbErr });
      }
    }

    if (!posts || posts.length === 0) {
      posts = workspaceId
        ? inMemoryPosts.filter((p) => p.workspaceId === workspaceId)
        : inMemoryPosts;
    }

    await writeCache(cacheKey, posts, CACHE_TTL_SECONDS.socialPosts);
    return NextResponse.json({ posts, cached: false });
  } catch (error) {
    log.error('GET /api/social/posts error:', { err: error });
    return NextResponse.json(
      { error: 'Erreur lors du chargement des publications.' },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const bodyWorkspaceId =
      typeof (body as { workspaceId?: unknown }).workspaceId === 'string'
        ? (body as { workspaceId: string }).workspaceId.trim() || undefined
        : undefined;
    const excerpt = String((body as { excerpt?: unknown }).excerpt ?? '').trim();
    const channels: string[] = Array.isArray((body as { channels?: unknown }).channels)
      ? (body as { channels: string[] }).channels
      : [];

    const resolved = await resolveWorkspaceId(req, {
      needCsrf: true,
      workspaceIdCandidate: bodyWorkspaceId,
    });
    if (resolved instanceof NextResponse) return resolved;
    const { workspaceId } = resolved;

    if (!excerpt || channels.length === 0) {
      return NextResponse.json(
        { error: 'Contenu et au moins un canal sont requis.' },
        { status: 400 },
      );
    }

    const externalCode = `PUB-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    let created: any = null;

    if (prisma.socialPost?.create) {
      try {
        created = await prisma.socialPost.create({
          data: {
            externalCode,
            workspaceId,
            slotLabel: String(body.slotLabel ?? '#NEW'),
            dateText: String(body.dateText ?? 'Aujourd’hui · 27 Nov. 2026'),
            isoDate: body.isoDate ? String(body.isoDate) : null,
            timeText: String(body.timeText ?? '10:00'),
            timezone: String(body.timezone ?? 'GMT+0'),
            channels,
            status: normalizeStatus(body.status),
            ownerName: String(body.ownerName ?? 'Koné Noko'),
            ownerRole: String(body.ownerRole ?? 'Admin'),
            title: String(body.title ?? excerpt.slice(0, 68)),
            excerpt,
            mediaSummary: String(body.mediaSummary ?? 'Prêt pour diffusion'),
            linkedCampaign: body.linkedCampaign ? String(body.linkedCampaign) : null,
          },
        });
      } catch (dbErr) {
        log.warn('SocialPost DB create fallback:', { dbErr: dbErr });
      }
    }

    if (!created) {
      created = {
        id: externalCode,
        externalCode,
        workspaceId,
        slotLabel: String(body.slotLabel ?? '#NEW'),
        dateText: String(body.dateText ?? 'Aujourd’hui · 27 Nov. 2026'),
        isoDate: body.isoDate ? String(body.isoDate) : null,
        timeText: String(body.timeText ?? '10:00'),
        timezone: String(body.timezone ?? 'GMT+0'),
        channels,
        status: normalizeStatus(body.status),
        ownerName: String(body.ownerName ?? 'Koné Noko'),
        ownerRole: String(body.ownerRole ?? 'Admin'),
        title: String(body.title ?? excerpt.slice(0, 68)),
        excerpt,
        mediaSummary: String(body.mediaSummary ?? 'Prêt pour diffusion'),
        linkedCampaign: body.linkedCampaign ? String(body.linkedCampaign) : null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      inMemoryPosts.unshift(created);
    }

    await invalidateCacheKeys([
      CACHE_KEYS.socialPosts(workspaceId),
      CACHE_KEYS.socialPosts(undefined),
    ]);

    return NextResponse.json({ post: created }, { status: 201 });
  } catch (error) {
    log.error('POST /api/social/posts error:', { err: error });
    return NextResponse.json(
      { error: 'Erreur lors de la création de la publication.' },
      { status: 500 },
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => ({}));
    const id = String((body as { id?: unknown }).id ?? '').trim();

    if (!id) {
      return NextResponse.json({ error: 'ID de publication requis.' }, { status: 400 });
    }

    let existing: any = null;
    if (prisma.socialPost?.findFirst) {
      try {
        existing = await prisma.socialPost.findFirst({
          where: { id, organizationId: auth.organizationId },
        });
      } catch (dbErr) {
        log.warn('SocialPost DB findFirst fallback:', { dbErr: dbErr });
      }
    }
    if (!existing) {
      // Isolation : la mémoire de secours est partagée par tout le processus, on
      // ne regarde que les publications de l'organisation courante.
      existing = inMemoryPosts.find((p) => isSameOrgPost(p, id, auth.organizationId)) ?? null;
    }
    if (!existing) {
      return NextResponse.json({ error: 'Publication introuvable.' }, { status: 404 });
    }
    const postWorkspaceId = String(existing.workspaceId ?? existing.organizationId ?? '');
    // Une publication sans organisation n'est modifiable par personne.
    if (postWorkspaceId !== auth.organizationId) {
      return NextResponse.json({ error: 'Publication introuvable.' }, { status: 404 });
    }

    let updated: any = null;
    if (prisma.socialPost?.update) {
      try {
        updated = await prisma.socialPost.update({
          where: { id, organizationId: auth.organizationId },
          data: {
            ...(typeof body.title === 'string' ? { title: body.title.trim() } : {}),
            ...(typeof body.excerpt === 'string' ? { excerpt: body.excerpt.trim() } : {}),
            ...(typeof body.dateText === 'string' ? { dateText: body.dateText.trim() } : {}),
            ...(typeof body.isoDate === 'string' ? { isoDate: body.isoDate.trim() } : {}),
            ...(typeof body.timeText === 'string' ? { timeText: body.timeText.trim() } : {}),
            ...(Array.isArray(body.channels) ? { channels: body.channels } : {}),
            ...(body.status ? { status: normalizeStatus(body.status) } : {}),
          },
        });
      } catch (dbErr) {
        log.warn('SocialPost DB update fallback:', { dbErr: dbErr });
      }
    }

    if (!updated) {
      let found = false;
      inMemoryPosts = inMemoryPosts.map((p) => {
        if (!isSameOrgPost(p, id, auth.organizationId)) return p;
        found = true;
        return {
          ...p,
          ...(typeof body.title === 'string' ? { title: body.title.trim() } : {}),
          ...(typeof body.excerpt === 'string' ? { excerpt: body.excerpt.trim() } : {}),
          ...(typeof body.dateText === 'string' ? { dateText: body.dateText.trim() } : {}),
          ...(typeof body.isoDate === 'string' ? { isoDate: body.isoDate.trim() } : {}),
          ...(typeof body.timeText === 'string' ? { timeText: body.timeText.trim() } : {}),
          ...(Array.isArray(body.channels) ? { channels: body.channels } : {}),
          ...(body.status ? { status: normalizeStatus(body.status) } : {}),
          updatedAt: new Date(),
        };
      });

      updated = inMemoryPosts.find((p) => isSameOrgPost(p, id, auth.organizationId));
      if (!found || !updated) {
        return NextResponse.json({ error: 'Publication introuvable.' }, { status: 404 });
      }
    }

    await invalidateCacheKeys([
      CACHE_KEYS.socialPosts(updated.workspaceId),
      CACHE_KEYS.socialPosts(undefined),
    ]);

    return NextResponse.json({ post: updated });
  } catch (error) {
    log.error('PATCH /api/social/posts error:', { err: error });
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour de la publication.' },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const id = req.nextUrl.searchParams.get('id')?.trim();
    if (!id) {
      return NextResponse.json({ error: 'ID manquant.' }, { status: 400 });
    }

    let existing: any = null;
    if (prisma.socialPost?.findFirst) {
      try {
        existing = await prisma.socialPost.findFirst({
          where: { id, organizationId: auth.organizationId },
        });
      } catch (dbErr) {
        log.warn('SocialPost DB findFirst fallback:', { dbErr: dbErr });
      }
    }
    if (!existing) {
      // Isolation : la mémoire de secours est partagée par tout le processus, on
      // ne regarde que les publications de l'organisation courante.
      existing = inMemoryPosts.find((p) => isSameOrgPost(p, id, auth.organizationId)) ?? null;
    }
    if (!existing) {
      return NextResponse.json({ error: 'Publication introuvable.' }, { status: 404 });
    }
    const postWorkspaceId = String(existing.workspaceId ?? existing.organizationId ?? '');
    // Une publication sans organisation n'est modifiable par personne.
    if (postWorkspaceId !== auth.organizationId) {
      return NextResponse.json({ error: 'Publication introuvable.' }, { status: 404 });
    }

    let deleted: any = null;
    if (prisma.socialPost?.delete) {
      try {
        deleted = await prisma.socialPost.delete({
          where: { id, organizationId: auth.organizationId },
        });
      } catch (dbErr) {
        log.warn('SocialPost DB delete fallback:', { dbErr: dbErr });
      }
    }

    if (!deleted) {
      deleted = existing;
      inMemoryPosts = inMemoryPosts.filter((p) => !isSameOrgPost(p, id, auth.organizationId));
    }

    const workspaceId = deleted?.workspaceId ?? postWorkspaceId;
    await invalidateCacheKeys([
      CACHE_KEYS.socialPosts(workspaceId),
      CACHE_KEYS.socialPosts(undefined),
    ]);

    return NextResponse.json({ deletedId: id });
  } catch (error) {
    log.error('DELETE /api/social/posts error:', { err: error });
    return NextResponse.json({ error: 'Erreur lors de la suppression.' }, { status: 500 });
  }
}
