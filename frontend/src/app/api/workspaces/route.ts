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
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { createLogger } from '@/lib/server/logger';
const log = createLogger();

export const runtime = 'nodejs';

const prisma = basePrisma as any;

const DEFAULT_FALLBACK_ACCOUNTS = [
  {
    id: 'ORG-MAIN-01',
    code: 'ORG-MAIN-01',
    name: 'Organisation Principale',
    level: 'agency',
    sector: 'standard',
    sectorLabel: 'Agence / Multi-comptes',
    timezone: 'GMT+0',
    isFavorite: true,
    lastUsedLabel: 'Actif',
    lastUsedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'SUB-8821',
    code: 'SUB-8821',
    name: 'Clinique Médicale Abidjan Nord',
    level: 'sub_account',
    sector: 'healthcare',
    sectorLabel: 'Santé & Clinique',
    timezone: 'GMT+0',
    isFavorite: true,
    lastUsedLabel: 'Il y a 10 min',
    mlmEnabled: false,
    lastUsedAt: new Date(Date.now() - 600000),
    createdAt: new Date(Date.now() - 600000),
    updatedAt: new Date(Date.now() - 600000),
  },
  {
    id: 'SUB-9042',
    code: 'SUB-9042',
    name: 'Ferme Avicole & Élevage du Nord',
    level: 'sub_account',
    sector: 'livestock_agri',
    sectorLabel: 'Agriculture & Élevage',
    timezone: 'GMT+0',
    isFavorite: true,
    lastUsedLabel: 'Hier',
    mlmEnabled: false,
    lastUsedAt: new Date(Date.now() - 86400000),
    createdAt: new Date(Date.now() - 86400000),
    updatedAt: new Date(Date.now() - 86400000),
  },
  {
    id: 'SUB-9118',
    code: 'SUB-9118',
    name: 'Quincaillerie Centrale Plateau',
    level: 'sub_account',
    sector: 'hardware_retail',
    sectorLabel: 'Quincaillerie & Matériaux',
    timezone: 'GMT+0',
    isFavorite: false,
    lastUsedLabel: 'Il y a 3j',
    mlmEnabled: false,
    lastUsedAt: new Date(Date.now() - 259200000),
    createdAt: new Date(Date.now() - 259200000),
    updatedAt: new Date(Date.now() - 259200000),
  },
  {
    id: 'SUB-9205',
    code: 'SUB-9205',
    name: 'Studio Son & Label Abidjan',
    level: 'sub_account',
    sector: 'music_creative',
    sectorLabel: 'Musique & Création',
    timezone: 'GMT+0',
    isFavorite: false,
    lastUsedLabel: 'Il y a 5j',
    mlmEnabled: false,
    lastUsedAt: new Date(Date.now() - 432000000),
    createdAt: new Date(Date.now() - 432000000),
    updatedAt: new Date(Date.now() - 432000000),
  },
];

// Isolation : avant, une seule liste (et une seule clé de cache) était partagée
// par toutes les organisations : chacun voyait et pouvait renommer les comptes
// créés par les autres. On garde désormais une liste et une clé par organisation.
const inMemoryAccountsByOrg = new Map<string, any[]>();

function orgAccounts(organizationId: string): any[] {
  let list = inMemoryAccountsByOrg.get(organizationId);
  if (!list) {
    list = DEFAULT_FALLBACK_ACCOUNTS.map((acc) => ({ ...acc }));
    inMemoryAccountsByOrg.set(organizationId, list);
  }
  return list;
}

