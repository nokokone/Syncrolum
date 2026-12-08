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

export const runtime = 'nodejs';

const prisma = basePrisma as any;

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
  try {
    const workspaceId = req.nextUrl.searchParams.get('workspaceId') || undefined;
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
        console.warn('SocialPost DB findMany fallback:', dbErr);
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
    console.error('GET /api/social/posts error:', error);
    return NextResponse.json(
      { error: 'Erreur lors du chargement des publications.' },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const workspaceId = String(body.workspaceId ?? '').trim();
    const excerpt = String(body.excerpt ?? '').trim();
    const channels: string[] = Array.isArray(body.channels) ? body.channels : [];

    if (!workspaceId || !excerpt || channels.length === 0) {
      return NextResponse.json(
        { error: 'workspaceId, contenu et au moins un canal sont requis.' },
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
        console.warn('SocialPost DB create fallback:', dbErr);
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
    console.error('POST /api/social/posts error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la création de la publication.' },
      { status: 500 },
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const id = String(body.id ?? '').trim();

    if (!id) {
      return NextResponse.json({ error: 'ID de publication requis.' }, { status: 400 });
    }

    let updated: any = null;
    if (prisma.socialPost?.update) {
      try {
        updated = await prisma.socialPost.update({
          where: { id },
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
        console.warn('SocialPost DB update fallback:', dbErr);
      }
    }

    if (!updated) {
      let found = false;
      inMemoryPosts = inMemoryPosts.map((p) => {
        if (p.id !== id && p.externalCode !== id) return p;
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

      updated = inMemoryPosts.find((p) => p.id === id || p.externalCode === id);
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
    console.error('PATCH /api/social/posts error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour de la publication.' },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id')?.trim();
    if (!id) {
      return NextResponse.json({ error: 'ID manquant.' }, { status: 400 });
    }

    let deleted: any = null;
    if (prisma.socialPost?.delete) {
      try {
        deleted = await prisma.socialPost.delete({ where: { id } });
      } catch (dbErr) {
        console.warn('SocialPost DB delete fallback:', dbErr);
      }
    }

    if (!deleted) {
      deleted = inMemoryPosts.find((p) => p.id === id || p.externalCode === id);
      inMemoryPosts = inMemoryPosts.filter((p) => p.id !== id && p.externalCode !== id);
    }

    const workspaceId = deleted?.workspaceId ?? 'SUB-8821';
    await invalidateCacheKeys([
      CACHE_KEYS.socialPosts(workspaceId),
      CACHE_KEYS.socialPosts(undefined),
    ]);

    return NextResponse.json({ deletedId: id });
  } catch (error) {
    console.error('DELETE /api/social/posts error:', error);
    return NextResponse.json({ error: 'Erreur lors de la suppression.' }, { status: 500 });
  }
}