export async function GET(req: NextRequest) {
  // Fix C-02 (voir .planning/AUDIT_SECURITE.md) : refus de l'énumération
  // non authentifiée du catalogue de workspaces.
  const auth = await requireUserAndOrg(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  try {
    const cacheKey = CACHE_KEYS.workspacesList(auth.organizationId);
    const cached = await readCache<unknown[]>(cacheKey);
    if (cached) {
      return NextResponse.json({ accounts: cached, cached: true });
    }

    let accounts: any[] = [];
    if (prisma.workspaceAccount?.findMany) {
      try {
        accounts = await prisma.workspaceAccount.findMany({
          where: { organizationId: auth.organizationId },
          orderBy: [{ isFavorite: 'desc' }, { lastUsedAt: 'desc' }],
        });
      } catch (dbErr) {
        log.warn('WorkspaceAccount DB findMany fallback:', { dbErr: dbErr });
      }
    }

    if (!accounts || accounts.length === 0) {
      accounts = orgAccounts(auth.organizationId);
    }

    await writeCache(cacheKey, accounts, CACHE_TTL_SECONDS.workspaces);
    return NextResponse.json({ accounts, cached: false });
  } catch (error) {
    log.error('GET /api/workspaces error:', { err: error });
    return NextResponse.json(
      { error: 'Impossible de charger les comptes et sous-comptes.' },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  // Fix C-02 : CSRF + auth obligatoires sur création de workspace.
  const auth = await requireUserAndOrg(req);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await req.json();
    const name = String(body.name ?? '').trim();
    const sector = body.sector ?? 'standard';
    const timezone = String(body.timezone ?? 'GMT+0').trim();
    const mlmEnabled = Boolean(body.mlmEnabled ?? false);
    const isFavorite = Boolean(body.setAsFavorite ?? true);

    if (!name) {
      return NextResponse.json({ error: 'Le nom du sous-compte est requis.' }, { status: 400 });
    }

    const code = `SUB-${Math.floor(1000 + Math.random() * 8999)}`;
    let created: any = null;

    if (prisma.workspaceAccount?.create) {
      try {
        created = await prisma.workspaceAccount.create({
          data: {
            organizationId: auth.organizationId,
            code,
            name,
            level: 'sub_account',
            sector,
            timezone,
            mlmEnabled,
            isFavorite,
            lastUsedAt: new Date(),
          },
        });
      } catch (dbErr) {
        log.warn('WorkspaceAccount DB create fallback:', { dbErr: dbErr });
      }
    }

    if (!created) {
      created = {
        id: code,
        code,
        name,
        level: 'sub_account',
        sector,
        timezone,
        mlmEnabled,
        isFavorite,
        lastUsedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      orgAccounts(auth.organizationId).unshift(created);
    }

    await invalidateCacheKeys([CACHE_KEYS.workspacesList(auth.organizationId)]);

    return NextResponse.json({ account: created }, { status: 201 });
  } catch (error) {
    log.error('POST /api/workspaces error:', { err: error });
    return NextResponse.json(
      { error: 'Erreur lors de la création du sous-compte.' },
      { status: 500 },
    );
  }
}

export async function PATCH(req: NextRequest) {
  // Fix C-02 : CSRF + auth obligatoires sur mutation workspace.
  const auth = await requireUserAndOrg(req);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await req.json();
    const id = String(body.id ?? '').trim();

    if (!id) {
      return NextResponse.json({ error: 'ID requis.' }, { status: 400 });
    }

    let updated: any = null;
    const now = new Date();

    if (prisma.workspaceAccount?.update) {
      try {
        updated = await prisma.workspaceAccount.update({
          where: { id, organizationId: auth.organizationId },
          data: {
            ...(typeof body.name === 'string' ? { name: body.name.trim() } : {}),
            ...(typeof body.sector === 'string' ? { sector: body.sector } : {}),
            ...(typeof body.timezone === 'string' ? { timezone: body.timezone.trim() } : {}),
            ...(typeof body.isFavorite === 'boolean' ? { isFavorite: body.isFavorite } : {}),
            ...(body.touchLastUsed ? { lastUsedAt: now } : {}),
          },
        });
      } catch (dbErr) {
        log.warn('WorkspaceAccount DB update fallback:', { dbErr: dbErr });
      }
    }

    if (!updated) {
      let found = false;
      const nextAccounts = orgAccounts(auth.organizationId).map((acc) => {
        if (acc.id !== id && acc.code !== id) return acc;
        found = true;
        return {
          ...acc,
          ...(typeof body.name === 'string' ? { name: body.name.trim() } : {}),
          ...(typeof body.sector === 'string' ? { sector: body.sector } : {}),
          ...(typeof body.timezone === 'string' ? { timezone: body.timezone.trim() } : {}),
          ...(typeof body.isFavorite === 'boolean' ? { isFavorite: body.isFavorite } : {}),
          ...(body.touchLastUsed ? { lastUsedAt: now } : {}),
          updatedAt: now,
        };
      });

      inMemoryAccountsByOrg.set(auth.organizationId, nextAccounts);
      updated = nextAccounts.find((a) => a.id === id || a.code === id);
      if (!found || !updated) {
        return NextResponse.json({ error: 'Compte introuvable.' }, { status: 404 });
      }
    }

    await invalidateCacheKeys([CACHE_KEYS.workspacesList(auth.organizationId)]);

    return NextResponse.json({ account: updated });
  } catch (error) {
    log.error('PATCH /api/workspaces error:', { err: error });
    return NextResponse.json({ error: 'Erreur lors de la mise à jour.' }, { status: 500 });
  }
}
